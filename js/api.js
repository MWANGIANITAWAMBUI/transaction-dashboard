// js/api.js — Data layer: fetch & cache transactions from mock JSON

'use strict';

let _cache = null;

/**
 * Fetch all transactions from the JSON file (acts as our REST API).
 * Caches the result in memory so we only hit the "API" once.
 * @returns {Promise<Array>} Array of transaction objects
 */
export async function getTransactions() {
  if (_cache) return _cache;

  const res = await fetch('data/transactions.json');

  if (!res.ok) {
    throw new Error(`Failed to load transactions: ${res.status} ${res.statusText}`);
  }

  _cache = await res.json();
  return _cache;
}

/**
 * Invalidate the cache (useful if we add real write operations later).
 */
export function invalidateCache() {
  _cache = null;
}

/**
 * Simulate adding a new transaction (writes to cache only — no real backend).
 * In a real app this would POST to /api/transactions.
 * @param {Object} txn - Transaction object
 * @returns {Promise<Object>} The saved transaction (with generated ID)
 */
export async function addTransaction(txn) {
  const all = await getTransactions();
  const newTxn = {
    ...txn,
    id: `TXN${String(all.length + 1).padStart(3, '0')}`,
    status: txn.status || 'completed',
  };
  _cache = [newTxn, ...all];
  return newTxn;
}
