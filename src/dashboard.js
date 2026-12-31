import { SCREENS } from './config.js';
import { LEVELS } from './levels/index.js';
import { summary, toCsv } from './session.js';
import { cleanName, MAX_NAME } from './name.js';
import { leaderboard, hiddenNames, dayRange, dayKey, formatTime } from './leaderboard.js';
import { runsBetween, dayStats, formatHour } from './stats.js';
import { escapeHtml as esc } from './view.js';
import { drawPoster } from './poster.js';

const POSTER_SIZE = 10;
const pesos = n => `${n < 0 ? '-' : ''}₱${Math.abs(n).toLocaleString('en')}`;
const percent = n => `${Math.round(n * 100)}%`;
const reached = e => `Screen ${e.screen + 1} of ${SCREENS}`;

export function dateLabel(day) {
  return new Date(dayRange(day)[0]).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export const posterRows = board => board.slice(0, POSTER_SIZE).map(e =>
  ({ rank: e.rank, name: e.name, lives: e.livesLeft, result: e.livesLeft ? formatTime(e.ticks) : reached(e) }));

const tile = (label, value, all) => `<div class="tile"><h3>${label}</h3><b>${value}</b> <span>All time ${all}</span></div>`;

// Bars are drawn against the largest value. Every bar carries its own number.
function bars(rows, total, unit) {
  const top = Math.max(1, ...rows.map(r => r.count));
  return `<div class="bars">${rows.map(r => `<div tabindex="0" data-tip="${r.count} of ${total} ${unit} (${percent(total ? r.count / total : 0)})">
    <span>${esc(r.label)}</span><i><u style="width:${(r.count / top) * 100}%"></u><b>${r.count}</b></i></div>`).join('')}</div>`;
}
function columns(hours, total) {
  const top = Math.max(...hours.map(h => h.count));
  return `<div class="columns">${hours.map(h => `<div tabindex="0" data-tip="${formatHour(h.hour)}: ${h.count} of ${total} games">
    <i><b>${h.count || ''}</b><u style="height:${(h.count / top) * 100}%"></u></i><span>${formatHour(h.hour)}</span></div>`).join('')}</div>`;
}

function chartsHtml(s) {
  const lives = { 3: '3 lives left', 2: '2 lives left', 1: '1 life left', 0: 'Did not finish' };
  const totalDeaths = s.killers.reduce((sum, k) => sum + k.deaths, 0);
  const killers = s.killers.map(k => ({ label: `${LEVELS[k.level]?.name ?? 'Unknown level'}, screen ${k.screen + 1}`, count: k.deaths }));
  return `<section class="charts">
    <figure><figcaption>How games ended</figcaption>${bars(s.outcomes.map(o => ({ label: lives[o.lives], count: o.count })), s.games, 'games')}</figure>
    <figure><figcaption>Games by hour</figcaption>${columns(s.hours, s.games)}</figure>
    <figure><figcaption>Where players lose lives most</figcaption>${killers.length ? bars(killers, totalDeaths, 'lives lost on these screens') : '<p>No lives lost yet.</p>'}</figure>
  </section>`;
}

function boardHtml(board, hidden, editing, error) {
  const rows = board.map((e, i) => {
    const name = editing === e.name
      ? `<form id="rename-form"><input id="rename" value="${esc(e.name)}" maxlength="${MAX_NAME}" aria-label="New name for ${esc(e.name)}" autocomplete="off">
          <button>Save</button><button type="button" id="rename-cancel">Cancel</button><small role="alert">${error ?? ''}</small></form>`
      : esc(e.name);
    const actions = editing === e.name ? '' : `<button data-rename="${i}">Rename</button> <button data-hide="${i}">Hide</button>`;
    return `<tr><td>${e.rank}</td><th scope="row">${name}</th><td>${e.livesLeft ? `${e.livesLeft} ${e.livesLeft === 1 ? 'life' : 'lives'} left` : reached(e)}</td><td>${formatTime(e.ticks)}</td><td class="act">${actions}</td></tr>`;
  }).join('');
  const table = board.length
    ? `<table><thead><tr><th scope="col">Rank</th><th scope="col">Name</th><th scope="col">Result</th><th scope="col">Time</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
    : '<p>No ranked players on this day.</p>';
  const back = hidden.length ? `<p class="hidden-names">Hidden: ${hidden.map((n, i) => `${esc(n)} <button data-show="${i}">Show</button>`).join(' ')}</p>` : '';
  const picture = board.length
    ? `<div class="picture"><canvas id="poster" role="img" aria-label="Leaderboard picture"></canvas><button id="save-poster" class="main">Save picture to post</button></div>` : '';
  return `<section class="board"><div><h3>Leaderboard</h3>${table}${back}</div>${picture}</section>`;
}

function runsHtml(runs) {
  const rows = [...runs].reverse().map(e => {
    const time = new Date(e.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const result = e.voided ? 'Voided' : e.livesLeft ? `${e.livesLeft} ${e.livesLeft === 1 ? 'life' : 'lives'} left` : Number.isInteger(e.screen) ? reached(e) : 'Did not finish';
    const refreshes = e.resumes ? `<strong>${e.resumes}</strong>` : '0';
    return `<tr><td>${time}</td><th scope="row">${esc(e.name || 'No name')}</th><td>${pesos(e.stake)}</td><td>${result}</td><td>${Number.isFinite(e.ticks) ? formatTime(e.ticks) : ''}</td><td>${pesos(e.prize)}</td><td>${refreshes}</td></tr>`;
  }).join('');
  return `<section class="runs"><h3>Every game</h3><table><thead><tr>${['Finished', 'Name', 'Paid', 'Result', 'Time', 'Prize', 'Refreshes'].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p>Refreshing the page restarts the screen without costing a life. A high number may mean someone was dodging deaths.</p></section>`;
}

// The whole page as HTML. Pure, so it can be tested without a browser.
export function dashboardHtml({ session, day, now, editing, error, rescue }) {
  const [since, until] = dayRange(day), runs = runsBetween(session.ledger, since, until);
  const s = dayStats(runs), all = summary(session.ledger), { active, settings } = session, today = dayKey(now);
  const option = (value, label) => `<label><input type="radio" name="difficulty" value="${value}"${settings.difficulty === value ? ' checked' : ''}> ${label}</label>`;
  return `<div class="dash">
    <header><h2>Dashboard</h2>
      <div class="day"><button id="day-back" aria-label="Previous day">◀</button><input type="date" id="day" value="${day}" max="${today}" aria-label="Day"><button id="day-next" aria-label="Next day"${day >= today ? ' disabled' : ''}>▶</button></div>
      <button id="close" class="main">Back to game</button></header>
    ${rescue ? `<p class="alert">Your old records are damaged and only exist here. Download them before starting a new game. <button id="rescue">Download old records</button></p>` : ''}
    ${session.phase === 'playing' ? `<p class="now"><span>Playing now</span> <b>${esc(active.name || 'No name')}</b> paid ${pesos(active.stake)}, on screen ${(active.screen ?? 0) + 1}, lives left: ${active.lives}, refreshes: ${active.resumes ?? 0} <button id="void">Void this game</button></p>` : ''}
    ${s.net < 0 ? `<p class="alert">⚠ Prizes cost ${pesos(-s.net)} more than you collected. Consider Hard difficulty for the next games.</p>` : ''}
    <section class="tiles">${tile('Money in', pesos(s.moneyIn), pesos(all.moneyIn))}${tile('Money paid out', pesos(s.moneyOut), pesos(all.moneyOut))}${tile('Profit', pesos(s.net), pesos(all.net))}${tile('Games played', s.games, all.games)}${tile('Win rate', percent(s.winRate), percent(all.winRate))}</section>
    ${s.games ? chartsHtml(s) : `<p class="none">No games on ${dateLabel(day)}.</p>`}
    ${runs.length ? boardHtml(leaderboard(session.ledger, since, until), hiddenNames(session.ledger, since, until), editing, error) + runsHtml(runs) : ''}
    <section class="settings"><fieldset><legend>Difficulty for the next game</legend>${option('normal', 'Normal')}${option('hard', 'Hard')}</fieldset>
      <button id="csv">Export CSV (all days)</button></section></div>`;
}

export function download(name, content, type = 'text/plain') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function openDashboard(root, { getSession, dispatch, close, rescue }) {
  let day = dayKey(Date.now()), editing = null, error = null;
  const find = id => root.querySelector(`#${id}`);
  const range = () => { const [since, until] = dayRange(day); return { since, until }; };
  const goTo = next => { if (next && next <= dayKey(Date.now())) day = next; editing = error = null; };

  function render(focus) {
    const session = getSession(), { since, until } = range();
    const board = leaderboard(session.ledger, since, until), hidden = hiddenNames(session.ledger, since, until);
    root.innerHTML = dashboardHtml({ session, day, now: Date.now(), editing, error, rescue: rescue.needed() });
    const act = (id, run, focusAfter = id) => { const el = find(id); if (el) el.onclick = () => { run(); if (!root.hidden) render(focusAfter); }; };
    act('close', close);
    act('day-back', () => goTo(dayKey(since - 1)));
    act('day-next', () => goTo(dayKey(until)));
    act('rescue', rescue.run, 'close');
    act('rename-cancel', () => { editing = error = null; });
    find('day').onchange = e => { goTo(e.target.value); render('day'); };
    find('csv').onclick = () => download('late-na-ko-records.csv', `\ufeff${toCsv(getSession().ledger)}`, 'text/csv');
    root.querySelectorAll('[name=difficulty]').forEach(r => { r.onchange = () => dispatch({ type: 'setDifficulty', value: r.value }); });

    const each = (key, run) => root.querySelectorAll(`[data-${key}]`).forEach(b => { b.onclick = () => run(Number(b.dataset[key])); });
    each('rename', i => { editing = board[i].name; error = null; render('rename'); });
    each('hide', i => { dispatch({ type: 'hide', name: board[i].name, hidden: true, ...range() }); editing = null; render('close'); });
    each('show', i => { dispatch({ type: 'hide', name: hidden[i], hidden: false, ...range() }); render('close'); });
    if (find('rename-form')) find('rename-form').onsubmit = e => {
      e.preventDefault();
      const to = find('rename').value;
      if (!cleanName(to)) { error = 'Use letters or numbers.'; render('rename'); return; }
      dispatch({ type: 'rename', from: editing, to, ...range() });
      editing = error = null;
      render('close');
    };

    const voidButton = find('void');
    if (voidButton) voidButton.onclick = () => {
      if (voidButton.dataset.sure) { dispatch({ type: 'void' }); render('close'); return; }
      voidButton.dataset.sure = 'yes';
      voidButton.textContent = `Confirm: end the game and refund ${pesos(session.active.stake)}`;
    };
    const poster = find('poster');
    if (poster) {
      drawPoster(poster, { date: dateLabel(day), rows: posterRows(board) });
      find('save-poster').onclick = () => poster.toBlob(blob => download(`late-na-ko-leaderboard-${day}.png`, blob));
    }
    find(focus)?.focus({ preventScroll: focus !== 'rename' });
    if (focus === 'rename') find('rename')?.select();
  }

  render('close');
  // Escape leaves a rename first, then the page.
  return { escape() { if (editing === null) close(); else { editing = error = null; render('close'); } } };
}
