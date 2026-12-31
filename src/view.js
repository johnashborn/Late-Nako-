import { STAKES, prizeFor } from './config.js';
import { solidAt } from './sim/segment.js';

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

export function resultText({ livesLeft, prize }) {
  if (livesLeft === 0) return { title: 'GAME OVER', detail: 'No lives left. The traps win this one.' };
  return { title: `YOU WIN ₱${prize}`, detail: `Finished with ${livesLeft} ${livesLeft === 1 ? 'life' : 'lives'} left` };
}
