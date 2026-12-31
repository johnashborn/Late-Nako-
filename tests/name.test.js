import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, newPad, movePad, pressPad, typeKey, KEYS, MAX_NAME } from '../src/name.js';

const typed = text => [...text].reduce(typeKey, newPad());

test('names are upper case, tidy and at most 12 characters', () => {
  assert.equal(cleanName('  maria   clara '), 'MARIA CLARA');
  assert.equal(cleanName('Niño'), 'NIÑO');
  assert.equal(cleanName('abcdefghijklmnop'), 'ABCDEFGHIJKL');
  assert.equal(cleanName('abcdefghijk lm'), 'ABCDEFGHIJK');
  assert.equal(MAX_NAME, 12);
});
test('names cannot carry markup, formulas or nothing at all', () => {
  assert.equal(cleanName('<b>jo</b>'), 'BJOB');
  assert.equal(cleanName('=1+1'), '11');
  assert.equal(cleanName('-5'), '5');
  for (const empty of ['', '   ', '...', null, undefined, '😀']) assert.equal(cleanName(empty), '');
});
test('typing adds letters, single spaces and stops at the limit', () => {
  assert.equal(typed('jun  v').text, 'JUN V');
  assert.equal(typed(' a').text, 'A');
  assert.equal(typed('abcdefghijklmnop').text, 'ABCDEFGHIJKL');
  assert.equal(typeKey(typed('jun'), 'Backspace').text, 'JU');
  assert.equal(typeKey(typed('jun'), 'Shift').text, 'JUN');
  assert.equal(typeKey(newPad(), 'Backspace').text, '');
});
test('Enter finishes only when there is a name', () => {
  assert.equal(typeKey(typed('jun'), 'Enter').done, true);
  assert.equal(typeKey(newPad(), 'Enter').done, false);
});
test('the highlight wraps around in every direction', () => {
  const at = p => KEYS[p.row][p.col];
  assert.equal(at(newPad()), 'A');
  assert.equal(at(movePad(newPad(), 'right')), 'B');
  assert.equal(at(movePad(newPad(), 'left')), 'J');
  assert.equal(at(movePad(newPad(), 'down')), 'K');
  assert.equal(at(movePad(newPad(), 'up')), 'SPACE');
});
test('every key can be reached and left again', () => {
  const seen = new Set(), queue = [newPad()];
  while (queue.length) {
    const p = queue.pop(), key = `${p.row},${p.col}`;
    assert.ok(KEYS[p.row][p.col], key);
    if (seen.has(key)) continue;
    seen.add(key);
    for (const d of ['up', 'down', 'left', 'right']) queue.push(movePad(p, d));
  }
  assert.equal(seen.size, KEYS.flat().length);
});
test('a name can be entered with the controller alone', () => {
  const go = (p, ...dirs) => dirs.reduce(movePad, p);
  let p = pressPad(go(newPad(), 'right')); // B
  p = pressPad(go(p, 'left')); // A
  assert.equal(p.text, 'BA');
  while (KEYS[p.row][p.col] !== 'DELETE') p = go(p, KEYS[p.row].length > 3 ? 'up' : 'right');
  p = pressPad(p);
  assert.equal(p.text, 'B');
  while (KEYS[p.row][p.col] !== 'START') p = go(p, 'right');
  assert.equal(pressPad(p).done, true);
});
test('START does nothing without a name, and a full name moves the highlight to START', () => {
  let p = newPad();
  while (KEYS[p.row][p.col] !== 'START') p = movePad(p, p.row === KEYS.length - 1 ? 'right' : 'up');
  assert.equal(pressPad(p).done, false);
  p = typed('abcdefghijk');
  p = pressPad(p);
  assert.equal(p.text.length, 12);
  assert.equal(KEYS[p.row][p.col], 'START');
});
