// js/main.js — Entry point: navigation, events, and app bootstrap

'use strict';

import { getTransactions }                          from './api.js';
import { applyFilters, sortTransactions, computeStats,
         groupByCategory, groupByMonth, getTopMerchants,
         getUniqueCategories, getUniqueMonths, exportToCSV } from './filters.js';
import { renderStats, renderRecentList, renderCategoryBars,
         renderTransactionList, renderPagination,
         renderMonthlyChart, renderCategoryPie, renderTopMerchants,
         renderModalDetail, populateCategoryDropdown,
         populateMonthDropdown, fmtMoney }          from './render.js';

// ─────────────────────────────────────────
// STATE
// ─────────────────────────────────────────

const state = {
  all:        [],   // Full unfiltered dataset
  filtered:   [],   // After filters applied
  sortKey:    'date',
  sortDir:    'desc',
  page:       0,
  perPage:    10,
  filters: {
    search:   '',
    category: '',
    type:     '',
    status:   '',
    month:    '',
  },
};

// ─────────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────────

const viewMeta = {
  overview:     { title: 'Overview',      sub: 'Your financial snapshot' },
  transactions: { title: 'Transactions',  sub: 'Browse, search and filter all transactions' },
  analytics:    { title: 'Analytics',     sub: 'Spending insights and trends' },
};

function switchView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const el = document.getElementById(`view-${name}`);
  if (el) el.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(l => l.classList.remove('active'));
  document.querySelectorAll(`.nav-item[data-view="${name}"]`).forEach(l => l.classList.add('active'));

  const meta = viewMeta[name] || {};
  document.getElementById('viewTitle').textContent = meta.title || name;
  document.getElementById('viewSub').textContent   = meta.sub   || '';

  // Lazy-render each view on first visit / switch
  if (name === 'overview')     renderOverview();
  if (name === 'transactions') renderTransactions();
  if (name === 'analytics')    renderAnalytics();
}

// Nav click delegation
document.querySelectorAll('.nav-item, .link-btn').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    const view = el.dataset.view;
    if (view) switchView(view);
  });
});

// ─────────────────────────────────────────
// OVERVIEW
// ─────────────────────────────────────────

function renderOverview() {
  const stats     = computeStats(state.all);
  const grouped   = groupByCategory(state.all);
  const sorted    = sortTransactions(state.all, 'date', 'desc');
  const monthEl   = document.getElementById('overviewMonth');

  renderStats(stats, document.getElementById('overviewStats'));
  renderRecentList(sorted, document.getElementById('recentList'));
  renderCategoryBars(grouped, document.getElementById('categoryBars'));

  if (monthEl) monthEl.textContent = 'All time';
}

// ─────────────────────────────────────────
// TRANSACTIONS
// ─────────────────────────────────────────

function applyAndRender() {
  // Apply filters then sort
  state.filtered = sortTransactions(
    applyFilters(state.all, state.filters),
    state.sortKey,
    state.sortDir
  );
  state.page = 0;
  renderCurrentPage();
}

function renderCurrentPage() {
  const { filtered, page, perPage } = state;
  const start  = page * perPage;
  const slice  = filtered.slice(start, start + perPage);

  renderTransactionList(slice, document.getElementById('txnBody'));
  renderPagination(filtered.length, page, perPage, goToPage, document.getElementById('pagination'));

  const countEl = document.getElementById('txnCount');
  if (countEl) {
    countEl.textContent = filtered.length === state.all.length
      ? `${filtered.length} transactions`
      : `${filtered.length} of ${state.all.length} transactions`;
  }
}

function goToPage(newPage) {
  state.page = newPage;
  renderCurrentPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderTransactions() {
  applyAndRender();
}

// ─────────────────────────────────────────
// FILTER CONTROLS
// ─────────────────────────────────────────

const searchInput    = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const catSelect      = document.getElementById('filterCategory');
const typeSelect     = document.getElementById('filterType');
const statusSelect   = document.getElementById('filterStatus');
const monthSelect    = document.getElementById('filterMonth');
const clearFiltersBtn= document.getElementById('clearFilters');

let searchDebounce = null;

searchInput?.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    state.filters.search = searchInput.value.trim();
    clearSearchBtn?.classList.toggle('hidden', !searchInput.value);
    applyAndRender();
  }, 250);
});

clearSearchBtn?.addEventListener('click', () => {
  searchInput.value      = '';
  state.filters.search   = '';
  clearSearchBtn.classList.add('hidden');
  applyAndRender();
  searchInput.focus();
});

catSelect?.addEventListener('change', () => {
  state.filters.category = catSelect.value;
  applyAndRender();
});

typeSelect?.addEventListener('change', () => {
  state.filters.type = typeSelect.value;
  applyAndRender();
});

statusSelect?.addEventListener('change', () => {
  state.filters.status = statusSelect.value;
  applyAndRender();
});

monthSelect?.addEventListener('change', () => {
  state.filters.month = monthSelect.value;
  applyAndRender();
});

clearFiltersBtn?.addEventListener('click', () => {
  state.filters = { search: '', category: '', type: '', status: '', month: '' };
  searchInput.value  = '';
  catSelect.value    = '';
  typeSelect.value   = '';
  statusSelect.value = '';
  monthSelect.value  = '';
  clearSearchBtn?.classList.add('hidden');
  applyAndRender();
  showToast('Filters cleared', 'info');
});

// ─────────────────────────────────────────
// SORT CONTROLS
// ─────────────────────────────────────────

document.querySelectorAll('.sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.sortKey = btn.dataset.sort;
    state.page    = 0;
    applyAndRender();
  });
});

const sortDirBtn = document.getElementById('sortDir');
sortDirBtn?.addEventListener('click', () => {
  state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
  sortDirBtn.textContent = state.sortDir === 'desc' ? '↓' : '↑';
  state.page = 0;
  applyAndRender();
});

// ─────────────────────────────────────────
// TRANSACTION ROW CLICK → MODAL
// ─────────────────────────────────────────

document.getElementById('txnBody')?.addEventListener('click', e => {
  const row = e.target.closest('.txn-row');
  if (!row) return;
  const txn = state.all.find(t => t.id === row.dataset.id);
  if (txn) openModal(txn);
});

// ─────────────────────────────────────────
// MODAL
// ─────────────────────────────────────────

const modal      = document.getElementById('modal');
const modalClose = document.getElementById('modalClose');
const modalTitle = document.getElementById('modalTitle');
const modalBody  = document.getElementById('modalBody');

function openModal(txn) {
  modalTitle.textContent = txn.merchant;
  renderModalDetail(txn, modalBody);
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

modalClose?.addEventListener('click', closeModal);
modal?.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ─────────────────────────────────────────
// ANALYTICS
// ─────────────────────────────────────────

function renderAnalytics() {
  const grouped  = groupByCategory(state.all);
  const byMonth  = groupByMonth(state.all);
  const top      = getTopMerchants(state.all, 8);
  const stats    = computeStats(state.all);

  renderMonthlyChart(byMonth, document.getElementById('monthlyChart'));
  renderCategoryPie(grouped, document.getElementById('categoryChart'), document.getElementById('totalExpenses'));
  renderTopMerchants(top, document.getElementById('topMerchants'));

  // Analytics summary tiles
  const summaryEl = document.getElementById('analyticsSummary');
  if (summaryEl) {
    const avgExpense = state.all.filter(t => t.type === 'expense' && t.status === 'completed').length > 0
      ? stats.expenses / state.all.filter(t => t.type === 'expense' && t.status === 'completed').length
      : 0;
    const months = new Set(state.all.map(t => t.date.slice(0, 7))).size;
    const avgMonthly = months > 0 ? stats.expenses / months : 0;
    const largestTxn = [...state.all].sort((a, b) => b.amount - a.amount)[0];

    summaryEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Avg. Transaction</div>
        <div class="stat-value" style="font-size:22px">${fmtMoney(Math.round(avgExpense))}</div>
        <div class="stat-sub">Per expense</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Avg. Monthly Spend</div>
        <div class="stat-value" style="font-size:22px">${fmtMoney(Math.round(avgMonthly))}</div>
        <div class="stat-sub">Over ${months} months</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Largest Transaction</div>
        <div class="stat-value" style="font-size:22px">${fmtMoney(largestTxn?.amount || 0)}</div>
        <div class="stat-sub">${largestTxn?.merchant || '—'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Savings Rate</div>
        <div class="stat-value accent" style="font-size:22px">${stats.savingsRate}%</div>
        <div class="stat-sub">${stats.savingsRate >= 20 ? '🎯 On track!' : 'Keep saving!'}</div>
      </div>
    `;
  }
}

// ─────────────────────────────────────────
// EXPORT CSV
// ─────────────────────────────────────────

document.getElementById('exportBtn')?.addEventListener('click', () => {
  const toExport = state.filtered.length && state.filtered.length !== state.all.length
    ? state.filtered
    : state.all;
  exportToCSV(toExport);
  showToast(`Exported ${toExport.length} transactions as CSV ✓`, 'success');
});

// ─────────────────────────────────────────
// TOAST NOTIFICATIONS
// ─────────────────────────────────────────

let toastTimer = null;

export function showToast(msg, type = 'success') {
  const el = document.getElementById('toast');
  if (!el) return;

  el.textContent  = msg;
  el.className    = `toast ${type} show`;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 3000);
}

// Make toast available globally for inline calls
window.showToast = showToast;

// ─────────────────────────────────────────
// BOOTSTRAP — load data and init app
// ─────────────────────────────────────────

async function init() {
  try {
    const transactions = await getTransactions();
    state.all      = transactions;
    state.filtered = transactions;

    // Populate filter dropdowns
    populateCategoryDropdown(getUniqueCategories(transactions), catSelect);
    populateMonthDropdown(getUniqueMonths(transactions), monthSelect);

    // Render the default view
    switchView('overview');

    showToast(`${transactions.length} transactions loaded ✓`, 'success');

  } catch (err) {
    console.error('FinTrack boot error:', err);
    showToast('Failed to load transactions. Make sure you are running via a server (XAMPP/localhost).', 'error');
  }
}

init();
