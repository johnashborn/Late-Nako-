import { STAKES, START_LIVES } from './config.js';
import { DIFFICULTIES, newSession } from './session.js';

export const KEY = 'trap-platformer.v1';

function isValid(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.ledger) || !DIFFICULTIES.includes(s.settings?.difficulty)) return false;
  if (!s.ledger.every(e => e && Number.isFinite(e.stake) && Number.isFinite(e.prize) && Number.isFinite(e.at))) return false;
  if (s.phase === 'idle') return true;
  if (s.phase === 'result') return Number.isFinite(s.result?.prize);
  const a = s.active;
  return s.phase === 'playing' && !!a && STAKES.includes(a.stake) && DIFFICULTIES.includes(a.difficulty)
    && Number.isInteger(a.seed) && Number.isInteger(a.lives) && a.lives >= 1 && a.lives <= START_LIVES;
}

export function load(storage) {
  let text = null;
  try {
    text = storage.getItem(KEY);
    if (text === null) return newSession();
    const session = JSON.parse(text);
    if (isValid(session)) return session;
  } catch { /* unreadable: handled below */ }
  // Keep the damaged records so the operator can still recover them.
  try { if (text !== null) storage.setItem(`${KEY}.corrupt`, text); } catch { /* nowhere to keep it */ }
  return newSession();
}

export function save(storage, session) {
  try {
    storage.setItem(KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}
