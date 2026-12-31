import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, movePlace, levelOf } from '../src/place.js';
import { LEVELS } from '../src/levels/index.js';

test('every level can be chosen, plus a surprise', () => {
  assert.deepEqual(PLACES, ['Campus Walk', 'Chocolate Hills', 'Limestone Cave', 'Surprise me']);
  assert.deepEqual(PLACES.map((_, i) => levelOf(i)), [...LEVELS.keys(), null]);
});
test('moving goes round in both directions', () => {
  assert.equal(movePlace(0, 'right'), 1);
  assert.equal(movePlace(3, 'right'), 0);
  assert.equal(movePlace(0, 'left'), 3);
  assert.deepEqual([movePlace(1, 'down'), movePlace(1, 'up')], [2, 0]);
});
