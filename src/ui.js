import { STAKES, SCREENS } from './config.js';
import { LEVELS } from './levels/index.js';
import { GAME_TITLE } from './theme.js';
import { payoutRows, resultText, deathText, escapeHtml, heartsHtml as hearts } from './view.js';
import { formatTime } from './leaderboard.js';
import { KEYS, MAX_NAME, cleanName } from './name.js';
import { PLACES } from './place.js';
import { introCaption, ZOOM_FROM } from './intro.js';
import { outroCaption } from './outro.js';

// Everything here is built from numbers and fixed text, except player names, which are escaped.
function idleHtml({ session: { settings: { difficulty } } }) {
  const rows = payoutRows().map(r =>
    `<tr><th scope="row">${hearts(r.lives)}<span class="sr">${r.lives} ${r.lives === 1 ? 'life' : 'lives'} left</span></th>${r.prizes.map(p => `<td>₱${p}</td>`).join('')}</tr>`).join('');
  return `<div class="idle"><h1>${GAME_TITLE}</h1>
    ${difficulty === 'extreme' ? '<p class="extreme">Extreme: birds, boulders and broken gravity</p>' : '<p class="tag">Get to class. Everything is trying to stop you.</p>'}
    <table><thead><tr><th scope="col">Lives left at the door</th>${STAKES.map(s => `<th scope="col">Pay ₱${s}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p class="pay">Pay the operator to play</p>
    <p class="keys">Stick or arrows to move. A or Space to jump.</p></div>`;
}

const KEY_LABELS = { SPACE: 'Space', DELETE: 'Delete', START: 'Start' };
function nameHtml({ naming: { stake, pad } }) {
  const letters = [...pad.text], cursor = Math.min(letters.length, MAX_NAME - 1);
  const slots = Array.from({ length: MAX_NAME }, (_, i) =>
    `<b class="${i === cursor ? 'cursor' : ''}">${escapeHtml(letters[i] ?? '')}</b>`).join('');
  const rows = KEYS.map((row, r) => `<div class="${row.length === 3 ? 'wide' : ''}">${row.map((key, c) =>
    `<span class="${r === pad.row && c === pad.col ? 'on' : ''}">${KEY_LABELS[key] ?? key}</span>`).join('')}</div>`).join('');
  return `<div class="naming"><h2>Who's playing?</h2><p>₱${stake} game. The day's top players may be posted online, so a nickname is fine.</p>
    <div class="slots" role="status" aria-label="Name: ${escapeHtml(pad.text) || 'empty'}">${slots}</div>
    <div class="keypad">${rows}</div>
    <p class="keys">Stick or d-pad to choose, A to press. Or type the name and press Enter.</p></div>`;
}

function placeHtml({ session: { settings: { difficulty } }, naming: { stake, pad, place } }) {
  const options = PLACES.map((name, i) => `<span class="${i === place ? 'on' : ''}">${name}</span>`).join('');
  return `<div class="picking"><span class="sr" role="status">${PLACES[place]}</span><h2>Where to, ${escapeHtml(cleanName(pad.text))}?</h2><p>₱${stake} game${difficulty === 'extreme' ? ' on Extreme' : ''}. Every place has ${SCREENS} screens and the same prizes.</p>
    <div class="places">${options}</div>
    <p class="keys">Stick or d-pad to choose, A to start. Or use the arrow keys and Enter.</p></div>`;
}

function hudHtml({ hud, layout, run, ticks }) {
  const dots = layout.segments.map((_, i) => `<b class="${i < run.segmentIndex ? 'done' : i === run.segmentIndex ? 'now' : ''}"></b>`).join('');
  return `<div class="hud"><div class="lives" aria-label="${hud.lives} lives left">${hearts(hud.lives)}</div>
    <div class="route"><span>${LEVELS[layout.levelIndex].name}${hud.difficulty === 'extreme' ? ', Extreme' : ''}</span><div>${dots}</div></div><div class="player">${hud.name ? `<span>${escapeHtml(hud.name)}</span>` : ''}<time>${formatTime(ticks)}</time><b>₱${hud.stake}</b></div></div>${run.status === 'dead' ? `<div class="died" role="alert">${deathText(hud.lives)}</div>` : ''}`;
}

const sceneHtml = caption => `<div class="intro"><p role="status">${caption}</p><small>Press jump to skip</small></div>`;

function resultHtml({ session }) {
  const { title, detail } = resultText(session.result), won = session.result.prize > 0;
  return `<div class="result ${won ? 'won' : 'lost'}"><div>${hearts(session.result.livesLeft)}</div><h2>${title}</h2><p>${escapeHtml(detail)}</p>
    <p class="keys">${won ? 'Claim your prize from the operator' : 'Pay the operator to try again'}</p></div>`;
}

export function createUi(root) {
  let shown = '';
  return {
    update(view) {
      let html = view.intro?.t < ZOOM_FROM ? sceneHtml(introCaption(view.intro.t, view.layout.levelIndex)) : view.run ? hudHtml(view) : view.outro && !view.outro.done ? sceneHtml(outroCaption(view.outro.t)) : view.session.phase === 'result' ? resultHtml(view) : !view.naming ? idleHtml(view) : view.naming.place === null ? nameHtml(view) : placeHtml(view);
      if (view.message) html += `<div class="message" role="alert">${view.message}</div>`;
      if (view.warning) html += `<div class="warning" role="alert">${view.warning}</div>`;
      if (html !== shown) root.innerHTML = shown = html;
    },
  };
}
