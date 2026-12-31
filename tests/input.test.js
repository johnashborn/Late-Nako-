import test from 'node:test';
import assert from 'node:assert/strict';
import { readPad, createInputGate, padStatus, pickPad, merge } from '../src/input.js';

const pad = (x = 0, pressed = []) =>
  ({ connected: true, index: 0, mapping: 'standard', axes: [x, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i) })) });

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
test('lost only when the pad in use disappears', () => {
  const second = { ...pad(), index: 1 };
  assert.equal(padStatus(null, [null, null]), 'ok');
  assert.equal(padStatus(0, [null, null]), 'lost');
  assert.equal(padStatus(0, [pad()]), 'ok');
  assert.equal(padStatus(0, [{ ...pad(), connected: false }]), 'lost');
  assert.equal(padStatus(0, [null, second]), 'lost');
});
test('the pad in use is the one giving input', () => {
  const idle = pad(), busy = { ...pad(1), index: 1 };
  assert.equal(pickPad(null, []), null);
  assert.equal(pickPad(null, [idle]), 0);
  assert.equal(pickPad(0, [idle, busy]), 1);
  assert.equal(pickPad(1, [idle]), 1);
  assert.equal(pickPad(1, [pad(0, [0])]), 0);
});
test('generic USB pads can use the hat d-pad and any face button', () => {
  const usb = (hat, pressed) => ({ ...pad(0, pressed), mapping: '', axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, hat] });
  const dir = hat => { const { left, right } = readPad(usb(hat)); return [left, right]; };
  assert.deepEqual([-0.714, -0.428, -0.143].map(dir), Array(3).fill([false, true]));
  assert.deepEqual([0.428, 0.714, 1].map(dir), Array(3).fill([true, false]));
  assert.deepEqual([-1, 0.143, 0, 1.286, 3.286].map(dir), Array(5).fill([false, false]));
  assert.deepEqual([0, 1, 2, 3, 4].map(b => readPad(usb(0, [b])).jump), [true, true, true, true, false]);
});
test('merge combines sources', () => {
  assert.deepEqual(merge({ left: true, right: false, jump: false }, { left: false, right: false, jump: true }), { left: true, right: false, jump: true });
});
