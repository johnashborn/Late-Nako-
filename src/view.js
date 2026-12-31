import { STAKES, START_LIVES, prizeFor } from './config.js';
import { formatTime } from './leaderboard.js';
import { solidAt } from './sim/segment.js';

// In a 24 x 22 box.
export const HEART_PATH = 'M12 21C5 15 1 11.5 1 7a6 6 0 0 1 11-3.3A6 6 0 0 1 23 7c0 4.5-4 8-11 14z';

const HEART = `<svg viewBox="0 0 24 22" aria-hidden="true"><path d="${HEART_PATH}"/></svg>`;
export const heartsHtml = lives => Array.from({ length: START_LIVES }, (_, i) => `<i class="heart${i < lives ? '' : ' lost'}">${HEART}</i>`).join('');

// How one solid terrain cell should appear right now.
export function tileView(def, traps, x, y) {
  const shaking = def.traps.some((d, i) => {
    const live = traps[i];
    if (live.t === undefined || live.t < 0 || x < d.x || x >= d.x + d.w) return false;
    if (d.type === 'fakeFloor') return !live.gone && y >= d.y;
    return d.type === 'fallCeiling' && live.phase === 'idle' && y >= d.y && y < d.y + d.h;
  });
  return { shown: solidAt(def, traps, x, y), shaking };
}

// What to draw for a trap besides terrain, or null while it is still a secret.
export function trapView(def, live) {
  switch (def.type) {
    case 'popSpike': return live.t < 0 ? null : { up: live.up };
    case 'fallCeiling': return live.phase === 'falling' || live.phase === 'landed' ? { y: live.y } : null;
    case 'fakeFloor': return live.gone ? { falling: true } : null;
    default: return live;
  }
}

export const payoutRows = () => [3, 2, 1].map(lives => ({ lives, prizes: STAKES.map(s => prizeFor(s, lives)) }));

const count = lives => `${lives || 'No'} ${lives === 1 ? 'life' : 'lives'} left`;
export const deathText = lives => `You died! ${count(lives)}`;

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ENTITIES[c]);

export function resultText({ livesLeft, prize, name, ticks }) {
  if (livesLeft === 0) return { title: 'GAME OVER', detail: 'No lives left. The traps win this one.' };
  return { title: `YOU WIN ₱${prize}`, detail: name ? `${name} finished with ${count(livesLeft)} in ${formatTime(ticks)}` : `Finished with ${count(livesLeft)}` };
}
