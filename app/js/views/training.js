// Training screen: timer bar, navigation, progress, previous sessions, log panel, notepad.
import { icon } from '../icons.js';
import { state, change, save, activeSession, historyOf, setsOf, records, bwOf, undo } from '../store.js';
import { go, timerBarHTML, render } from '../app.js';
import { exitSession, logSet, deleteSet } from '../actions.js';
import { exerciseStats, setVolume, num, mmss, setsText, warmupRamp, parsePlates, TIMER_TYPES } from '../calc.js';
import { esc, fmtDate, kg, lineChart, openModal, toast } from '../ui.js';
import { ding } from '../device.js';
import { pickExercise } from './picker.js';
import { openTimerModal } from './timerModal.js';
import { sessionTotal } from './summary.js';

let metric = 'max'; // chart: 'max' | 'vol' | '1rm'
const drafts = {}; // exId → {kg, reps, setIndex}

/** Render the training screen. */
export function renderTraining(root, params, setTick) {
  const s = activeSession();
  if (!s) { go('home'); return; }
  const order = s.exOrder;
  if (s.current >= order.length) s.current = Math.max(0, order.length - 1);
  const exId = order[s.current];
  const ex = state.exercises[exId];
  const bw = bwOf(s);

  root.innerHTML = `<main class="training">
    ${timerBarHTML()}
    <nav class="tnav">
      <button data-list aria-label="exercise list">${icon('list')}<small>list</small></button>
      <button data-add aria-label="add exercise">${icon('add')}<small>add</small></button>
      ${s.workoutId ? `<button data-editw aria-label="edit workout">${icon('edit')}<small>workout</small></button>` : ''}
      <button data-ramp aria-label="warm-up ramp">${icon('ramp')}<small>warm-up</small></button>
      <button data-exit aria-label="pause and exit">${icon('exit')}<small>exit</small></button>
      <button data-finish aria-label="finish">${icon('check')}<small>finish</small></button>
    </nav>
    <div class="sessiontotal">session: <b>${kg(sessionTotal(s))}</b></div>
    ${ex ? exerciseHTML(s, ex, bw) : `<div class="empty-ex"><p>No exercise yet.</p><button class="btn primary" data-add2>${icon('add')} Add exercise</button></div>`}
  </main>`;

  const $ = (sel) => root.querySelector(sel);
  const addExercise = () => pickExercise((picked) => {
    change(() => { if (!s.exOrder.includes(picked.id)) s.exOrder.push(picked.id); s.current = s.exOrder.indexOf(picked.id); });
    render();
  }, s.exOrder);
  $('[data-add]').addEventListener('click', addExercise);
  $('[data-add2]')?.addEventListener('click', addExercise);
  $('[data-list]').addEventListener('click', () => exerciseListModal(s));
  $('[data-editw]')?.addEventListener('click', () => go('builder', { workoutId: s.workoutId, back: 'training' }));
  $('[data-ramp]').addEventListener('click', () => rampModal(ex, s));
  $('[data-exit]').addEventListener('click', () => { exitSession(); go('home'); });
  $('[data-finish]').addEventListener('click', () => go('summary', { sessionId: s.id }));
  if (!ex) return;
  wireExercise(root, s, ex, bw, setTick);
}

/** Suggested values: last session's set with the same number (grey placeholders). */
function suggestion(s, exId, index) {
  const last = historyOf(exId, s.start, s.id)[0];
  const ls = last ? setsOf(last, exId) : [];
  return ls[index] || null;
}

/** Note from the last session of this exercise (notepad, else set notes). */
function lastNote(s, exId) {
  const last = historyOf(exId, s.start, s.id)[0];
  if (!last) return '';
  return last.notes?.[exId] || setsOf(last, exId).map((x) => x.note).filter(Boolean).join(' · ');
}

/** HTML of the current exercise: title, chart, previous sessions, log panel, notepad. */
function exerciseHTML(s, ex, bw) {
  const today = setsOf(s, ex.id);
  const stats = exerciseStats(today, ex.type, bw);
  const hist = historyOf(ex.id, s.start, s.id);
  const d = drafts[ex.id] || (drafts[ex.id] = { kg: '', reps: '', setIndex: null });
  const idx = d.setIndex ?? today.length;
  const editing = idx < today.length ? today[idx] : null;
  const sug = editing || suggestion(s, ex.id, idx);
  const rec = records().bySet;
  const chartSessions = [...hist.slice(0, 19).reverse(), ...(today.length ? [s] : [])];
  const point = (sess) => {
    const xs = setsOf(sess, ex.id);
    const st = exerciseStats(xs, ex.type, bwOf(sess));
    const y = metric === 'vol' ? st.volume : metric === '1rm' ? st.e1rm : st.maxKg;
    return { y, tip: `${fmtDate(sess.start)} · ${num(Math.round(y * 10) / 10)} kg · ${setsText(xs)}` };
  };
  const noE1 = TIMER_TYPES.includes(ex.type);
  return `
    <div class="exnav"><button data-prev ${s.current === 0 ? 'disabled' : ''}>${icon('left')}</button>
      <h1 data-list2>${esc(ex.name)}</h1><button data-next ${s.current >= s.exOrder.length - 1 ? 'disabled' : ''}>${icon('right')}</button></div>
    <div class="seg">${[['max', 'Heaviest'], ['vol', 'Volume'], ...(noE1 ? [] : [['1rm', 'Est. 1RM']])].map(([k, l]) => `<button data-metric="${k}" class="${metric === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${lineChart(chartSessions.map(point))}
    <div class="past">${hist.slice(0, 4).map((x) => {
      const xs = setsOf(x, ex.id);
      const notes = [x.notes?.[ex.id], ...xs.map((y) => y.note)].filter(Boolean).join(' · ');
      return `<div class="pastrow"><b>${fmtDate(x.start)}</b> ${esc(setsText(xs))}${notes ? `<div class="note">${esc(notes)}</div>` : ''}</div>`;
    }).join('') || '<div class="muted small">No previous sessions.</div>'}</div>

    <section class="logpanel">
      <div class="stats">
        <div><b>${kg(stats.volume)}</b><small>volume</small></div>
        <div class="green"><b>${noE1 ? '–' : num(Math.round(stats.e1rm * 10) / 10)}</b><small>est. 1RM</small></div>
        <div><b>${num(stats.maxKg)}</b><small>max kg</small></div>
        <div><b>${stats.sets}</b><small>sets</small></div>
        <div><b>${num(stats.reps)}</b><small>reps</small></div>
      </div>
      <div class="lp-mid">
        <div class="lastnote"><small>note from last time</small><div>${esc(lastNote(s, ex.id)) || '–'}</div></div>
        <button class="exertimer" data-extimer>${timerFieldHTML(s, ex)}</button>
      </div>
      <div class="lp-inputs">
        <label><small>set</small><select data-set>${Array.from({ length: today.length + 1 }, (_, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>${i + 1}${i < today.length ? ' (edit)' : ''}</option>`).join('')}</select></label>
        <label><small>kg${ex.type === 'bodyweight' ? ' added' : ''}</small><input data-kg type="number" inputmode="decimal" step="any" value="${editing ? editing.kg : esc(d.kg)}" placeholder="${sug ? num(sug.kg) : ''}"></label>
        <label><small>reps</small><input data-reps type="number" inputmode="decimal" step="any" value="${editing ? editing.reps : esc(d.reps)}" placeholder="${sug ? num(sug.reps) : ''}"></label>
        <button class="store" data-store>${editing ? 'SAVE' : 'LOG'}</button>
      </div>
      <div class="todaysets">${today.map((x, i) => `<button class="chip ${rec.has(x.id) ? 'pr' : ''}" data-chip="${i}">
        ${rec.has(x.id) ? icon('star') : ''}${num(x.kg)}×${num(x.reps)}${x.dur ? ` @${x.dur}s` : ''}<small>${kg(setVolume(x, ex.type, bw))}</small></button>`).join('')}</div>
    </section>
    <label class="notepad"><small>Notes for ${esc(ex.name)} (shown next time)</small>
      <textarea data-notepad rows="3" placeholder="e.g. go +2 kg, add a set">${esc(s.notes?.[ex.id] || '')}</textarea></label>`;
}

/** Content of the exercise timer field. */
function timerFieldHTML(s, ex, now = Date.now()) {
  const resting = s.rest && s.rest.ex === ex.id && s.rest.endsAt > now;
  if (resting) return `<b data-restcount>${mmss((s.rest.endsAt - now) / 1000)}</b><small>rest${ex.type === 'blockhold' ? ' · tap = next rep' : ''}</small>`;
  if (ex.type === 'blockhold') return '<b>next rep</b><small>tap</small>';
  if (TIMER_TYPES.includes(ex.type)) return `<b>${icon('play')}</b><small>timer</small>`;
  return ex.rest.on ? `<b>${mmss(ex.rest.sec)}</b><small>rest timer</small>` : '<b>off</b><small>rest timer</small>';
}

/** Wire all events of the current exercise. */
function wireExercise(root, s, ex, bw, setTick) {
  const $ = (sel) => root.querySelector(sel);
  const d = drafts[ex.id];
  const kgIn = $('[data-kg]'), repsIn = $('[data-reps]');
  kgIn.addEventListener('input', () => { d.kg = kgIn.value; });
  repsIn.addEventListener('input', () => { d.reps = repsIn.value; });
  $('[data-set]').addEventListener('change', (e) => { d.setIndex = +e.target.value; d.kg = ''; d.reps = ''; render(); });
  $('[data-prev]').addEventListener('click', () => { s.current--; save(); render(); });
  $('[data-next]').addEventListener('click', () => { s.current++; save(); render(); });
  $('[data-list2]').addEventListener('click', () => exerciseListModal(s));
  root.querySelectorAll('[data-metric]').forEach((b) => b.addEventListener('click', () => { metric = b.dataset.metric; render(); }));
  const notepad = $('[data-notepad]');
  notepad.addEventListener('change', () => { s.notes = s.notes || {}; s.notes[ex.id] = notepad.value.trim(); save(); });
  root.querySelectorAll('[data-chip]').forEach((c) => c.addEventListener('click', () => { d.setIndex = +c.dataset.chip; render(); }));

  $('[data-store]').addEventListener('click', () => {
    const today = setsOf(s, ex.id);
    const idx = d.setIndex ?? today.length;
    const kgV = kgIn.value !== '' ? +kgIn.value : kgIn.placeholder !== '' ? +kgIn.placeholder : null;
    const repsV = repsIn.value !== '' ? +repsIn.value : repsIn.placeholder !== '' ? +repsIn.placeholder : null;
    if (kgV === null || repsV === null) { toast('Enter kg and reps'); return; }
    const doLog = () => {
      logSet(s.id, ex.id, { kg: kgV, reps: repsV }, idx < today.length ? idx : null);
      if (idx >= today.length && ex.rest.on && ex.type !== 'blockhold') startRest(s, ex);
      Object.assign(d, { kg: '', reps: '', setIndex: null });
      render();
      toast(idx < today.length ? 'Set updated' : 'Set logged', 'Undo', () => { undo(); render(); });
    };
    if (ex.type === 'bodyweight' && state.settings.bw == null) bodyWeightModal(doLog);
    else doLog();
  });

  const editingSet = (d.setIndex ?? -1) < setsOf(s, ex.id).length && d.setIndex !== null ? setsOf(s, ex.id)[d.setIndex] : null;
  if (editingSet) {
    const del = document.createElement('button');
    del.className = 'pill danger delset';
    del.textContent = `Delete set ${d.setIndex + 1}`;
    $('.lp-inputs').after(del);
    del.addEventListener('click', () => {
      deleteSet(editingSet.id); d.setIndex = null; render();
      toast('Set deleted', 'Undo', () => { undo(); render(); });
    });
  }

  $('[data-extimer]').addEventListener('click', () => {
    const resting = s.rest && s.rest.ex === ex.id && s.rest.endsAt > Date.now();
    if (TIMER_TYPES.includes(ex.type)) {
      if (resting) { change(() => { s.rest = null; }); }
      openTimerModal(ex, (units, t) => finishTimer(s, ex, units, t), setTick, render);
    } else restSettingsModal(ex);
  });

  // live rest countdown in the timer field; signal when it ends
  setTick((now) => {
    const field = root.querySelector('[data-extimer]');
    if (!field || !s.rest || s.rest.ex !== ex.id) return;
    if (s.rest.endsAt <= now && !s.rest.signaled) {
      s.rest.signaled = true; save();
      if (!state.settings.muted) ding('phase');
      field.innerHTML = timerFieldHTML(s, ex, now);
    } else if (s.rest.endsAt > now) field.innerHTML = timerFieldHTML(s, ex, now);
  });
}

/** Start the exercise rest timer. */
function startRest(s, ex, sec = ex.rest.sec) {
  change(() => { s.rest = { ex: ex.id, endsAt: Date.now() + sec * 1000, signaled: false }; });
}

/**
 * FINISH in the timer modal. Block hold: one hold = one set (kg × 1, hold time), then the
 * rest starts. Repeaters: one set per completed set; hangs: one set per completed hang.
 */
function finishTimer(s, ex, units, t) {
  const d = drafts[ex.id];
  const today = setsOf(s, ex.id);
  const sug = suggestion(s, ex.id, today.length);
  const kgV = d.kg !== '' ? +d.kg : sug ? sug.kg : 0;
  if (units === 0) { render(); return; }
  for (let i = 0; i < units; i++) {
    logSet(s.id, ex.id, ex.type === 'repeaters'
      ? { kg: kgV, reps: t.reps, dur: t.hang }
      : { kg: kgV, reps: 1, dur: ex.type === 'blockhold' ? t.hold : t.hang });
  }
  if (ex.type === 'blockhold') startRest(s, ex, t.rest || ex.rest.sec);
  render();
  toast(`${units} set(s) logged`, 'Undo', () => { undo(); render(); });
}

/** Modal: exercise rest timer on/off and length. */
function restSettingsModal(ex) {
  openModal(`<div class="sheet-head"><button data-close>Cancel</button><b>Rest timer</b><button class="strong" data-save>Save</button></div>
    <div class="form"><label class="switch">Rest timer after each set<input type="checkbox" data-on ${ex.rest.on ? 'checked' : ''}></label>
    <label>Length (seconds)<input type="number" inputmode="numeric" data-sec value="${ex.rest.sec}"></label>
    <p class="muted small">Off = use the 30 s session timer only.</p></div>`,
  (el, close) => el.querySelector('[data-save]').addEventListener('click', () => {
    change((st) => { st.exercises[ex.id].rest = { on: el.querySelector('[data-on]').checked, sec: Math.max(5, +el.querySelector('[data-sec]').value || 90) }; });
    close(); render();
  }));
}

/** Modal: ask for the body weight once, before the first bodyweight set. */
function bodyWeightModal(then) {
  openModal(`<div class="sheet-head"><button data-close>Cancel</button><b>Body weight</b><button class="strong" data-save>Save</button></div>
    <div class="form"><label>Your body weight (kg)<input type="number" inputmode="decimal" step="any" data-bw></label>
    <p class="muted small">Needed once for bodyweight exercises. Change it later in Settings.</p></div>`,
  (el, close) => el.querySelector('[data-save]').addEventListener('click', () => {
    const v = +el.querySelector('[data-bw]').value;
    if (!v) return;
    change((st) => {
      st.settings.bw = v;
      const live = st.sessions.find((x) => x.status === 'active');
      if (live && live.bw == null) live.bw = v;
    });
    close(); then();
  }));
}

/** Modal: exercises of this session, tap to jump. */
function exerciseListModal(s) {
  openModal(`<div class="sheet-head"><button data-close>Close</button><b>Exercises</b><span></span></div>
    <div class="list">${s.exOrder.map((id, i) => `<button class="row ${i === s.current ? 'sel' : ''}" data-i="${i}">
      <span>${esc(state.exercises[id]?.name)}</span><small>${setsOf(s, id).length} sets</small></button>`).join('')}</div>`,
  (el, close) => el.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
    s.current = +b.dataset.i; save(); close(); render();
  })));
}

/** Modal: warm-up ramp with loads (2.5 kg steps) and plates, from a working weight. */
function rampModal(ex, s) {
  const d = ex ? drafts[ex.id] : null;
  const last = ex ? historyOf(ex.id, s.start, s.id)[0] : null;
  const start = (d && +d.kg) || (last ? Math.max(...setsOf(last, ex.id).map((x) => x.kg)) : 60);
  const inv = parsePlates(state.settings.plates);
  const table = (w) => warmupRamp(w, inv).map((r) => `<tr><td>${r.label}</td><td>${Math.round(r.pct * 100)}%</td><td>${r.reps}</td>
    <td><b>${num(r.load)}</b></td><td>${r.plates.map(num).join('+') || '–'}${r.exact ? '' : ' ≈'}</td><td>${r.rest}</td></tr>`).join('');
  openModal(`<div class="sheet-head"><button data-close>Close</button><b>Warm-up ramp</b><span></span></div>
    <div class="form"><label>Working weight (kg)<input type="number" inputmode="decimal" step="any" data-w value="${num(start)}"></label></div>
    <table class="ramp"><thead><tr><th>Set</th><th>%</th><th>Reps</th><th>kg</th><th>Plates</th><th>Rest after</th></tr></thead><tbody data-rows>${table(start)}</tbody></table>
    <p class="muted small">Block pin (+0.5 kg) ignored. Fingerboard: shown only, not logged.</p>`,
  (el) => el.querySelector('[data-w]').addEventListener('input', (e) => {
    const w = +e.target.value;
    if (w > 0) el.querySelector('[data-rows]').innerHTML = table(w);
  }));
}

