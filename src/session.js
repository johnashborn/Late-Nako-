import { START_LIVES, STAKES, TICK_RATE, prizeFor } from './config.js';
import { cleanName } from './name.js';

export const DIFFICULTIES = ['normal', 'hard', 'extreme'];

export const newSession = () =>
  ({ phase: 'idle', active: null, result: null, ledger: [], settings: { difficulty: 'normal', music: true, pin: null } });

// Ends the active run and records it once.
function settle(s, now, livesLeft, voided) {
  const { id, stake, difficulty, resumes = 0, name = '', ticks = 0, screen = 0, level = null, deaths = [] } = s.active;
  const prize = voided ? 0 : prizeFor(stake, livesLeft);
  return {
    ...s,
    phase: voided ? 'idle' : 'result',
    active: null,
    result: voided ? null : { livesLeft, prize, stake, name, ticks },
    ledger: [...s.ledger, { id, at: now, stake, livesLeft, prize, difficulty, voided, resumes, name, ticks, screen, level, deaths }],
  };
}

// `ticks` is playing time so far. It comes along with most actions and never runs backwards.
const timed = (s, { ticks = 0 }) => (ticks > (s.active.ticks ?? 0) ? { ...s, active: { ...s.active, ticks } } : s);

// Changes the matching ledger entries of one name within a day, or returns `s` if there are none.
function editName(s, { since, until }, name, change) {
  const hit = e => e.name === name && e.at >= since && e.at < until;
  return s.ledger.some(hit) ? { ...s, ledger: s.ledger.map(e => (hit(e) ? { ...e, ...change } : e)) } : s;
}

// Pure state machine. An action that makes no sense in this phase returns `s` itself.
export function reduce(s, action) {
  const playing = s.phase === 'playing';
  switch (action.type) {
    case 'start':
      if (s.phase !== 'idle' || !STAKES.includes(action.stake)) return s;
      return {
        ...s,
        phase: 'playing',
        active: {
          id: (s.ledger.at(-1)?.id ?? 0) + 1, seed: action.seed, stake: action.stake,
          difficulty: s.settings.difficulty, lives: START_LIVES, startedAt: action.now, resumes: 0,
          name: cleanName(action.name), level: action.level ?? null, ticks: 0, screen: 0, deaths: [],
        },
      };
    // The page was reloaded mid-run. Counted so the operator can spot someone dodging deaths.
    case 'resume':
      return playing ? { ...s, active: { ...s.active, resumes: (s.active.resumes ?? 0) + 1 } } : s;
    // The player got to a new screen (counted from 0). Deaths and refreshes restart from it.
    case 'reach':
      if (!playing || action.screen <= (s.active.screen ?? 0)) return s;
      return timed({ ...s, active: { ...s.active, screen: action.screen } }, action);
    case 'time': return playing ? timed(s, action) : s;
    case 'die': {
      if (!playing) return s;
      const { screen = 0, deaths = [] } = s.active, lives = s.active.lives - 1;
      const after = timed({ ...s, active: { ...s.active, lives, deaths: [...deaths, screen] } }, action);
      return lives > 0 ? after : settle(after, action.now, 0, false);
    }
    case 'finish': return playing ? settle(timed(s, action), action.now, s.active.lives, false) : s;
    case 'void': return playing ? settle(s, action.now, s.active.lives, true) : s;
    case 'clear': return s.phase === 'result' ? { ...s, phase: 'idle', result: null } : s;
    case 'setDifficulty':
      return DIFFICULTIES.includes(action.value) ? { ...s, settings: { ...s.settings, difficulty: action.value } } : s;
    case 'setMusic': return { ...s, settings: { ...s.settings, music: action.value } };
    case 'rename': {
      const name = cleanName(action.to);
      return name ? editName(s, action, action.from, { name }) : s;
    }
    case 'hide': return editName(s, action, action.name, { hidden: action.hidden });
    case 'setPin': return { ...s, settings: { ...s.settings, pin: action.value } };
    default: return s;
  }
}

export function summary(ledger, sinceMs = 0) {
  const counted = ledger.filter(e => !e.voided && e.at >= sinceMs);
  const total = f => counted.reduce((sum, e) => sum + f(e), 0);
  const games = counted.length, moneyIn = total(e => e.stake), moneyOut = total(e => e.prize);
  const wins = total(e => (e.livesLeft > 0 ? 1 : 0));
  return { games, moneyIn, moneyOut, net: moneyIn - moneyOut, wins, winRate: games ? wins / games : 0 };
}

const plusOne = n => (Number.isInteger(n) ? n + 1 : '');

export function toCsv(ledger) {
  const lines = ledger.map(e =>
    [e.id, new Date(e.at).toISOString(), e.name ?? '', e.stake, e.livesLeft, e.prize,
      Number.isFinite(e.ticks) ? Math.floor(e.ticks / TICK_RATE) : '', plusOne(e.level), plusOne(e.screen), e.difficulty, e.voided ? 'yes' : 'no', e.resumes ?? 0].join(','));
  return ['id,date,name,stake,lives_left,prize,seconds,level,screen_reached,difficulty,voided,refreshes', ...lines].join('\r\n') + '\r\n';
}
