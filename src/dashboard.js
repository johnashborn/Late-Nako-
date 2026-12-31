import { toCsv } from './session.js';
import { cleanName } from './name.js';
import { leaderboard, hiddenNames, dayRange, dayKey } from './leaderboard.js';
import { dashboardHtml, posterRows, dateLabel, paginate } from './dashboard-view.js';
import { drawPoster, drawScene } from './poster.js';

export function download(name, content, type = 'text/plain') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function openDashboard(root, { getSession, dispatch, close, rescue }) {
  let day = dayKey(Date.now()), view = 'overview', page = 0, editing = null, error = null;
  const find = id => root.querySelector(`#${id}`);
  const range = () => { const [since, until] = dayRange(day); return { since, until }; };
  const stopEditing = () => { editing = error = null; };
  const goTo = next => { if (next && next <= dayKey(Date.now())) { day = next; page = 0; } stopEditing(); };

  function render(focus = `view-${view}`) {
    const session = getSession(), { since, until } = range();
    const board = leaderboard(session.ledger, since, until), hidden = hiddenNames(session.ledger, since, until);
    if (view === 'leaderboard') page = paginate(board, page).page;
    root.innerHTML = dashboardHtml({ session, day, now: Date.now(), view, page, editing, error, rescue: rescue.needed() });
    drawScene(find('scene'));

    const act = (id, run, focusAfter = id) => { const el = find(id); if (el) el.onclick = () => { run(); if (!root.hidden) render(focusAfter); }; };
    const each = (key, run) => root.querySelectorAll(`[data-${key}]`).forEach(b => { b.onclick = () => run(b.dataset[key]); });
    each('view', to => { view = to; page = 0; stopEditing(); render(); root.scrollTop = 0; });
    act('close', close);
    act('day-back', () => goTo(dayKey(since - 1)));
    act('day-next', () => goTo(dayKey(until)));
    act('page-back', () => { page--; stopEditing(); });
    act('page-next', () => { page++; stopEditing(); });
    act('rescue', rescue.run, `view-${view}`);
    act('rename-cancel', stopEditing, `view-${view}`);
    if (find('day')) find('day').onchange = e => { goTo(e.target.value); render('day'); };
    if (find('music')) find('music').onchange = e => dispatch({ type: 'setMusic', value: e.target.checked });
    if (find('csv')) find('csv').onclick = () => download('late-na-ko-records.csv', `\ufeff${toCsv(getSession().ledger)}`, 'text/csv');
    root.querySelectorAll('[name=difficulty]').forEach(r => { r.onchange = () => dispatch({ type: 'setDifficulty', value: r.value }); });

    each('rename', i => { editing = board[i].name; error = null; render('rename'); });
    each('hide', i => { dispatch({ type: 'hide', name: board[i].name, hidden: true, ...range() }); stopEditing(); render(); });
    each('show', i => { dispatch({ type: 'hide', name: hidden[i], hidden: false, ...range() }); stopEditing(); render(); });
    if (find('rename-form')) find('rename-form').onsubmit = e => {
      e.preventDefault();
      const to = find('rename').value;
      if (!cleanName(to)) { error = 'Use letters or numbers.'; render('rename'); return; }
      dispatch({ type: 'rename', from: editing, to, ...range() });
      stopEditing();
      render();
    };

    const voidButton = find('void');
    if (voidButton) voidButton.onclick = () => {
      if (voidButton.dataset.sure) { dispatch({ type: 'void' }); render(); return; }
      voidButton.dataset.sure = 'yes';
      voidButton.textContent = `Confirm: end the game and refund ₱${session.active.stake}`;
    };
    const poster = find('poster');
    if (poster) {
      drawPoster(poster, { date: dateLabel(day), rows: posterRows(board) });
      find('save-poster').onclick = () => poster.toBlob(blob => download(`late-na-ko-leaderboard-${day}.png`, blob));
    }
    // A button that has just been switched off, like Next on the last page, cannot keep the focus.
    const target = [find(focus), find('page-back'), find(`view-${view}`)].find(el => el && !el.disabled);
    target.focus({ preventScroll: focus !== 'rename' });
    if (focus === 'rename') target.select();
  }

  render();
  // Escape leaves a rename first, then the page.
  return { escape() { if (editing === null) close(); else { stopEditing(); render(); } } };
}
