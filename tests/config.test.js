import test from 'node:test';
import assert from 'node:assert/strict';
import { prizeFor } from '../src/config.js';

test('prizes match the spec', () => {
  assert.deepEqual([3, 2, 1, 0].map(l => prizeFor(5, l)), [20, 10, 5, 0]);
  assert.deepEqual([3, 2, 1, 0].map(l => prizeFor(10, l)), [40, 20, 10, 0]);
  assert.throws(() => prizeFor(7, 3), RangeError);
});
