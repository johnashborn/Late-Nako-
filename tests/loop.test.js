import test from 'node:test';
import assert from 'node:assert/strict';
import { advance } from '../src/loop.js';

test('a 10 second stall yields at most 5 ticks and drops the rest', () => {
  const r = advance(0, 10000);
  assert.equal(r.ticks, 5);
  assert.ok(r.accumulatorMs < 1000 / 60);
});
for (const hz of [60, 144])
  test(`${hz} Hz frames give 600 ticks in 10 seconds, within 1`, () => {
    let acc = 0, total = 0;
    for (let i = 0; i < hz * 10; i++) {
      const r = advance(acc, 1000 / hz);
      acc = r.accumulatorMs;
      total += r.ticks;
    }
    assert.ok(Math.abs(total - 600) <= 1, `${total}`);
  });
