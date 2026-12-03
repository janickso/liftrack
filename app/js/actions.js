// Changes to sessions and sets (used by several views).
import { state, change, uid, activeSession, bwOf } from './store.js';

/**
 * Start a session from a workout (or an empty one). The free timer's time carries over.
 * Returns the new session.
 */
export function startSession(workoutId) {
  const w = state.workouts.find((x) => x.id === workoutId);
  const now = Date.now();
  const sess = {
    id: uid(), workoutId: w?.id ?? null, name: w?.name ?? 'Empty workout', start: now, end: null,
    status: 'active', bw: state.settings.bw ?? null, exOrder: w ? [...w.items] : [], notes: {}, sets: [],
    timer: { start: state.freeTimer?.start ?? now, pausedAt: null, pausedMs: 0 }, current: 0, rest: null,
  };
  change((st) => { st.sessions.push(sess); st.freeTimer = null; });
  return sess;
}

/** Live session object by id (after undo the objects are new, so always look up). */
export function sessionById(id) {
  return state.sessions.find((s) => s.id === id);
}

/** "Pause and exit": keep the session unfinished, pause its timer. */
export function exitSession() {
  const s = activeSession();
  if (!s) return;
  change(() => { if (!s.timer.pausedAt) s.timer.pausedAt = Date.now(); s.rest = null; });
}

/** Re-enter a paused session: resume its timer. */
export function resumeSession(s) {
  change(() => {
    if (s.timer.pausedAt) { s.timer.pausedMs += Date.now() - s.timer.pausedAt; s.timer.pausedAt = null; }
  });
}

/** Finish a session: it becomes part of the history. Empty sessions are dropped. */
export function finishSession(id) {
  change((st) => {
    const s = st.sessions.find((x) => x.id === id);
    if (!s) return;
    if (!s.sets.length) { st.sessions = st.sessions.filter((x) => x.id !== id); return; }
    s.status = 'done';
    if (!s.end || !s.dateChanged) s.end = Math.max(Date.now(), ...s.sets.map((x) => x.t));
    if (s.dateChanged) s.end = Math.max(s.end, ...s.sets.map((x) => x.t));
    delete s.rest;
  });
}

/** Log a set (or replace set number `index` if it exists). */
export function logSet(sessId, exId, { kg, reps, dur = 0, note = '' }, index = null) {
  change((st) => {
    const s = st.sessions.find((x) => x.id === sessId);
    const own = s.sets.filter((x) => x.ex === exId).sort((a, b) => a.t - b.t);
    if (index !== null && own[index]) {
      Object.assign(own[index], { kg, reps, dur, note: note || own[index].note });
    } else {
      const t = s.dateChanged ? Math.max(s.start, ...s.sets.map((x) => x.t)) + 60000 : Date.now();
      s.sets.push({ id: uid(), ex: exId, t, kg, reps, dur, note });
      if (!s.exOrder.includes(exId)) s.exOrder.push(exId);
      if (s.bw == null && state.settings.bw != null) s.bw = state.settings.bw;
    }
  });
}

/** Delete a whole session with all its sets. */
export function deleteSession(id) {
  change((st) => { st.sessions = st.sessions.filter((x) => x.id !== id); });
}

/** Delete one set by id (any session). */
export function deleteSet(setId) {
  change((st) => { for (const s of st.sessions) s.sets = s.sets.filter((x) => x.id !== setId); });
}

/** Delete all sets of an exercise in a session. */
export function deleteExerciseSets(sessId, exId) {
  change((st) => {
    const s = st.sessions.find((x) => x.id === sessId);
    s.sets = s.sets.filter((x) => x.ex !== exId);
    s.exOrder = s.exOrder.filter((x) => x !== exId);
  });
}

/**
 * Move a session to a new start date/time (backlog). All sets move by the same amount,
 * keeping their order. Future dates are refused (returns false).
 */
export function moveSession(sessId, newStart) {
  if (newStart > Date.now()) return false;
  change((st) => {
    const s = st.sessions.find((x) => x.id === sessId);
    const delta = newStart - s.start;
    const dur = (s.end ?? Date.now()) - s.start;
    s.start = newStart;
    s.end = newStart + dur;
    for (const set of s.sets) set.t += delta;
    s.dateChanged = true;
  });
  return true;
}

/** Body weight for a session, falling back to the setting. */
export { bwOf };
