import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/rng.js';

test('same seed gives same sequence', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.int(4), b.int(4));
});
test('int stays in range and reaches every value', () => {
  const r = createRng(7), seen = new Set();
  for (let i = 0; i < 500; i++) seen.add(r.int(4));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
});
