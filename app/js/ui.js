// Small UI helpers: escaping, modals, toasts, charts, dates.
import { num } from './calc.js';

/** Escape text for HTML. */
export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Date like "02.12.2026". */
export function fmtDate(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** Time like "18:05". */
export function fmtTime(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Duration like "1 h 12 min". */
export function fmtDuration(ms) {
  const m = Math.round(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

/** Weight like "1'497 kg". */
export function kg(v) {
  return `${Math.round(v).toLocaleString('de-CH')} kg`;
}

/**
 * Open a modal sheet. html = inner content; onMount(el, close) wires events.
 * Returns close().
 */
export function openModal(html, onMount, { sheet = true } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-back';
  wrap.innerHTML = `<div class="modal ${sheet ? 'sheet' : 'center'}" role="dialog">${html}</div>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  onMount?.(wrap.querySelector('.modal'), close);
  return close;
}

/** Close all open modals. */
export function closeModals() {
  document.querySelectorAll('.modal-back').forEach((m) => m.remove());
}

let toastTimer = null;

/** Short message at the bottom; optional action button (e.g. Undo). */
export function toast(text, actionLabel, onAction) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(text)}</span>` + (actionLabel ? `<button>${esc(actionLabel)}</button>` : '');
  document.body.appendChild(t);
  if (actionLabel) t.querySelector('button').addEventListener('click', () => { t.remove(); onAction(); });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), actionLabel ? 6000 : 2500);
}

/** Confirm dialog in iOS alert style; resolves true/false. */
export function confirmBox(text, okLabel = 'OK', destructive = false) {
  return new Promise((resolve) => {
    openModal(`<p class="alert-text">${esc(text)}</p>
      <div class="alert-btns"><button data-r="0">Cancel</button><button data-r="1" class="${destructive ? 'danger' : 'strong'}">${esc(okLabel)}</button></div>`,
    (el, close) => el.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { close(); resolve(b.dataset.r === '1'); })),
    { sheet: false });
  });
}

/**
 * Line chart as SVG. points: [{y: number, tip: text}] oldest → newest.
 * The y-axis spans only min → max ("squashed"), so small changes stay visible.
 * Touching the chart highlights the nearest workout and shows its tip.
 */
export function lineChart(points, unit = 'kg') {
  if (points.length === 0) return '<div class="chart empty">No history yet</div>';
  const W = 320, H = 110, P = 14;
  const ys = points.map((p) => p.y);
  let min = Math.min(...ys), max = Math.max(...ys);
  if (max - min < 1e-9) { min -= 1; max += 1; }
  const x = (i) => (points.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (points.length - 1));
  const y = (v) => H - P - ((v - min) / (max - min)) * (H - 2 * P);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const dots = points.map((p, i) => `<circle data-i="${i}" cx="${x(i).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="${i === points.length - 1 ? 3.5 : 2}"/>`).join('');
  const tips = esc(JSON.stringify(points.map((p) => p.tip || `${num(p.y)} ${unit}`)));
  return `<div class="chart" data-tips="${tips}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="chart">
    <path d="${path}"/>${dots}</svg><div class="chart-tip hidden"></div>
    <div class="chart-labels"><span>${num(Math.max(...ys))} ${unit}</span><span>${num(Math.min(...ys))} ${unit}</span></div></div>`;
}

/** Highlight the chart point nearest to the finger and show its tip. */
function chartTouch(e) {
  const chart = e.target.closest?.('.chart[data-tips]');
  if (!chart) return;
  const dots = [...chart.querySelectorAll('circle')];
  if (!dots.length) return;
  const svg = chart.querySelector('svg').getBoundingClientRect();
  const rel = (e.clientX - svg.left) / svg.width * 320;
  let best = 0;
  dots.forEach((d, i) => { if (Math.abs(+d.getAttribute('cx') - rel) < Math.abs(+dots[best].getAttribute('cx') - rel)) best = i; });
  dots.forEach((d, i) => d.classList.toggle('hl', i === best));
  const tip = chart.querySelector('.chart-tip');
  tip.textContent = JSON.parse(chart.dataset.tips)[best];
  tip.classList.remove('hidden');
}
document.addEventListener('pointerdown', chartTouch);
document.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') chartTouch(e); });

// Keyboard: keep bottom sheets above the on-screen keyboard (iOS keeps fixed elements behind it).
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', `${kb}px`);
    document.documentElement.style.setProperty('--vvh', `${vv.height}px`);
  };
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
  fit();
}

// No pinch zoom (iOS ignores user-scalable=no in some cases).
document.addEventListener('gesturestart', (e) => e.preventDefault());
