import { START_LIVES, STAKES, prizeFor } from './config.js';

export const DIFFICULTIES = ['normal', 'hard'];

export const newSession = () =>
  ({ phase: 'idle', active: null, result: null, ledger: [], settings: { difficulty: 'normal', pin: null } });

// Ends the active run and records it once.
function settle(s, now, livesLeft, voided) {
  const { id, stake, difficulty, resumes = 0 } = s.active;
  const prize = voided ? 0 : prizeFor(stake, livesLeft);
  return {
    ...s,
    phase: voided ? 'idle' : 'result',
    active: null,
    result: voided ? null : { livesLeft, prize, stake },
    ledger: [...s.ledger, { id, at: now, stake, livesLeft, prize, difficulty, voided, resumes }],
  };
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
          difficulty: s.settings.difficulty, lives: START_LIVES, startedAt: action.now, resumes: 0, screen: 0,
        },
      };
    // The page was reloaded mid-run. Counted so the operator can spot someone dodging deaths.
    case 'resume':
      return playing ? { ...s, active: { ...s.active, resumes: (s.active.resumes ?? 0) + 1 } } : s;
    // The player got to a new screen (counted from 0). Deaths and refreshes restart from it.
    case 'reach':
      return playing && action.screen > (s.active.screen ?? 0) ? { ...s, active: { ...s.active, screen: action.screen } } : s;
    case 'die': {
      if (!playing) return s;
      const lives = s.active.lives - 1;
      return lives > 0 ? { ...s, active: { ...s.active, lives } } : settle(s, action.now, 0, false);
    }
    case 'finish': return playing ? settle(s, action.now, s.active.lives, false) : s;
    case 'void': return playing ? settle(s, action.now, s.active.lives, true) : s;
    case 'clear': return s.phase === 'result' ? { ...s, phase: 'idle', result: null } : s;
    case 'setDifficulty':
      return DIFFICULTIES.includes(action.value) ? { ...s, settings: { ...s.settings, difficulty: action.value } } : s;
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

export function toCsv(ledger) {
  const lines = ledger.map(e =>
    [e.id, new Date(e.at).toISOString(), e.stake, e.livesLeft, e.prize, e.difficulty, e.voided ? 'yes' : 'no', e.resumes ?? 0].join(','));
  return ['id,date,stake,lives_left,prize,difficulty,voided,refreshes', ...lines].join('\r\n') + '\r\n';
}
