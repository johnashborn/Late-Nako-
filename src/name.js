export const MAX_NAME = 12;

// Upper case letters, digits, spaces, dots and hyphens, starting with a letter or digit.
// Nothing else gets through, so a name is safe to show, save and open in a spreadsheet.
export function cleanName(text) {
  const kept = String(text ?? '').normalize('NFC').toUpperCase()
    .replace(/[^\p{Script=Latin}0-9 .-]/gu, '').replace(/ +/g, ' ').replace(/^[ .-]+/, '');
  return [...kept].slice(0, MAX_NAME).join('').trim();
}

// The on-screen keyboard. The last row holds actions.
export const KEYS = [[...'ABCDEFGHIJ'], [...'KLMNOPQRST'], [...'UVWXYZÑ.-'], [...'1234567890'], ['SPACE', 'DELETE', 'START']];
const ACTIONS = KEYS.length - 1;
const WIDEST = 10;

export const newPad = () => ({ text: '', row: 0, col: 0, done: false });

export function movePad(pad, dir) {
  if (dir === 'left' || dir === 'right') {
    const n = KEYS[pad.row].length;
    return { ...pad, col: (pad.col + (dir === 'right' ? 1 : n - 1)) % n };
  }
  const row = (pad.row + (dir === 'down' ? 1 : KEYS.length - 1)) % KEYS.length;
  // The three action keys are wide, so columns are matched by position on screen.
  const col = row === ACTIONS ? Math.floor(pad.col * KEYS[ACTIONS].length / WIDEST)
    : pad.row === ACTIONS ? [1, 5, 8][pad.col]
      : Math.min(pad.col, KEYS[row].length - 1);
  return { ...pad, row, col };
}

function append(pad, char) {
  const full = [...pad.text].length >= MAX_NAME;
  if (full || (char === ' ' && (!pad.text || pad.text.endsWith(' ')))) return pad;
  const text = pad.text + char.toUpperCase();
  if (char !== ' ' && cleanName(text) !== text) return pad;
  return { ...pad, text };
}
const erase = pad => ({ ...pad, text: [...pad.text].slice(0, -1).join('') });
const finish = pad => ({ ...pad, done: cleanName(pad.text) !== '' });

// Presses the highlighted key.
export function pressPad(pad) {
  const key = KEYS[pad.row][pad.col];
  if (key === 'START') return finish(pad);
  if (key === 'DELETE') return erase(pad);
  const next = append(pad, key === 'SPACE' ? ' ' : key);
  return [...next.text].length === MAX_NAME ? { ...next, row: ACTIONS, col: KEYS[ACTIONS].indexOf('START') } : next;
}

// Applies one key of the real keyboard, named as in KeyboardEvent.key.
export function typeKey(pad, key) {
  if (key === 'Enter') return finish(pad);
  if (key === 'Backspace') return erase(pad);
  return [...key].length === 1 ? append(pad, key) : pad;
}
