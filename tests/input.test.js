import test from 'node:test';
import assert from 'node:assert/strict';
import { readPad, createInputGate, padStatus, merge } from '../src/input.js';

const pad = (x = 0, pressed = []) =>
  ({ connected: true, axes: [x, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i) })) });

test('stick inside deadzone is neutral', () => {
  assert.deepEqual(readPad(pad(0.34)), { left: false, right: false, jump: false });
  assert.equal(readPad(pad(0.36)).right, true);
  assert.equal(readPad(pad(-0.36)).left, true);
});
test('d-pad overrides a neutral stick', () => {
  assert.equal(readPad(pad(0.1, [14])).left, true);
  assert.equal(readPad(pad(0, [15])).right, true);
});
test('buttons 0 and 1 jump and others do not', () => {
  assert.deepEqual([0, 1, 2, 9].map(b => readPad(pad(0, [b])).jump), [true, true, false, false]);
});
test('a missing or odd pad reads as neutral', () => {
  assert.deepEqual(readPad(null), { left: false, right: false, jump: false });
  assert.deepEqual(readPad({ axes: [], buttons: [] }), { left: false, right: false, jump: false });
});
test('held jump is ignored after reset until released', () => {
  const gate = createInputGate(), held = { left: false, right: true, jump: true }, free = { ...held, jump: false };
  gate.reset();
  assert.deepEqual(gate.filter(held), free);
  assert.equal(gate.filter(held).jump, false);
  gate.filter(free);
  assert.equal(gate.filter(held).jump, true);
  gate.reset();
  assert.equal(gate.filter(held).jump, false);
});
test('lost only after a pad was used', () => {
  assert.equal(padStatus(false, [null, null]), 'ok');
  assert.equal(padStatus(true, [null, null]), 'lost');
  assert.equal(padStatus(true, [null, pad()]), 'ok');
  assert.equal(padStatus(true, [{ ...pad(), connected: false }]), 'lost');
});
test('merge combines sources', () => {
  assert.deepEqual(merge({ left: true, right: false, jump: false }, { left: false, right: false, jump: true }), { left: true, right: false, jump: true });
});
