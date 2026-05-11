// js/render.js — All UI rendering functions

'use strict';

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────

export const CATEGORY_COLORS = {
  'Income':       '#10b981',
  'Food & Drink': '#f59e0b',
  'Transport':    '#3b82f6',
  'Shopping':     '#8b5cf6',
  'Utilities':    '#6366f1',
  'Entertainment':'#ec4899',
  'Health':       '#ef4444',
  'Education':    '#14b8a6',
  'Savings':      '#f97316',
};

const CATEGORY_ICONS = {
  'Income':       '💰',
  'Food & Drink': '🍽️',
  'Transport':    '🚗',
  'Shopping':     '🛍️',
  'Utilities':    '⚡',
  'Entertainment':'🎬',
  'Health':       '❤️',
  'Education':    '📚',
  'Savings':      '🏦',
};

// ─────────────────────────────────────────
// FORMATTERS
// ─────────────────────────────────────────

const fmt = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
});

export function fmtMoney(amount) {
  return fmt.format(amount);
}

export function fmtDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-KE', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function categoryColor(cat) { return CATEGORY_COLORS[cat] || '#64748b'; }
function categoryIcon(cat)  { return CATEGORY_ICONS[cat]  || '💳'; }

// ─────────────────────────────────────────
// STAT CARDS
// ─────────────────────────────────────────

/**
 * Render the 4 summary stat cards.
 * @param {Object} stats - { income, expenses, balance, savingsRate, count }
 * @param {HTMLElement} el
 */
export function renderStats(stats, el) {
  const balClass    = stats.balance >= 0 ? 'green' : 'red';
  const savingsIcon = stats.savingsRate >= 20 ? '🟢' : stats.savingsRate >= 10 ? '🟡' : '🔴';

  el.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Net Balance</div>
      <div class="stat-value ${balClass}">${fmtMoney(stats.balance)}</div>
      <div class="stat-sub">Income minus expenses</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total Income</div>
      <div class="stat-value green">${fmtMoney(stats.income)}</div>
      <div class="stat-sub">Completed receipts</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total Expenses</div>
      <div class="stat-value red">${fmtMoney(stats.expenses)}</div>
      <div class="stat-sub">Completed payments</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Savings Rate ${savingsIcon}</div>
      <div class="stat-value accent">${stats.savingsRate}%</div>
      <div class="stat-sub">${stats.count} transactions total</div>
    </div>
  `;
}

// ─────────────────────────────────────────
// TRANSACTION TABLE
// ─────────────────────────────────────────

/**
 * Render a single transaction table row.
 * @param {Object} t - Transaction object
 * @returns {string} HTML string
 */
export function renderRow(t) {
  const color    = categoryColor(t.category);
  const sign     = t.type === 'income' ? '+' : '−';
  const amtClass = t.type === 'income' ? 'green' : 'red';
  const statusMap = { completed: 'green', pending: 'gold', failed: 'red' };
  const dotClass  = statusMap[t.status] || '';

  return `
    <tr class="txn-row" data-id="${t.id}">
      <td>${fmtDate(t.date)}</td>
      <td><span class="bold">${esc(t.merchant)}</span></td>
      <td><span class="badge" style="--clr:${color}">${esc(t.category)}</span></td>
      <td class="muted">${t.note ? esc(t.note) : '—'}</td>
      <td>
        <span class="status-dot ${dotClass}"></span>
        <span style="text-transform:capitalize">${t.status}</span>
      </td>
      <td class="align-right amount-cell ${amtClass}">${sign}${fmtMoney(t.amount)}</td>
    </tr>
  `;
}

/**
 * Render the full transaction table body.
 * @param {Array}       transactions
 * @param {HTMLElement} tbody
 */
export function renderTransactionList(transactions, tbody) {
  if (!transactions.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No transactions match your filters.</td></tr>`;
    return;
  }
  tbody.innerHTML = transactions.map(renderRow).join('');
}

// ─────────────────────────────────────────
// RECENT TRANSACTIONS (Overview)
// ─────────────────────────────────────────

/**
 * Render the 5 most recent transactions in card style.
 * @param {Array}       transactions - Already sorted, takes first 5
 * @param {HTMLElement} el
 */
export function renderRecentList(transactions, el) {
  if (!transactions.length) {
    el.innerHTML = '<p class="muted" style="padding:20px 0">No transactions yet.</p>';
    return;
  }

  el.innerHTML = transactions.slice(0, 5).map(t => {
    const sign     = t.type === 'income' ? '+' : '−';
    const amtClass = t.type === 'income' ? 'green' : 'red';
    const color    = categoryColor(t.category);
    const icon     = categoryIcon(t.category);

    return `
      <div class="recent-row">
        <div class="recent-icon" style="background:${color}20;color:${color}">
          ${icon}
        </div>
        <div class="recent-info">
          <div class="recent-merchant">${esc(t.merchant)}</div>
          <div class="muted" style="font-size:11px">${esc(t.category)} · ${fmtDate(t.date)}</div>
        </div>
        <div class="recent-amount ${amtClass}">${sign}${fmtMoney(t.amount)}</div>
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────
// CATEGORY BARS (Overview)
// ─────────────────────────────────────────

/**
 * Render horizontal category spend bars.
 * @param {Object}      grouped - { category: total }
 * @param {HTMLElement} el
 */
export function renderCategoryBars(grouped, el) {
  const entries = Object.entries(grouped).sort(([, a], [, b]) => b - a);
  if (!entries.length) { el.innerHTML = '<p class="muted">No expense data.</p>'; return; }
  const max = entries[0][1];

  el.innerHTML = entries.map(([cat, total]) => {
    const color = categoryColor(cat);
    const pct   = (total / max * 100).toFixed(1);
    return `
      <div class="cat-bar-row">
        <div class="cat-bar-label">
          <span>${esc(cat)}</span>
          <span class="muted">${fmtMoney(total)}</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────
// MONTHLY CHART (Analytics — pure SVG)
// ─────────────────────────────────────────

/**
 * Render a bar chart of monthly expenses using pure SVG.
 * @param {Object}      grouped - { "2025-04": total, ... }
 * @param {HTMLElement} el
 */
export function renderMonthlyChart(grouped, el) {
  const entries = Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length) { el.innerHTML = '<p class="muted">No expense data.</p>'; return; }

  const W    = 560;
  const H    = 220;
  const padL = 50;
  const padB = 36;
  const padT = 20;
  const max  = Math.max(...entries.map(([, v]) => v));
  const chartH = H - padB - padT;
  const slot   = (W - padL) / entries.length;
  const barW   = Math.min(40, slot * 0.6);

  // Grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(f => {
    const y   = padT + chartH * (1 - f);
    const val = (max * f / 1000).toFixed(0) + 'K';
    return `
      <line x1="${padL}" y1="${y}" x2="${W}" y2="${y}" stroke="#1e2d50" stroke-width="1" stroke-dasharray="4 4"/>
      <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${val}</text>
    `;
  }).join('');

  // Bars
  const bars = entries.map(([month, total], i) => {
    const x      = padL + slot * i + slot / 2 - barW / 2;
    const barH   = (total / max) * chartH;
    const y      = padT + chartH - barH;
    const label  = new Date(month + '-01').toLocaleDateString('en-KE', { month: 'short' });
    const valStr = (total / 1000).toFixed(1) + 'K';

    return `
      <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="5"
            fill="url(#barGrad)" opacity="0.9"/>
      <text x="${x + barW / 2}" y="${H - padB + 16}" text-anchor="middle" font-size="11" fill="#64748b">${label}</text>
      <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="10" fill="#e2e8f0">${valStr}</text>
    `;
  }).join('');

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">
      <defs>
        <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stop-color="#6366f1"/>
          <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.6"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${bars}
    </svg>
  `;
}

// ─────────────────────────────────────────
// CATEGORY PIE (Analytics)
// ─────────────────────────────────────────

/**
 * Render a horizontal bar breakdown of category spending.
 * @param {Object}      grouped - { category: total }
 * @param {HTMLElement} el
 * @param {HTMLElement} totalEl - Element to display total
 */
export function renderCategoryPie(grouped, el, totalEl) {
  const entries = Object.entries(grouped).sort(([, a], [, b]) => b - a);
  const total   = entries.reduce((s, [, v]) => s + v, 0);
  if (totalEl) totalEl.textContent = fmtMoney(total);

  if (!entries.length) { el.innerHTML = '<p class="muted">No expense data.</p>'; return; }

  el.innerHTML = entries.map(([cat, val]) => {
    const color = categoryColor(cat);
    const pct   = (val / total * 100).toFixed(1);
    return `
      <div class="pie-row">
        <div class="pie-dot" style="background:${color}"></div>
        <div class="pie-label">${esc(cat)}</div>
        <div class="pie-bar-track">
          <div class="pie-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
        <div class="pie-pct">${pct}%</div>
        <div class="pie-val muted">${fmtMoney(val)}</div>
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────
// TOP MERCHANTS (Analytics)
// ─────────────────────────────────────────

/**
 * Render the top merchants list.
 * @param {Array}       merchants - [{ merchant, total }, ...]
 * @param {HTMLElement} el
 */
export function renderTopMerchants(merchants, el) {
  if (!merchants.length) { el.innerHTML = '<p class="muted">No data.</p>'; return; }

  const max = merchants[0].total;

  el.innerHTML = merchants.map((m, i) => {
    const pct = (m.total / max * 100).toFixed(0);
    return `
      <div class="merchant-row">
        <div class="merchant-rank">${i + 1}</div>
        <div class="merchant-name">${esc(m.merchant)}</div>
        <div style="flex:1;height:4px;background:var(--border);border-radius:2px;margin:0 12px">
          <div style="height:100%;width:${pct}%;background:var(--accent);border-radius:2px"></div>
        </div>
        <div class="merchant-amount red">−${fmtMoney(m.total)}</div>
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────
// MODAL: TRANSACTION DETAIL
// ─────────────────────────────────────────

/**
 * Render a transaction detail inside the modal body.
 * @param {Object}      t  - Transaction object
 * @param {HTMLElement} el - Modal body element
 */
export function renderModalDetail(t, el) {
  const sign     = t.type === 'income' ? '+' : '−';
  const amtClass = t.type === 'income' ? 'green' : 'red';
  const color    = categoryColor(t.category);
  const statusMap = { completed: 'green', pending: 'gold', failed: 'red' };

  el.innerHTML = `
    <div class="modal-amount-big ${amtClass}">
      ${sign}${fmtMoney(t.amount)}
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">ID</span>
      <span class="modal-detail-value muted">${t.id}</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Date</span>
      <span class="modal-detail-value">${fmtDate(t.date)}</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Merchant</span>
      <span class="modal-detail-value">${esc(t.merchant)}</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Category</span>
      <span class="modal-detail-value">
        <span class="badge" style="--clr:${color}">${esc(t.category)}</span>
      </span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Type</span>
      <span class="modal-detail-value ${t.type === 'income' ? 'green' : 'red'}" style="text-transform:capitalize">${t.type}</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Status</span>
      <span class="modal-detail-value">
        <span class="status-dot ${statusMap[t.status] || ''}"></span>
        <span style="text-transform:capitalize">${t.status}</span>
      </span>
    </div>
    ${t.note ? `
    <div class="modal-detail-row">
      <span class="modal-detail-label">Note</span>
      <span class="modal-detail-value" style="max-width:60%;text-align:right">${esc(t.note)}</span>
    </div>` : ''}
  `;
}

// ─────────────────────────────────────────
// PAGINATION
// ─────────────────────────────────────────

/**
 * Render pagination controls.
 * @param {number}   total    - Total number of items
 * @param {number}   page     - Current page (0-based)
 * @param {number}   perPage  - Items per page
 * @param {Function} onPage   - Callback with new page index
 * @param {HTMLElement} el
 */
export function renderPagination(total, page, perPage, onPage, el) {
  const pages = Math.ceil(total / perPage);
  if (pages <= 1) { el.innerHTML = ''; return; }

  const btns = [];

  // Prev button
  btns.push(`<button class="page-btn" data-page="${page - 1}" ${page === 0 ? 'disabled' : ''}>‹</button>`);

  // Page number buttons (show max 7 at a time)
  const start = Math.max(0, page - 3);
  const end   = Math.min(pages, start + 7);

  if (start > 0) {
    btns.push(`<button class="page-btn" data-page="0">1</button>`);
    if (start > 1) btns.push(`<span class="muted" style="padding:0 4px">…</span>`);
  }

  for (let i = start; i < end; i++) {
    btns.push(`<button class="page-btn ${i === page ? 'active' : ''}" data-page="${i}">${i + 1}</button>`);
  }

  if (end < pages) {
    if (end < pages - 1) btns.push(`<span class="muted" style="padding:0 4px">…</span>`);
    btns.push(`<button class="page-btn" data-page="${pages - 1}">${pages}</button>`);
  }

  // Next button
  btns.push(`<button class="page-btn" data-page="${page + 1}" ${page === pages - 1 ? 'disabled' : ''}>›</button>`);

  el.innerHTML = btns.join('');

  // Attach click listeners
  el.querySelectorAll('.page-btn:not([disabled])').forEach(btn => {
    btn.addEventListener('click', () => onPage(Number(btn.dataset.page)));
  });
}

// ─────────────────────────────────────────
// FILTER DROPDOWNS
// ─────────────────────────────────────────

/**
 * Populate the category dropdown with unique values.
 * @param {Array<string>} categories
 * @param {HTMLElement}   select
 */
export function populateCategoryDropdown(categories, select) {
  const existing = select.value;
  const options  = categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  select.innerHTML = `<option value="">All Categories</option>${options}`;
  select.value = existing;
}

/**
 * Populate the month dropdown with unique months.
 * @param {Array<string>} months - e.g. ["2025-04", "2025-03"]
 * @param {HTMLElement}   select
 */
export function populateMonthDropdown(months, select) {
  const existing = select.value;
  const options  = months.map(m => {
    const label = new Date(m + '-01').toLocaleDateString('en-KE', { month: 'long', year: 'numeric' });
    return `<option value="${m}">${label}</option>`;
  }).join('');
  select.innerHTML = `<option value="">All Months</option>${options}`;
  select.value = existing;
}

// ─────────────────────────────────────────
// UTILS
// ─────────────────────────────────────────

/** Escape HTML special chars to prevent XSS. */
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
