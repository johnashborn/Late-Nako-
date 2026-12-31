import { SCREENS } from './config.js';
import { LEVELS } from './levels/index.js';
import { GAME_TITLE } from './theme.js';
import { summary } from './session.js';
import { MAX_NAME } from './name.js';
import { leaderboard, hiddenNames, dayRange, dayKey, formatTime } from './leaderboard.js';
import { runsBetween, dayStats, formatHour } from './stats.js';
import { escapeHtml as esc, heartsHtml } from './view.js';

export const PAGE_SIZE = 10; // Also the number of names on the picture.
export const VIEWS = { overview: 'Overview', leaderboard: 'Leaderboard', games: 'Every game', settings: 'Settings' };

const pesos = n => `${n < 0 ? '-' : ''}₱${Math.abs(n).toLocaleString('en')}`;
const percent = n => `${Math.round(n * 100)}%`;
const reached = e => `Screen ${e.screen + 1} of ${SCREENS}`;
const livesLeft = n => `${n} ${n === 1 ? 'life' : 'lives'} left`;
const placeName = level => LEVELS[level]?.name ?? '';

const longDate = (day, extra) =>
  new Date(dayRange(day)[0]).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', ...extra });
export const dateLabel = day => longDate(day);

export const posterRows = board => board.slice(0, PAGE_SIZE).map(e =>
  ({ rank: e.rank, name: e.name, lives: e.livesLeft, result: e.livesLeft ? formatTime(e.ticks) : reached(e) }));

// One page of a list. A page past the end, such as after hiding a name, becomes the last one.
export function paginate(items, page) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE)), at = Math.min(page, pages - 1), start = at * PAGE_SIZE;
  const rows = items.slice(start, start + PAGE_SIZE);
  return { rows, page: at, pages, from: rows.length ? start + 1 : 0, to: start + rows.length, total: items.length };
}

function pagerHtml({ page, pages, from, to, total }, one, many) {
  if (pages === 1) return `<div class="pager"><p>${total} ${total === 1 ? one : many}</p></div>`;
  return `<div class="pager"><p role="status">${from} to ${to} of ${total} ${many}</p>
    <button id="page-back"${page === 0 ? ' disabled' : ''}>Previous</button><span>Page ${page + 1} of ${pages}</span><button id="page-next"${page === pages - 1 ? ' disabled' : ''}>Next</button></div>`;
}

const table = (paged, headings, rows) => `<div class="list${paged.pages > 1 ? ' paged' : ''}"><table>
  <thead><tr>${headings.map(h => (h ? `<th scope="col">${h}</th>` : '<td></td>')).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;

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

// The question a booth owner has all day: are the prizes eating the money?
function moneyHtml(s, all, none) {
  const top = Math.max(1, s.moneyIn, s.moneyOut);
  const bar = (kind, label, value) => `<div><span>${label}</span><i><u class="money-${kind}" style="width:${(value / top) * 100}%"></u><b>${pesos(value)}</b></i></div>`;
  const row = (label, show) => `<tr><th scope="row">${label}</th><td>${show(s)}</td><td>${show(all)}</td></tr>`;
  const day = `<p class="kept${s.net < 0 ? ' short' : ''}">${pesos(Math.abs(s.net))} ${s.net < 0 ? 'short' : 'kept'}</p>
      <div class="bars">${bar('in', 'Collected', s.moneyIn)}${bar('out', 'Paid in prizes', s.moneyOut)}</div>`;
  return `<section class="money"><div>${s.games ? day : none}</div>
    <table><thead><tr><td></td><th scope="col">This day</th><th scope="col">All days</th></tr></thead><tbody>
      ${row('Money in', x => pesos(x.moneyIn))}${row('Money paid out', x => pesos(x.moneyOut))}${row('Profit', x => pesos(x.net))}${row('Games played', x => x.games)}${row('Win rate', x => percent(x.winRate))}</tbody></table></section>`;
}

function chartsHtml(s) {
  const endings = s.outcomes.map(o => ({ label: o.lives ? livesLeft(o.lives) : 'Did not finish', count: o.count }));
  const totalDeaths = s.killers.reduce((sum, k) => sum + k.deaths, 0);
  const killers = s.killers.map(k => ({ label: `${placeName(k.level) || 'Unknown place'}, screen ${k.screen + 1}`, count: k.deaths }));
  return `<section class="charts">
    <figure><figcaption>How games ended</figcaption>${bars(endings, s.games, 'games')}</figure>
    <figure><figcaption>Games by hour</figcaption>${columns(s.hours, s.games)}</figure>
    <figure><figcaption>Where players lose lives most</figcaption>${killers.length ? bars(killers, totalDeaths, 'lives lost on these screens') : '<p>No lives lost yet.</p>'}</figure>
  </section>`;
}

function overviewHtml({ session, runs, none }) {
  const { active } = session, s = dayStats(runs);
  return `${session.phase === 'playing' ? `<p class="now"><span>Playing now</span> <b>${esc(active.name || 'No name')}</b> <span>${[placeName(active.level), `screen ${(active.screen ?? 0) + 1}`, `paid ${pesos(active.stake)}`, livesLeft(active.lives), `refreshes: ${active.resumes ?? 0}`].filter(Boolean).join(', ')}</span> <button id="void">Void this game</button></p>` : ''}
    ${s.net < 0 ? `<p class="alert">⚠ Prizes cost ${pesos(-s.net)} more than you collected. Consider a harder difficulty for the next games.</p>` : ''}
    ${moneyHtml(s, summary(session.ledger), none)}${s.games ? chartsHtml(s) : ''}`;
}

function leaderboardHtml({ board, hidden, page, editing, error, none }) {
  if (!board.length && !hidden.length) return none;
  const paged = paginate(board, page);
  const rows = paged.rows.map(e => {
    const edit = editing === e.name, i = e.rank - 1;
    const name = edit
      ? `<form id="rename-form"><input id="rename" value="${esc(e.name)}" maxlength="${MAX_NAME}" aria-label="New name for ${esc(e.name)}" autocomplete="off">
          <button class="main">Save</button><button type="button" id="rename-cancel">Cancel</button><small role="alert">${error ?? ''}</small></form>`
      : esc(e.name);
    const result = e.livesLeft ? `${heartsHtml(e.livesLeft)}<span class="sr">${livesLeft(e.livesLeft)}</span>` : reached(e);
    return `<tr><td><b class="rank${e.rank <= 3 ? ' top' : ''}">${e.rank}</b></td><th scope="row"${edit ? ' colspan="2"' : ''}>${name}</th>${edit ? '' : `<td>${esc(placeName(e.level))}</td>`}<td>${result}</td><td>${formatTime(e.ticks)}</td>
      <td class="act">${edit ? '' : `<button data-rename="${i}">Rename</button> <button data-hide="${i}">Hide</button>`}</td></tr>`;
  });
  const back = hidden.length ? `<p class="hidden-names">Hidden: ${hidden.map((n, i) => `${esc(n)} <button data-show="${i}">Show</button>`).join(' ')}</p>` : '';
  const picture = board.length
    ? `<div class="picture"><canvas id="poster" role="img" aria-label="Picture of the top ${Math.min(PAGE_SIZE, board.length)}"></canvas><button id="save-poster" class="main">Save picture to post</button>
        <p>Shows the top ${PAGE_SIZE}, without any money.</p></div>` : '';
  return `<section class="board"><div>${table(paged, ['Rank', 'Name', 'Place', 'Result', 'Time', ''], rows)}${pagerHtml(paged, 'player', 'players')}${back}</div>${picture}</section>`;
}

function gamesHtml({ runs, page, none }) {
  if (!runs.length) return none;
  const paged = paginate([...runs].reverse(), page);
  const rows = paged.rows.map(e => {
    const time = new Date(e.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const result = e.voided ? 'Voided' : e.livesLeft ? livesLeft(e.livesLeft) : Number.isInteger(e.screen) ? reached(e) : 'Did not finish';
    return `<tr><td>${time}</td><th scope="row">${esc(e.name || 'No name')}</th><td>${esc(placeName(e.level))}${e.difficulty === 'extreme' ? ', Extreme' : ''}</td><td>${pesos(e.stake)}</td><td>${result}</td><td>${Number.isFinite(e.ticks) ? formatTime(e.ticks) : ''}</td><td>${e.prize ? `<b>${pesos(e.prize)}</b>` : pesos(0)}</td><td>${e.resumes ? `<b class="many">${e.resumes}</b>` : 0}</td></tr>`;
  });
  return `<section>${table(paged, ['Finished', 'Name', 'Place', 'Paid', 'Result', 'Time', 'Prize', 'Refreshes'], rows)}${pagerHtml(paged, 'game', 'games')}
    <p class="note">Refreshing the page restarts the screen without costing a life. A high number may mean someone was dodging deaths.</p></section>`;
}

function settingsHtml({ session }) {
  const option = (value, label, about) => `<label><input type="radio" name="difficulty" value="${value}"${session.settings.difficulty === value ? ' checked' : ''}><span><b>${label}</b> ${about}</span></label>`;
  return `<section class="settings"><fieldset><legend>Difficulty for the next game</legend>
      ${option('normal', 'Normal', 'Easy and medium traps.')}${option('hard', 'Hard', 'Medium and hard traps. Fewer prizes.')}${option('extreme', 'Extreme', 'Its own screens, with diving birds, boulders, gravity fields, swinging bells and vanishing rulers. Very few prizes.')}</fieldset>
    <div><h3>Sound</h3><label><input type="checkbox" id="music"${session.settings.music === false ? '' : ' checked'}><span><b>Music</b> Changes at once. Sound effects always stay on.</span></label>
    <h3>Records</h3><p>Every game from every day, for Excel or Google Sheets. Export before clearing browsing data.</p><button id="csv" class="main">Export CSV</button></div></section>`;
}

const PAGES = { overview: overviewHtml, leaderboard: leaderboardHtml, games: gamesHtml, settings: settingsHtml };

// The whole dashboard as HTML. Pure, so it can be tested without a browser.
export function dashboardHtml({ session, day, now, view, page, editing, error, rescue }) {
  const [since, until] = dayRange(day), today = dayKey(now);
  const content = PAGES[view]({
    session, page, editing, error, runs: runsBetween(session.ledger, since, until),
    board: leaderboard(session.ledger, since, until), hidden: hiddenNames(session.ledger, since, until),
    none: `<p class="none">No finished games on ${dateLabel(day)}.</p>`,
  });
  const menu = Object.entries(VIEWS).map(([key, label]) => `<button id="view-${key}" data-view="${key}"${key === view ? ' aria-current="page"' : ''}>${label}</button>`).join('');
  const picker = view === 'settings' ? '' : `<p>${day === today ? 'Today, ' : ''}${longDate(day, { year: undefined, weekday: 'long' })}</p>
      <div class="day"><button id="day-back" aria-label="Previous day">◀</button><input type="date" id="day" value="${day}" max="${today}" aria-label="Day"><button id="day-next" aria-label="Next day"${day >= today ? ' disabled' : ''}>▶</button></div>`;
  return `<div class="dash"><nav class="side" aria-label="Dashboard"><h1>${GAME_TITLE}</h1><div class="menu">${menu}</div><canvas id="scene" aria-hidden="true"></canvas><button id="close">Back to game</button></nav>
    <div class="content"><header><h2>${VIEWS[view]}</h2>${picker}</header>
    ${rescue ? `<p class="alert">Your old records are damaged and only exist here. Download them before starting a new game. <button id="rescue">Download old records</button></p>` : ''}
    ${content}</div></div>`;
}
