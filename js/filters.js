// js/filters.js — Filter, sort, group, and export logic

'use strict';

// ─────────────────────────────────────────
// FILTERING
// ─────────────────────────────────────────

/**
 * Apply all active filters to the transaction array.
 * @param {Array}  transactions - Full list of transactions
 * @param {Object} filters      - { search, category, type, status, month }
 * @returns {Array} Filtered transactions
 */
export function applyFilters(transactions, { search = '', category = '', type = '', status = '', month = '' }) {
  return transactions.filter(t => {

    // Search: match merchant name or note
    if (search) {
      const q = search.toLowerCase();
      const inMerchant = t.merchant.toLowerCase().includes(q);
      const inNote     = (t.note || '').toLowerCase().includes(q);
      if (!inMerchant && !inNote) return false;
    }

    // Category exact match
    if (category && t.category !== category) return false;

    // Type: income | expense
    if (type && t.type !== type) return false;

    // Status: completed | pending | failed
    if (status && t.status !== status) return false;

    // Month: "2025-04"
    if (month && t.date.slice(0, 7) !== month) return false;

    return true;
  });
}

// ─────────────────────────────────────────
// SORTING
// ─────────────────────────────────────────

/**
 * Sort transactions by a given key and direction.
 * @param {Array}  transactions
 * @param {string} key  - 'date' | 'amount' | 'merchant'
 * @param {string} dir  - 'asc' | 'desc'
 * @returns {Array} New sorted array (does not mutate original)
 */
export function sortTransactions(transactions, key = 'date', dir = 'desc') {
  return [...transactions].sort((a, b) => {
    let av = a[key];
    let bv = b[key];

    if (key === 'date')     { av = new Date(av);       bv = new Date(bv); }
    if (key === 'amount')   { av = Number(av);         bv = Number(bv); }
    if (key === 'merchant') { av = av.toLowerCase();   bv = bv.toLowerCase(); }

    if (av < bv) return dir === 'asc' ? -1 : 1;
    if (av > bv) return dir === 'asc' ?  1 : -1;
    return 0;
  });
}

// ─────────────────────────────────────────
// STATS / AGGREGATIONS
// ─────────────────────────────────────────

/**
 * Compute summary stats for a set of transactions.
 * Only 'completed' transactions count toward totals.
 * @param {Array} transactions
 * @returns {Object} { income, expenses, balance, savingsRate, count }
 */
export function computeStats(transactions) {
  const completed = transactions.filter(t => t.status === 'completed');

  const income   = completed.filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expenses = completed.filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance     = income - expenses;
  const savingsRate = income > 0
    ? ((balance / income) * 100).toFixed(1)
    : '0.0';

  return { income, expenses, balance, savingsRate: Number(savingsRate), count: transactions.length };
}

/**
 * Group expense transactions by category and sum amounts.
 * @param {Array} transactions
 * @returns {Object} { categoryName: totalAmount, ... }
 */
export function groupByCategory(transactions) {
  return transactions
    .filter(t => t.type === 'expense' && t.status === 'completed')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});
}

/**
 * Group expense transactions by month (YYYY-MM) and sum amounts.
 * @param {Array} transactions
 * @returns {Object} { "2025-04": totalAmount, ... }
 */
export function groupByMonth(transactions) {
  return transactions
    .filter(t => t.type === 'expense' && t.status === 'completed')
    .reduce((acc, t) => {
      const month = t.date.slice(0, 7);
      acc[month] = (acc[month] || 0) + t.amount;
      return acc;
    }, {});
}

/**
 * Find the top N merchants by total spend.
 * @param {Array}  transactions
 * @param {number} limit - Max number of merchants to return
 * @returns {Array} [{ merchant, total }, ...]
 */
export function getTopMerchants(transactions, limit = 5) {
  const totals = transactions
    .filter(t => t.type === 'expense' && t.status === 'completed')
    .reduce((acc, t) => {
      acc[t.merchant] = (acc[t.merchant] || 0) + t.amount;
      return acc;
    }, {});

  return Object.entries(totals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([merchant, total]) => ({ merchant, total }));
}

// ─────────────────────────────────────────
// DROPDOWN HELPERS
// ─────────────────────────────────────────

/**
 * Extract unique sorted category names.
 * @param {Array} transactions
 * @returns {Array<string>}
 */
export function getUniqueCategories(transactions) {
  return [...new Set(transactions.map(t => t.category))].sort();
}

/**
 * Extract unique months (YYYY-MM) in reverse-chronological order.
 * @param {Array} transactions
 * @returns {Array<string>}
 */
export function getUniqueMonths(transactions) {
  return [...new Set(transactions.map(t => t.date.slice(0, 7)))]
    .sort()
    .reverse();
}

/**
 * Format a YYYY-MM string to a readable "April 2025".
 * @param {string} ym - e.g. "2025-04"
 * @returns {string}
 */
export function formatMonthLabel(ym) {
  return new Date(ym + '-01').toLocaleDateString('en-KE', { month: 'long', year: 'numeric' });
}

// ─────────────────────────────────────────
// CSV EXPORT
// ─────────────────────────────────────────

/**
 * Export a list of transactions as a downloadable CSV file.
 * @param {Array} transactions
 */
export function exportToCSV(transactions) {
  const headers = ['ID', 'Date', 'Merchant', 'Category', 'Type', 'Amount (KES)', 'Status', 'Note'];

  const rows = transactions.map(t => [
    t.id,
    t.date,
    t.merchant,
    t.category,
    t.type,
    t.amount,
    t.status,
    t.note || '',
  ]);

  const csvContent = [headers, ...rows]
    .map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href     = url;
  link.download = `fintrack-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
