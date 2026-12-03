// Records list and Settings (body weight, plates, export, import).
import { icon } from '../icons.js';
import { state, change, records, setCount, save } from '../store.js';
import { go, render } from '../app.js';
import { num } from '../calc.js';
import { exportCSV, parseCSV, importRows } from '../csv.js';
import { uid } from '../store.js';

export const APP_VERSION = '1.0';
import { esc, fmtDate, openModal, toast, confirmBox } from '../ui.js';

/** Records tab: per exercise, newest record first, then most completed sets. */
export function renderRecords(root) {
  const byEx = records().byExercise;
  const rows = [...byEx.entries()]
    .filter(([id]) => state.exercises[id])
    .map(([id, r]) => ({ id, r, last: r.lastRecordT || Math.max(r.maxKgT, r.maxE1T), n: setCount(id) }))
    .sort((a, b) => b.last - a.last || b.n - a.n);
  root.innerHTML = `<main class="records">
    <div class="sheet-head"><button data-back>${icon('left')}Home</button><b>Records</b><span></span></div>
    <div class="list">${rows.map(({ id, r, n }) => `<div class="recrow">
      <div class="grow"><b>${esc(state.exercises[id].name)}</b><small class="muted"> · ${n} sets</small></div>
      <div class="recvals"><span>${icon('star', 'gold')} ${num(r.maxKg)} kg <small>${fmtDate(r.maxKgT)}</small></span>
      ${r.maxE1 ? `<span>1RM ≈ ${num(Math.round(r.maxE1 * 10) / 10)} kg <small>${fmtDate(r.maxE1T)}</small></span>` : ''}</div></div>`).join('')
      || '<p class="muted">No sets logged yet.</p>'}</div></main>`;
  root.querySelector('[data-back]').addEventListener('click', () => go('home'));
}

/** Settings: body weight, plates for the warm-up ramp, export and import. */
export function renderSettings(root) {
  const nSets = state.sessions.reduce((a, s) => a + s.sets.length, 0);
  root.innerHTML = `<main class="settings">
    <div class="sheet-head"><button data-back>${icon('left')}Home</button><b>Settings</b><span></span></div>
    <div class="form">
      <label>Body weight (kg)<input type="number" inputmode="decimal" step="any" data-bw value="${state.settings.bw ?? ''}" placeholder="not set"></label>
      <p class="muted small">New sessions use this value; past sessions keep theirs.</p>
      <label>Plates for the warm-up ramp (kg, one entry per plate)<input data-plates value="${esc(state.settings.plates)}"></label>
    </div>
    <h2>Data</h2>
    <p class="muted small">${state.sessions.length} sessions · ${nSets} sets · ${Object.keys(state.exercises).length} exercises · stored only on this phone.</p>
    <div class="list">
      <button class="row" data-export><span>${icon('upload')} Export all data (CSV)</span></button>
      <label class="row"><span>${icon('download')} Import CSV (HeavySet or liftrack export)</span><input type="file" accept=".csv,text/csv" data-import hidden></label>
    </div>
    <p class="muted small">Export regularly: if the phone is lost or the app removed, the export file restores everything.</p>
    <div class="list"><button class="row danger-text" data-reset><span>${icon('delete')} Delete all data</span></button></div>
    <p class="muted small">For a fresh start before importing a corrected history file. Export first if unsure.</p>
    <p class="muted small center">liftrack ${APP_VERSION} · © 2026 Janick Sommer · MIT License</p>
  </main>`;
  const $ = (s) => root.querySelector(s);
  $('[data-back]').addEventListener('click', () => go('home'));
  $('[data-bw]').addEventListener('change', (e) => { change((st) => { st.settings.bw = e.target.value === '' ? null : +e.target.value; }); toast('Body weight saved'); });
  $('[data-plates]').addEventListener('change', (e) => { state.settings.plates = e.target.value; save(); toast('Plates saved'); });
  $('[data-export]').addEventListener('click', exportFile);
  $('[data-reset]').addEventListener('click', async () => {
    if (!(await confirmBox('Delete ALL sessions, workouts, exercises and settings on this phone?', 'Delete all', true))) return;
    if (!(await confirmBox('Really? This cannot be undone.', 'Yes, delete', true))) return;
    localStorage.clear();
    location.reload();
  });
  $('[data-import]').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const rows = parseCSV(await file.text());
    let report;
    change((st) => { report = importRows(st, rows, uid); });
    openModal(`<div class="sheet-head"><span></span><b>Import done</b><button data-close class="strong">OK</button></div>
      <div class="form"><p>${report.sets} sets imported in ${report.sessions} sessions.<br>${report.skipped} sets skipped (already in the app).<br>
      ${report.exercises} new exercises.${report.invalid ? `<br>${report.invalid} rows without a valid date ignored.` : ''}</p></div>`, null);
    render();
  });
}

/** Save the export file (share sheet on iPhone, download elsewhere). */
async function exportFile() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const name = `liftrack-export-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.csv`;
  const file = new File([exportCSV(state)], name, { type: 'text/csv' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
