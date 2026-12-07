import test from 'node:test';
import assert from 'node:assert/strict';

import { financeSummary } from '../src/lib/finance.ts';
const entry = (id, metadata, dueDate = '2026-12-05', status = 'done') => ({ id, title: id, metadata, dueDate, createdAt: dueDate, status });

test('monthly cashflow excludes opening balances, future bills and other currencies', () => {
  const result = financeSummary([
    entry('opening', {kind:'income', amount:1000, openingBalance:true}),
    entry('income', {kind:'income', amount:200}),
    entry('food', {kind:'expense', amount:50, category:'Food'}),
    entry('future', {kind:'expense', amount:80, recurring:'monthly'}, '2026-12-25', 'active'),
    entry('old', {kind:'expense', amount:25}, '2026-11-05'),
    entry('eur', {kind:'expense', amount:10, currency:'EUR'}),
  ], '2026-12', '2026-12-07');
  assert.equal(result.income, 200);
  assert.equal(result.expenses, 50);
  assert.equal(result.net, 150);
  assert.deepEqual(result.categories, [{name:'Food', amount:50}]);
  assert.equal(result.balance, 1125);
});

test('budgets and goals are not expenses and recurring income is not a bill', () => {
  const result = financeSummary([
    entry('budget', {kind:'budget', amount:300, category:'Food'}, '2026-12-05', 'active'),
    entry('goal', {kind:'goal', amount:10000}),
    entry('bill', {kind:'expense', amount:50, recurring:'monthly'}, '2026-12-25', 'active'),
    entry('grant', {kind:'income', amount:3600, recurring:'quarterly'}, '2026-12-25', 'active'),
  ], '2026-12', '2026-12-07');
  assert.equal(result.expenses, 0);
  assert.equal(result.bills.length, 1);
  assert.equal(result.budgets.length, 1);
  assert.equal(result.goals.length, 1);
});
