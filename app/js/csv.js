// CSV import/export in the HeavySet format plus liftrack's extra columns. No DOM.
import { defaultsFor, TYPES } from './calc.js';

export const HEAVYSET_COLS = ['Date', 'Workout Name', 'Exercise Name', 'Reps', 'Weight (kg)', 'Weight (lb)', 'Notes', 'Duration'];
export const EXTRA_COLS = ['Exercise Type', 'Body Weight', 'Session Id', 'Row Type', 'Data'];
const LB = 2.20462262185;

/** Parse CSV text into an array of objects keyed by the header row (handles quotes). */
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift() || [];
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ''])));
}

/** Quote one CSV field when needed. */
function q(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Local date-time "YYYY-MM-DD HH:MM:SS" (HeavySet style) from ms. */
export function fmtDateTime(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** ms from "YYYY-MM-DD HH:MM:SS" (local time); NaN if invalid. */
export function parseDateTime(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(s).trim());
  if (!m) return NaN;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime();
}

/** Number from "52,5" or "52.5". */
function n(v) {
  const x = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(x) ? x : 0;
}

/** Whole app state → CSV text (HeavySet columns first, then liftrack extras). */
export function exportCSV(state) {
  const out = [[...HEAVYSET_COLS, ...EXTRA_COLS].join(',')];
  const line = (o) => out.push([...HEAVYSET_COLS, ...EXTRA_COLS].map((c) => q(o[c])).join(','));
  for (const ex of Object.values(state.exercises)) {
    line({ 'Exercise Name': ex.name, 'Exercise Type': ex.type, 'Row Type': 'exercise', Data: JSON.stringify({ rest: ex.rest, timer: ex.timer }) });
  }
  for (const w of state.workouts) {
    line({ 'Workout Name': w.name, 'Row Type': 'workout', Data: JSON.stringify(w.items.map((id) => state.exercises[id]?.name).filter(Boolean)) });
  }
  line({ 'Row Type': 'settings', Data: JSON.stringify(state.settings) });
  const sessions = [...state.sessions].sort((a, b) => a.start - b.start);
  for (const s of sessions) {
    line({ Date: fmtDateTime(s.start), 'Workout Name': s.name, 'Session Id': s.id, 'Body Weight': s.bw ?? '', 'Row Type': 'session',
      Data: JSON.stringify({ end: s.end, status: s.status, order: s.exOrder.map((id) => state.exercises[id]?.name) }) });
    for (const [exId, text] of Object.entries(s.notes || {})) {
      if (text) line({ Date: fmtDateTime(s.start), 'Workout Name': s.name, 'Exercise Name': state.exercises[exId]?.name, Notes: text, 'Session Id': s.id, 'Row Type': 'note' });
    }
    for (const set of [...s.sets].sort((a, b) => a.t - b.t)) {
      const ex = state.exercises[set.ex];
      line({ Date: fmtDateTime(set.t), 'Workout Name': s.name, 'Exercise Name': ex?.name, Reps: set.reps, 'Weight (kg)': set.kg,
        'Weight (lb)': (set.kg * LB).toFixed(4), Notes: set.note || '', Duration: set.dur || 0,
        'Exercise Type': ex?.type, 'Body Weight': s.bw ?? '', 'Session Id': s.id, 'Row Type': 'set' });
    }
  }
  return out.join('\n') + '\n';
}

/**
 * Merge CSV rows into the state (mutates it). Sets already present (same date/time,
 * exercise, reps, weight) are skipped. Without Session Id, sets are grouped into sessions
 * by day + workout name. Returns a report {sets, skipped, sessions, exercises}.
 */
export function importRows(state, rows, uid) {
  const report = { sets: 0, skipped: 0, sessions: 0, exercises: 0, invalid: 0 };
  const byName = new Map(Object.values(state.exercises).map((e) => [e.name.toLowerCase(), e]));
  const getEx = (name, type) => {
    const key = name.trim().toLowerCase();
    let ex = byName.get(key);
    if (!ex) {
      const t = TYPES[type] ? type : 'lift';
      ex = { id: uid(), name: name.trim(), type: t, ...defaultsFor(t) };
      state.exercises[ex.id] = ex;
      byName.set(key, ex);
      report.exercises++;
    }
    return ex;
  };
  const seen = new Set();
  for (const s of state.sessions) for (const set of s.sets) seen.add(dupKey(set.t, set.ex, set.reps, set.kg));

  const sessionByKey = new Map(); // import key → session
  const pending = [];
  for (const r of rows) {
    const kind = r['Row Type'] || 'set';
    if (kind === 'exercise') {
      const ex = getEx(r['Exercise Name'], r['Exercise Type']);
      try { Object.assign(ex, JSON.parse(r.Data || '{}')); } catch { /* keep defaults */ }
    } else if (kind === 'settings') {
      try { state.settings = { ...state.settings, ...JSON.parse(r.Data || '{}') }; } catch { /* ignore */ }
    } else pending.push(r);
  }
  for (const r of pending) {
    const kind = r['Row Type'] || 'set';
    if (kind === 'workout') {
      if (state.workouts.some((w) => w.name === r['Workout Name'])) continue;
      let names = [];
      try { names = JSON.parse(r.Data || '[]'); } catch { /* empty */ }
      state.workouts.push({ id: uid(), name: r['Workout Name'], items: names.map((nm) => getEx(nm).id) });
      continue;
    }
    const t = parseDateTime(r.Date);
    if (!Number.isFinite(t)) { report.invalid++; continue; }
    const day = r.Date.slice(0, 10);
    const key = r['Session Id'] || `${day}|${r['Workout Name']}`;
    let sess = sessionByKey.get(key);
    if (!sess) {
      sess = state.sessions.find((s) => s.importKey === key);
      if (!sess) {
        sess = { id: uid(), importKey: key, workoutId: null, name: r['Workout Name'] || 'Imported', start: t, end: t,
          status: 'done', bw: r['Body Weight'] ? n(r['Body Weight']) : null, exOrder: [], notes: {}, sets: [] };
        state.sessions.push(sess);
        report.sessions++;
      }
      sessionByKey.set(key, sess);
    }
    if (kind === 'session') {
      sess.start = Math.min(sess.start, t);
      try {
        const d = JSON.parse(r.Data || '{}');
        if (d.end) sess.end = Math.max(sess.end, d.end);
        if (d.order) sess.exOrder = d.order.filter(Boolean).map((nm) => getEx(nm).id);
      } catch { /* ignore */ }
      const w = state.workouts.find((x) => x.name === sess.name);
      if (w) sess.workoutId = w.id;
      continue;
    }
    const ex = getEx(r['Exercise Name'] || 'Unknown', r['Exercise Type']);
    if (kind === 'note') { sess.notes[ex.id] = r.Notes; continue; }
    const set = { id: uid(), ex: ex.id, t, reps: n(r.Reps), kg: n(r['Weight (kg)']), dur: n(r.Duration), note: r.Notes || '' };
    const k = dupKey(set.t, set.ex, set.reps, set.kg);
    if (seen.has(k)) { report.skipped++; continue; }
    seen.add(k);
    sess.sets.push(set);
    sess.start = Math.min(sess.start, t);
    sess.end = Math.max(sess.end, t);
    if (!sess.exOrder.includes(ex.id)) sess.exOrder.push(ex.id);
    report.sets++;
  }
  // drop sessions that ended up empty (all sets were duplicates)
  state.sessions = state.sessions.filter((s) => s.sets.length || s.status === 'active' || s.notes && Object.keys(s.notes).length);
  for (const s of state.sessions) delete s.importKey;
  return report;
}

/** Duplicate key of a set: date/time to the second, exercise, reps, weight. */
function dupKey(t, ex, reps, kg) {
  return `${Math.floor(t / 1000)}|${ex}|${reps}|${kg}`;
}
