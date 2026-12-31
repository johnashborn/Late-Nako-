import { STAKES, START_LIVES, SCREENS } from './config.js';
import { DIFFICULTIES, newSession } from './session.js';
import { LEVELS } from './levels/index.js';

export const KEY = 'trap-platformer.v1';

// Fields added later: older records lack them, but a wrong type means damage.
const hasSoundExtras = ({ name = '', ticks = 0, deaths = [] }) =>
  typeof name === 'string' && Number.isFinite(ticks) && Array.isArray(deaths);

function isValid(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.ledger) || !DIFFICULTIES.includes(s.settings?.difficulty)) return false;
  if (!s.ledger.every(e => e && Number.isFinite(e.stake) && Number.isFinite(e.prize) && Number.isFinite(e.at) && hasSoundExtras(e))) return false;
  if (s.phase === 'idle') return true;
  if (s.phase === 'result') return Number.isFinite(s.result?.prize);
  const a = s.active, screen = a?.screen ?? 0, level = a?.level ?? 0; // Older saves have neither.
  return s.phase === 'playing' && !!a && STAKES.includes(a.stake) && DIFFICULTIES.includes(a.difficulty)
    && Number.isInteger(a.seed) && Number.isInteger(a.lives) && a.lives >= 1 && a.lives <= START_LIVES
    && Number.isInteger(screen) && screen >= 0 && screen < SCREENS
    && Number.isInteger(level) && level >= 0 && level < LEVELS.length && hasSoundExtras(a);
}

// Calls onDamage(kept) when saved records are unreadable; `kept` says whether a backup was made.
export function load(storage, { now = 0, onDamage = () => {} } = {}) {
  let text = null;
  try {
    text = storage.getItem(KEY);
    if (text === null) return newSession();
    const session = JSON.parse(text);
    // Records from before a setting existed get its usual value.
    if (isValid(session)) return { ...session, settings: { ...newSession().settings, ...session.settings } };
  } catch { /* unreadable: handled below */ }
  // Keep the damaged records so the operator can still recover them.
  if (text !== null) {
    let kept = true;
    try { storage.setItem(`${KEY}.corrupt.${now}`, text); } catch { kept = false; }
    onDamage(kept);
  }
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

// Opens the saved session. If old records are damaged and could not be backed up,
// saving is refused until release(), because it would destroy the only copy.
export function openStore(storage, now) {
  const store = {
    damage: null,
    damagedText: null,
    save: session => store.damage !== 'unsaved' && save(storage, session),
    release() { store.damage = store.damagedText = null; },
  };
  store.session = load(storage, { now, onDamage: kept => { store.damage = kept ? 'kept' : 'unsaved'; } });
  if (store.damage === 'unsaved') store.damagedText = storage.getItem(KEY);
  return store;
}
