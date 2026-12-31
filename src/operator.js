import { openDashboard } from './dashboard.js';

export const isValidPin = text => /^\d{4,8}$/.test(text);

export function checkPin(session, entered) {
  if (!session.settings.pin) return 'set';
  return session.settings.pin === entered ? 'ok' : 'wrong';
}

// Shows the PIN form, then the dashboard. The game behind it must already be paused.
// `rescue` is { needed(), run() } for damaged records that must be downloaded first.
export function openOperator(root, getSession, dispatch, onClose, rescue) {
  let dashboard = null;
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
    if (e.code === 'Escape') { if (dashboard) dashboard.escape(); else close(); }
  };

  const first = !getSession().settings.pin;
  root.innerHTML = `<form class="panel" id="pin-form"><h2>${first ? 'Choose an operator PIN' : 'Operator PIN'}</h2>
    <label for="pin">${first ? '4 to 8 digits. You need it to open the dashboard.' : 'Enter your PIN to open the dashboard.'}</label>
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
    dashboard = openDashboard(root, { getSession, dispatch, close, rescue });
  };
}
