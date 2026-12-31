import test from 'node:test';
import assert from 'node:assert/strict';
import { readPad, createInputGate, padStatus, pickPad, merge, readMenu, createMenuRepeat } from '../src/input.js';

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

const on = menu => Object.keys(menu).filter(k => menu[k]);
test('menu input reads the stick, the d-pad and the buttons', () => {
  const stick = (x, y) => on(readMenu({ ...pad(), axes: [x, y] }));
  assert.deepEqual([stick(0, 0.2), stick(0, -0.9), stick(0, 0.9), stick(-0.9, 0), stick(0.9, 0)], [[], ['up'], ['down'], ['left'], ['right']]);
  assert.deepEqual(stick(0.6, 0.9), ['down']);
  assert.deepEqual([12, 13, 14, 15, 0, 1, 9].map(b => on(readMenu(pad(0, [b])))[0]), ['up', 'down', 'left', 'right', 'ok', 'del', 'start']);
  assert.deepEqual(on(readMenu(null)), []);
});
test('menu input reads the hat of generic pads, and any face button presses', () => {
  const usb = (hat, pressed) => on(readMenu({ ...pad(0, pressed), mapping: '', axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, hat] }));
  assert.deepEqual([-1, 1 / 7, 5 / 7, -3 / 7].map(h => usb(h)), [['up'], ['down'], ['left'], ['right']]);
  assert.deepEqual([usb(0), usb(9 / 7)], [[], []]);
  assert.deepEqual([0, 1, 2, 3].map(b => usb(0, [b])), Array(4).fill(['ok']));
});
test('a menu press fires once, a held direction repeats, a held button does not', () => {
  const menu = createMenuRepeat(), held = k => ({ ...readMenu(null), [k]: true }), none = readMenu(null);
  menu.poll(none, 0);
  assert.deepEqual(menu.poll(held('right'), 10), ['right']);
  assert.deepEqual(menu.poll(held('right'), 200), []);
  assert.deepEqual(menu.poll(held('right'), 420), ['right']);
  assert.deepEqual(menu.poll(held('right'), 440), []);
  assert.deepEqual(menu.poll(held('right'), 540), ['right']);
  menu.poll(none, 600);
  assert.deepEqual(menu.poll(held('ok'), 610), ['ok']);
  assert.deepEqual(menu.poll(held('ok'), 5000), []);
});
test('a button already held when the menu opens does nothing until let go', () => {
  const menu = createMenuRepeat(), none = readMenu(null), ok = { ...none, ok: true };
  menu.poll(none, 0);
  menu.reset();
  assert.deepEqual(menu.poll(ok, 10), []);
  assert.deepEqual(menu.poll(ok, 900), []);
  menu.poll(none, 910);
  assert.deepEqual(menu.poll(ok, 920), ['ok']);
});
