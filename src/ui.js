import { STAKES, START_LIVES } from './config.js';
import { LEVELS } from './levels/index.js';
import { GAME_TITLE } from './theme.js';
import { payoutRows, resultText, deathText } from './view.js';

const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15 1 11.5 1 7a6 6 0 0 1 11-3.3A6 6 0 0 1 23 7c0 4.500-4 8-11 14z"/></svg>';
const hearts = n => Array.from({ length: START_LIVES }, (_, i) => `<i class="heart${i < n ? '' : ' lost'}">${HEART}</i>`).join('');

// Everything here is built from numbers and fixed text, never from player input.
function idleHtml() {
  const rows = payoutRows().map(r =>
    `<tr><th scope="row">${hearts(r.lives)}<span class="sr">${r.lives} ${r.lives === 1 ? 'life' : 'lives'} left</span></th>${r.prizes.map(p => `<td>₱${p}</td>`).join('')}</tr>`).join('');
  return `<div class="idle"><h1>${GAME_TITLE}</h1>
    <p class="tag">Get to class. Everything is trying to stop you.</p>
    <table><thead><tr><th scope="col">Lives left at the door</th>${STAKES.map(s => `<th scope="col">Pay ₱${s}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p class="pay">Pay the operator to play</p>
    <p class="keys">Stick or arrows to move. A or Space to jump.</p></div>`;
}

function hudHtml({ hud, layout, run }) {
  const dots = layout.segments.map((_, i) => `<b class="${i < run.segmentIndex ? 'done' : i === run.segmentIndex ? 'now' : ''}"></b>`).join('');
  return `<div class="hud"><div class="lives" aria-label="${hud.lives} lives left">${hearts(hud.lives)}</div>
    <div class="route"><span>${LEVELS[layout.levelIndex].name}</span><div>${dots}</div></div><div class="stake">₱${hud.stake}</div></div>${run.status === 'dead' ? `<div class="died" role="alert">${deathText(hud.lives)}</div>` : ''}`;
}

function resultHtml({ session }) {
  const { title, detail } = resultText(session.result), won = session.result.prize > 0;
  return `<div class="result ${won ? 'won' : 'lost'}"><div>${hearts(session.result.livesLeft)}</div><h2>${title}</h2><p>${detail}</p>
    <p class="keys">${won ? 'Claim your prize from the operator' : 'Pay the operator to try again'}</p></div>`;
}

export function createUi(root) {
  let shown = '';
  return {
    update(view) {
      let html = view.run ? hudHtml(view) : view.session.phase === 'result' ? resultHtml(view) : idleHtml();
      if (view.message) html += `<div class="message" role="alert">${view.message}</div>`;
      if (view.warning) html += `<div class="warning" role="alert">${view.warning}</div>`;
      if (html !== shown) root.innerHTML = shown = html;
    },
  };
}
