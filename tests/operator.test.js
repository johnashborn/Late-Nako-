import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPin, isValidPin, startOfToday, reportRows } from '../src/operator.js';
import { newSession, reduce } from '../src/session.js';

const withPin = reduce(newSession(), { type: 'setPin', value: '2468' });

test('first use sets the PIN', () => assert.equal(checkPin(newSession(), '2468'), 'set'));
test('right PIN is accepted', () => assert.equal(checkPin(withPin, '2468'), 'ok'));
test('wrong PIN is rejected', () => {
  assert.equal(checkPin(withPin, '1111'), 'wrong');
  assert.equal(checkPin(withPin, ''), 'wrong');
});
test('PINs of 3 digits, 9 digits or letters are invalid', () => {
  assert.deepEqual(['123', '123456789', '12a4', ''].map(isValidPin), [false, false, false, false]);
  assert.deepEqual(['1234', '12345678'].map(isValidPin), [true, true]);
});
test('startOfToday is local midnight', () => {
  const noon = new Date(2026, 11, 31, 12, 30).getTime();
  assert.equal(startOfToday(noon), new Date(2026, 11, 31).getTime());
});
test('report compares today with all time', () => {
  const now = new Date(2026, 11, 31, 12).getTime(), old = now - 3 * 86400000;
  const e = (at, prize) => ({ id: at, at, stake: 10, livesLeft: prize ? 3 : 0, prize, difficulty: 'normal', voided: false });
  assert.deepEqual(reportRows([e(old, 40), e(now, 0)], now), [
    ['Games played', '1', '2'], ['Money in', '₱10', '₱20'], ['Money paid out', '₱0', '₱40'],
    ['Net', '₱10', '-₱20'], ['Win rate', '0%', '50%'],
  ]);
});
