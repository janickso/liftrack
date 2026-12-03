// Router, global 30 s timer, tick loop, start-up.
import { icon } from './icons.js';
import { state, save, activeSession } from './store.js';
import { unlockAudio, ding, keepAwake, persistStorage } from './device.js';
import { mmss } from './calc.js';
import { toast } from './ui.js';
import { renderHome } from './views/home.js';
import { renderTraining } from './views/training.js';
import { renderSummary, renderPreview } from './views/summary.js';
import { renderBuilder } from './views/builder.js';
import { renderRecords, renderSettings } from './views/other.js';

const VIEWS = {
  home: renderHome,
  training: renderTraining,
  summary: renderSummary,
  preview: renderPreview,
  builder: renderBuilder,
  records: renderRecords,
  settings: renderSettings,
};

export const route = { name: 'home', params: {} };
let viewTick = null;

/** Go to a view and render it. */
export function go(name, params = {}) {
  document.querySelector('.toast')?.remove();
  if (updateReady && name !== 'training') { location.reload(); return; }
  route.name = name;
  route.params = params;
  render();
  window.scrollTo(0, 0);
}

/** Re-render the current view (keeps scroll position). */
export function render() {
  const root = document.getElementById('app');
  const y = window.scrollY;
  viewTick = null;
  VIEWS[route.name](root, route.params, (fn) => { viewTick = fn; });
  window.scrollTo(0, y);
  keepAwake(route.name === 'training');
  tick();
}

// ---------- 30 s timer (session timer and the free timer on Home) ----------

/** Seconds elapsed on a timer object {start, pausedAt, pausedMs}. */
export function timerElapsed(t, now = Date.now()) {
  if (!t) return 0;
  return ((t.pausedAt ?? now) - t.start - (t.pausedMs || 0)) / 1000;
}

/** Pause or resume a timer object in place. */
export function toggleTimer(t, now = Date.now()) {
  if (t.pausedAt) { t.pausedMs = (t.pausedMs || 0) + (now - t.pausedAt); t.pausedAt = null; }
  else t.pausedAt = now;
}

/** HTML of the global timer bar (training screen). */
export function timerBarHTML() {
  return `<div class="timerbar" data-timerbar>
    <div class="tb-main"><div class="tb-total" data-total>0:00</div><div class="tb-30" data-30>30</div></div>
    <button class="icon" data-mute aria-label="mute">${icon(state.settings.muted ? 'bellOff' : 'bell')}</button>
    <button class="icon" data-tpause aria-label="pause timer">${icon('pause')}</button></div>`;
}

let lastCycle = null;

/** Update all live timer displays and play the 30 s ding. Runs 4× per second. */
function tick() {
  const now = Date.now();
  const sess = route.name === 'training' ? activeSession(now) : null;
  const t = sess ? sess.timer : route.name === 'home' ? state.freeTimer : null;
  if (t) {
    const el = timerElapsed(t, now);
    const cycle = Math.floor(el / 30);
    if (lastCycle !== null && cycle > lastCycle && !t.pausedAt && !state.settings.muted) ding('tick');
    lastCycle = cycle;
    document.querySelectorAll('[data-total]').forEach((e) => { e.textContent = mmss(el); });
    document.querySelectorAll('[data-30]').forEach((e) => {
      e.textContent = String(30 - Math.floor(el % 30));
      e.closest('[data-timerbar]')?.classList.toggle('red', cycle % 2 === 1);
      e.closest('[data-timerbar]')?.classList.toggle('paused', !!t.pausedAt);
    });
  } else lastCycle = null;
  viewTick?.(now);
}

// ---------- start-up ----------

document.addEventListener('click', (e) => {
  unlockAudio();
  const b = e.target.closest('[data-mute]');
  if (b) { state.settings.muted = !state.settings.muted; save(); b.innerHTML = icon(state.settings.muted ? 'bellOff' : 'bell'); }
  const p = e.target.closest('[data-tpause]');
  if (p) {
    const sess = activeSession();
    const t = route.name === 'training' && sess ? sess.timer : state.freeTimer;
    if (t) { toggleTimer(t); save(); tick(); }
  }
}, true);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { keepAwake(route.name === 'training'); tick(); }
});

setInterval(tick, 250);
persistStorage();
// ---------- updates ----------
// A pushed update is fetched in the background; the app then reloads once to show it,
// but never during training (it waits until you leave the training screen).
let updateReady = false;
if ('serviceWorker' in navigator && window.isSecureContext) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update(); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return; // first install, nothing to update
    if (route.name === 'training' || document.querySelector('.modal-back')) {
      updateReady = true;
      toast('Update loaded – applies when you leave training');
    } else location.reload();
  });
}
go('home');
