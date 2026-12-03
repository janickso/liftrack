// Finished training page (summary) and "previously finished workout" (preview before START).
import { icon } from '../icons.js';
import { state, sessionsSorted, setsOf, records, bwOf } from '../store.js';
import { go } from '../app.js';
import { finishSession, deleteSession, deleteExerciseSets, deleteSet, moveSession, logSet, sessionById } from '../actions.js';
import { startWorkout } from './home.js';
import { setVolume, num } from '../calc.js';
import { esc, fmtDate, fmtTime, fmtDuration, kg, lineChart, openModal, confirmBox, toast } from '../ui.js';

/** Total weight lifted in a session. */
export function sessionTotal(s) {
  return s.sets.reduce((sum, x) => sum + setVolume(x, state.exercises[x.ex]?.type, bwOf(s)), 0);
}

/** Finished sessions of the same workout (by id, else by name), newest first. */
function sameWorkout(s, workoutId) {
  return sessionsSorted()
    .filter((x) => x.status === 'done' && (workoutId ? x.workoutId === workoutId : x.name === s?.name))
    .reverse();
}

/** HTML of one session's details (exercises, sets, notes). */
function detailsHTML(s, editable) {
  if (!s) return '<p class="muted">No finished session of this workout yet.</p>';
  const rec = records().bySet;
  const order = [...new Set([...s.exOrder, ...s.sets.map((x) => x.ex)])].filter((id) => s.sets.some((x) => x.ex === id));
  return order.map((exId) => {
    const ex = state.exercises[exId];
    const sets = setsOf(s, exId);
    const total = sets.reduce((sum, x) => sum + setVolume(x, ex?.type, bwOf(s)), 0);
    const notes = [s.notes?.[exId], ...sets.map((x) => x.note)].filter(Boolean);
    return `<section class="exblock">
      <div class="exhead"><h3>${esc(ex?.name)}</h3>
        ${editable ? `<button class="pill" data-exedit="${exId}">Edit</button><button class="pill danger" data-exdel="${exId}">Delete</button>` : ''}</div>
      <div class="setline">${sets.map((x) => `<span class="${rec.has(x.id) ? 'pr' : ''}">${num(x.kg)}×${num(x.reps)}${x.dur ? ` @${x.dur}s` : ''}${rec.has(x.id) ? icon('star') : ''}</span>`).join('')}</div>
      <div class="muted small">total ${kg(total)}</div>
      ${notes.length ? `<div class="note">${notes.map(esc).join(' · ')}</div>` : ''}
    </section>`;
  }).join('');
}

/** Header + chart + details + past list: shared by summary and preview. */
function pageHTML(shown, list, selectedId, workoutName, chartSessions) {
  const dur = shown ? (shown.end ?? Date.now()) - shown.start : 0;
  return `
    <header class="sumhead"><h1>${esc(workoutName)}</h1>
      ${shown ? `<div class="muted">${fmtDate(shown.start)} · finished ${fmtTime(shown.end ?? Date.now())} · ${fmtDuration(dur)}</div>
      <div class="big">${kg(sessionTotal(shown))} <small>lifted</small></div>` : ''}</header>
    ${lineChart(chartSessions.slice(0, 20).reverse().map((x) => ({ y: sessionTotal(x), tip: `${fmtDate(x.start)} · ${kg(sessionTotal(x))}` })))}
    <div class="muted small center">total weight lifted per workout</div>
    <div data-details>${detailsHTML(shown, !!shown)}</div>
    <h2>Past workouts</h2>
    <div class="list">${list.map((x) => `<button class="row ${x.id === selectedId ? 'sel' : ''}" data-pick="${x.id}">
      <span>${fmtDate(x.start)}${x.status === 'active' ? ' · today' : ''}</span><small>${kg(sessionTotal(x))}</small></button>`).join('') || '<p class="muted">none yet</p>'}</div>`;
}

/** Wire Edit/Delete per exercise for a session. */
function wireEditing(root, sess, rerender) {
  root.querySelectorAll('[data-exdel]').forEach((b) => b.addEventListener('click', async () => {
    const ex = state.exercises[b.dataset.exdel];
    if (await confirmBox(`Delete all sets of ${ex.name} in this session?`, 'Delete', true)) {
      deleteExerciseSets(sess.id, ex.id);
      rerender();
    }
  }));
  root.querySelectorAll('[data-exedit]').forEach((b) => b.addEventListener('click', () => editSetsModal(sess.id, b.dataset.exedit, rerender)));
}

/** Modal: edit or delete the sets of one exercise in one session. */
export function editSetsModal(sessId, exId, after) {
  const s = sessionById(sessId);
  const ex = state.exercises[exId];
  const sets = setsOf(s, exId);
  openModal(`<div class="sheet-head"><button data-close>Cancel</button><b>${esc(ex.name)}</b><button data-save class="strong">Save</button></div>
    <div class="editsets">${sets.map((x, i) => `<div class="editset" data-i="${i}">
      <span>${i + 1}</span><input type="number" inputmode="decimal" step="any" value="${x.kg}" data-kg aria-label="kg">
      <input type="number" inputmode="decimal" step="any" value="${x.reps}" data-reps aria-label="reps">
      <input type="text" value="${esc(x.note)}" data-note placeholder="note">
      <button class="pill danger" data-del="${x.id}" aria-label="delete set">${icon('delete')}</button></div>`).join('')}</div>`,
  (el, close) => {
    el.querySelectorAll('[data-del]').forEach((d) => d.addEventListener('click', () => { deleteSet(d.dataset.del); close(); after(); toast('Set deleted'); }));
    el.querySelector('[data-save]').addEventListener('click', () => {
      el.querySelectorAll('.editset').forEach((row) => {
        const i = +row.dataset.i;
        logSet(sessId, exId, { kg: +row.querySelector('[data-kg]').value || 0, reps: +row.querySelector('[data-reps]').value || 0,
          dur: sets[i].dur, note: row.querySelector('[data-note]').value }, i);
        sessionById(sessId); // refresh reference after change
      });
      close(); after();
    });
  });
}

/** Modal (iOS style): change date and time of a session, for the backlog. */
function dateModal(sessId, after) {
  const s = sessionById(sessId);
  const d = new Date(s.start);
  const p = (n) => String(n).padStart(2, '0');
  openModal(`<div class="sheet-head"><button data-close>Close</button><b>Date & time</b><button data-save class="strong">Save</button></div>
    <div class="form"><label>Date<input type="date" data-d value="${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}"></label>
    <label>Start time<input type="time" data-t value="${p(d.getHours())}:${p(d.getMinutes())}"></label>
    <p class="muted small">The session is filed into your history by this date. Future dates are not possible.</p></div>`,
  (el, close) => el.querySelector('[data-save]').addEventListener('click', () => {
    const [Y, M, D] = el.querySelector('[data-d]').value.split('-').map(Number);
    const [h, m] = el.querySelector('[data-t]').value.split(':').map(Number);
    const ms = new Date(Y, M - 1, D, h, m).getTime();
    if (!Number.isFinite(ms)) return;
    if (!moveSession(sessId, ms)) { toast('Date is in the future'); return; }
    close(); after();
  }));
}

/** Finished training page. params: {sessionId, viewId} */
export function renderSummary(root, params) {
  const today = sessionById(params.sessionId);
  if (!today) { go('home'); return; }
  const past = sameWorkout(today, today.workoutId).filter((x) => x.id !== today.id).slice(0, 4);
  const shown = sessionById(params.viewId) || today;
  const list = shown.id === today.id ? past : [today, ...past];
  const chart = [today, ...sameWorkout(today, today.workoutId).filter((x) => x.id !== today.id)];
  root.innerHTML = `<main class="summary">${pageHTML(shown, list, shown.id, today.name, chart)}
    <button class="row" data-date><span>${icon('event')} Change date / time (backlog)</span></button>
    <button class="row danger-text" data-delsession><span>${icon('delete')} Delete this workout</span></button>
    <div class="bottombar"><button class="btn" data-back>Back</button><button class="btn primary" data-finish>${today.status === 'active' ? 'Finish' : 'Done'}</button></div></main>`;
  const rerender = () => renderSummary(root, { ...params });
  wireEditing(root, shown, rerender);
  root.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => go('summary', { ...params, viewId: b.dataset.pick })));
  root.querySelector('[data-date]').addEventListener('click', () => dateModal(today.id, rerender));
  root.querySelector('[data-delsession]').addEventListener('click', async () => {
    const isToday = shown.id === today.id;
    const ok = await confirmBox(`Delete the workout of ${fmtDate(shown.start)} with all its sets? This cannot be undone.`, 'Delete', true);
    if (!ok) return;
    deleteSession(shown.id);
    if (isToday) go('home'); else go('summary', { sessionId: today.id });
  });
  root.querySelector('[data-back]').addEventListener('click', () => go(today.status === 'active' ? 'training' : 'home'));
  root.querySelector('[data-finish]').addEventListener('click', () => {
    if (today.status === 'active') finishSession(today.id);
    go('home');
  });
}

/** Previously finished workout, shown when a workout is selected on Home. params: {workoutId, viewId} */
export function renderPreview(root, params) {
  const w = state.workouts.find((x) => x.id === params.workoutId);
  if (!w) { go('home'); return; }
  const all = sameWorkout(null, w.id);
  const list = all.slice(0, 4);
  const shown = sessionById(params.viewId) || list[0];
  root.innerHTML = `<main class="summary">${pageHTML(shown, list, shown?.id, w.name, all)}
    <div class="bottombar"><button class="btn" data-back>Back</button><button class="btn primary" data-start>Start</button></div></main>`;
  if (shown) wireEditing(root, shown, () => renderPreview(root, params));
  root.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => go('preview', { ...params, viewId: b.dataset.pick })));
  root.querySelector('[data-back]').addEventListener('click', () => go('home'));
  root.querySelector('[data-start]').addEventListener('click', () => startWorkout(w.id));
}
