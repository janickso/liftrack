// App state: persistence in localStorage, queries over the history, undo.
import { computeRecords, defaultsFor } from './calc.js';

const KEY = 'liftrack.v1';
const AUTO_END_MS = 3 * 60 * 60 * 1000;

/** Fresh, empty state. */
function emptyState() {
  return {
    v: 1,
    settings: { bw: null, muted: false, plates: '20,20,15,10,5,2.5,2.5,1.25,1.25' },
    exercises: {},
    workouts: [],
    sessions: [],
    freeTimer: null, // {start} while the Home timer runs
  };
}

export let state = load();
let undoSnapshot = null;
let cache = null; // derived data, rebuilt after each change

/** Read the state from localStorage (or start empty). */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...emptyState(), ...JSON.parse(raw) };
  } catch { /* corrupted → start empty, the export is the backup */ }
  return emptyState();
}

/** Write the state to localStorage and drop derived caches. */
export function save() {
  cache = null;
  localStorage.setItem(KEY, JSON.stringify(state));
}

/** Replace the whole state (used by import tests and undo). */
export function replaceState(next) {
  state = next;
  save();
}

/** Short random id. */
export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/** Run a change with a snapshot for "Undo", then save. */
export function change(fn) {
  undoSnapshot = JSON.stringify(state);
  fn(state);
  save();
}

/** Undo the last change(); returns false if there is nothing to undo. */
export function undo() {
  if (!undoSnapshot) return false;
  state = JSON.parse(undoSnapshot);
  undoSnapshot = null;
  save();
  return true;
}

/** Body weight used for a session: its own value, else the current setting. */
export function bwOf(session) {
  return session?.bw ?? state.settings.bw ?? 0;
}

/** Derived data: sessions sorted by date, sets per exercise, records. */
function derived() {
  if (cache) return cache;
  const sessions = [...state.sessions].sort((a, b) => a.start - b.start);
  const entries = [];
  const setCount = new Map();
  const sessionOfSet = new Map();
  for (const s of sessions) {
    for (const set of [...s.sets].sort((a, b) => a.t - b.t)) {
      const type = state.exercises[set.ex]?.type || 'lift';
      entries.push({ set, type, bw: bwOf(s) });
      setCount.set(set.ex, (setCount.get(set.ex) || 0) + 1);
      sessionOfSet.set(set.id, s);
    }
  }
  entries.sort((a, b) => a.set.t - b.set.t);
  cache = { sessions, records: computeRecords(entries), setCount, sessionOfSet };
  return cache;
}

/** All sessions sorted oldest → newest. */
export function sessionsSorted() {
  return derived().sessions;
}

/** Records {bySet, byExercise}. */
export function records() {
  return derived().records;
}

/** Number of logged sets per exercise id. */
export function setCount(exId) {
  return derived().setCount.get(exId) || 0;
}

/** Sessions (newest first) that contain the exercise, older than `before` (ms), excluding one session id. */
export function historyOf(exId, before = Infinity, excludeId = null) {
  return sessionsSorted()
    .filter((s) => s.id !== excludeId && s.start < before && s.sets.some((x) => x.ex === exId))
    .reverse();
}

/** Sets of an exercise in a session, in logging order. */
export function setsOf(session, exId) {
  return session.sets.filter((x) => x.ex === exId).sort((a, b) => a.t - b.t);
}

/** The running (unfinished) session, if any. Ends it automatically after 3 h without a set. */
export function activeSession(now = Date.now()) {
  const s = state.sessions.find((x) => x.status === 'active');
  if (!s) return null;
  const last = Math.max(s.start, ...s.sets.map((x) => x.t));
  if (now - last > AUTO_END_MS && !s.dateChanged) {
    change((st) => {
      const live = st.sessions.find((x) => x.id === s.id);
      if (!live.sets.length) st.sessions = st.sessions.filter((x) => x.id !== s.id);
      else { live.status = 'done'; live.end = last; }
    });
    return null;
  }
  return s;
}

/** Create an exercise with the type's defaults; returns it. */
export function createExercise(name, type) {
  const ex = { id: uid(), name: name.trim(), type, ...defaultsFor(type) };
  change((st) => { st.exercises[ex.id] = ex; });
  return ex;
}

/** Exercises sorted by name. */
export function exerciseList() {
  return Object.values(state.exercises).sort((a, b) => a.name.localeCompare(b.name));
}
