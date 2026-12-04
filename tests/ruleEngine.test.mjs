import assert from 'node:assert/strict';
import test from 'node:test';
import { judgeReceipts, judgeRules, mockReceipts } from '../src/data/mockReceipts.ts';
import { calculateLedger, calculateReceipt, defaults } from '../src/utils/ruleEngine.ts';

test('demo receipts match the published walkthrough', () => {
  const entries = calculateLedger(mockReceipts, defaults);
  assert.deepEqual(entries.map(entry => entry.total), [3800, 6500, 2260, 3600]);
  assert.equal(entries.reduce((sum, entry) => sum + entry.total, 0), 16160);
});

test('the judge scenario applies 40 rubles of the second 100-ruble contribution', () => {
  const [previous, current] = calculateLedger(judgeReceipts, judgeRules);
  assert.equal(previous.total, 10000);
  assert.equal(current.planned, 10000);
  assert.equal(current.total, 4000);
  assert.equal(previous.total + current.total, 14000);
});

test('three rules stack and an exact round-up multiple adds nothing', () => {
  const receipt = {
    ...mockReceipts[0],
    items: [{ name: 'Шоколад', category: 'Сладости', quantity: 2 }],
  };
  const rules = { ...defaults, trigger: '  сладости ', habitAmount: 25 };
  assert.deepEqual(calculateReceipt(receipt, rules, 0).lines.map(line => line.amount), [2800, 1000, 5000]);
  assert.deepEqual(calculateReceipt({ ...receipt, total: 70000, bag: true }, rules, 0).lines.map(line => line.amount), [5000]);
});

test('the cap is shared by receipts in chronological order and resets in January', () => {
  const january = { ...mockReceipts[0], id: 'january', date: '2027-01-01' };
  const receipts = [january, ...mockReceipts];
  const entries = calculateLedger(receipts, { ...defaults, cap: 100 });
  assert.deepEqual(entries.map(entry => entry.total), [3800, 6200, 0, 0, 3800]);
  assert.equal(entries[1].planned - entries[1].total, 300);
});

test('rules can be disabled independently, including a zero monthly cap', () => {
  const receipt = mockReceipts[0];
  assert.equal(calculateReceipt(receipt, { ...defaults, cap: 0 }, 0).total, 0);
  assert.equal(calculateReceipt(receipt, { ...defaults, cap: 0, limit: false }, 0).total, 3800);
  assert.equal(calculateReceipt(receipt, { ...defaults, round: false, noBag: false, habit: false }, 0).total, 0);
});

