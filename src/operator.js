import { summary, toCsv } from './session.js';

export const isValidPin = text => /^\d{4,8}$/.test(text);

export function checkPin(session, entered) {
  if (!session.settings.pin) return 'set';
  return session.settings.pin === entered ? 'ok' : 'wrong';
}

export function startOfToday(nowMs) {
  const d = new Date(nowMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

const pesos = n => `${n < 0 ? '-' : ''}₱${Math.abs(n)}`;

export function reportRows(ledger, nowMs) {
  const today = summary(ledger, startOfToday(nowMs)), all = summary(ledger);
  const row = (label, f) => [label, f(today), f(all)];
  return [
    row('Games played', s => `${s.games}`),
    row('Money in', s => pesos(s.moneyIn)),
    row('Money paid out', s => pesos(s.moneyOut)),
    row('Net', s => pesos(s.net)),
    row('Win rate', s => `${Math.round(s.winRate * 100)}%`),
  ];
}

// The last five runs, newest first: time, paid, lives left, prize, page refreshes.
export function recentRows(ledger) {
  return ledger.slice(-5).reverse().map(e => [
    new Date(e.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    pesos(e.stake), e.voided ? 'Voided' : `${e.livesLeft}`, pesos(e.prize), `${e.resumes ?? 0}`,
  ]);
}

export function download(name, text) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Shows the PIN form, then the report. The game behind it must already be paused.
// `rescue`, if given, is { needed(), run() } for damaged records that must be downloaded first.
export function openOperator(root, getSession, dispatch, onClose, rescue) {
  const close = () => {
    root.hidden = true;
    root.innerHTML = '';
    root.onkeydown = null;
    onClose();
  };
  const find = id => root.querySelector(`#${id}`);
  root.hidden = false;
  root.onkeydown = e => {
    e.stopPropagation(); // Typing here must not move the player.
    if (e.code === 'Escape') close();
  };

  function askPin() {
    const first = !getSession().settings.pin;
    root.innerHTML = `<form class="panel" id="pin-form"><h2>${first ? 'Choose an operator PIN' : 'Operator PIN'}</h2>
      <label for="pin">${first ? '4 to 8 digits. You need it to open this page.' : 'Enter your PIN to see the records.'}</label>
      <input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off">
      <p id="pin-error" role="alert"></p>
      <div class="actions"><button>${first ? 'Save PIN' : 'Open'}</button><button type="button" id="close">Back to game</button></div></form>`;
    find('close').onclick = close;
    find('pin').focus();
    find('pin-form').onsubmit = e => {
      e.preventDefault();
      const entered = find('pin').value, check = checkPin(getSession(), entered);
      if (check === 'set' && !isValidPin(entered)) { find('pin-error').textContent = 'Use 4 to 8 digits.'; return; }
      if (check === 'wrong') { find('pin-error').textContent = 'Wrong PIN. Try again.'; find('pin').select(); return; }
      if (check === 'set') dispatch({ type: 'setPin', value: entered });
      report();
    };
  }

  function report() {
    const { ledger, settings, phase, active } = getSession();
    const rows = reportRows(ledger, Date.now()).map(([label, today, all]) => `<tr><th scope="row">${label}</th><td>${today}</td><td>${all}</td></tr>`).join('');
    const recent = recentRows(ledger).map(([time, ...cells]) => `<tr><th scope="row">${time}</th>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('');
    const refreshed = active?.resumes ? `<p class="refreshed">This run's page has been refreshed ${active.resumes}x. Refreshing restarts the screen without costing a life.</p>` : '';
    const option = (value, text) => `<label><input type="radio" name="difficulty" value="${value}"${settings.difficulty === value ? ' checked' : ''}> ${text}</label>`;
    const damaged = rescue?.needed() ? `<p class="refreshed">Your old records are damaged and only exist here. Download them before starting a new game.</p>
      <div class="actions"><button id="rescue" class="danger">Download old records</button></div>` : '';
    root.innerHTML = `<div class="panel"><h2>Operator</h2>${damaged}
      <table><thead><tr><th></th><th scope="col">Today</th><th scope="col">All time</th></tr></thead><tbody>${rows}</tbody></table>
      ${recent && `<table class="recent"><caption>Last runs</caption><thead><tr><th scope="col">Time</th><th scope="col">Paid</th><th scope="col">Lives left</th><th scope="col">Prize</th><th scope="col">Refreshes</th></tr></thead><tbody>${recent}</tbody></table>`}
      ${refreshed}
      <fieldset><legend>Difficulty (applies to the next run)</legend>${option('normal', 'Normal')}${option('hard', 'Hard')}</fieldset>
      <div class="actions">${phase === 'playing' ? `<button id="void" class="danger">Void current run</button>` : ''}
        <button id="csv">Export CSV</button><button id="close">Back to game</button></div></div>`;
    root.querySelectorAll('[name=difficulty]').forEach(r => { r.onchange = () => dispatch({ type: 'setDifficulty', value: r.value }); });
    find('csv').onclick = () => download('late-na-ko-records.csv', toCsv(getSession().ledger));
    find('close').onclick = close;
    find('close').focus();
    if (damaged) find('rescue').onclick = () => { rescue.run(); report(); };
    const voidButton = find('void');
    if (voidButton) voidButton.onclick = () => {
      if (!voidButton.dataset.sure) {
        voidButton.dataset.sure = 'yes';
        voidButton.textContent = `Confirm: end run and refund ₱${active.stake}`;
        return;
      }
      dispatch({ type: 'void' });
      report();
    };
  }

  askPin();
}
