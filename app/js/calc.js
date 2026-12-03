// Pure calculations: no DOM, no storage. Testable in Node.

export const TYPES = {
  lift: 'Weight lift',
  bodyweight: 'Bodyweight (+ added)',
  blocklift: 'Block lift',
  blockhold: 'Block hold',
  repeaters: 'Repeaters',
  maxhang: 'Max hang',
  timedhold: 'Timed hold',
};

/** Types that are driven by the timer modal. */
export const TIMER_TYPES = ['blockhold', 'repeaters', 'maxhang', 'timedhold'];

/** Types that never show an estimated 1RM. */
const HOLD_TYPES = ['blockhold', 'repeaters', 'maxhang', 'timedhold'];

/** Default rest timer and timer-modal settings per exercise type. */
export function defaultsFor(type) {
  const rest = { on: false, sec: 90 };
  let timer = null;
  if (type === 'blocklift') rest.on = true;
  if (type === 'blockhold') { rest.on = true; rest.sec = 80; timer = { prep: 10, hold: 5, sw: 15 }; }
  if (type === 'repeaters') timer = { prep: 10, hang: 7, off: 3, reps: 6, sets: 1, setBreak: 180 };
  if (type === 'maxhang') timer = { prep: 10, hang: 10, rest: 150, sets: 1 };
  if (type === 'timedhold') timer = { prep: 10, hang: 30, rest: 60, sets: 1 };
  return { rest, timer };
}

/** Load of one rep: weight, plus body weight for bodyweight exercises. */
export function repLoad(set, type, bodyWeight) {
  return type === 'bodyweight' ? (bodyWeight || 0) + set.kg : set.kg;
}

/** Amount lifted by one set: reps × load. */
export function setVolume(set, type, bodyWeight) {
  return set.reps * repLoad(set, type, bodyWeight);
}

/** Estimated 1RM (Epley), only for sets with 1–10 reps and non-hold types; else 0. */
export function e1rm(set, type, bodyWeight) {
  if (HOLD_TYPES.includes(type) || set.reps <= 0 || set.reps > 10) return 0;
  const load = repLoad(set, type, bodyWeight);
  return set.reps === 1 ? load : load * (1 + set.reps / 30);
}

/** Stats of a list of sets of one exercise: volume, best e1RM, max weight, sets, reps. */
export function exerciseStats(sets, type, bodyWeight) {
  let volume = 0, best = 0, maxKg = 0, reps = 0;
  for (const s of sets) {
    volume += setVolume(s, type, bodyWeight);
    best = Math.max(best, e1rm(s, type, bodyWeight));
    maxKg = Math.max(maxKg, s.kg);
    reps += s.reps;
  }
  return { volume, e1rm: best, maxKg, sets: sets.length, reps };
}

/**
 * Personal records over the whole history.
 * entries: [{set, type, bw}] in chronological order (any exercise mix).
 * Returns {bySet: Map(setId → ['weight'|'reps'|'1rm']), byExercise: Map(exId → summary)}.
 * The first set ever of an exercise is not marked (nothing to beat yet).
 */
export function computeRecords(entries) {
  const bySet = new Map();
  const byExercise = new Map();
  for (const { set, type, bw } of entries) {
    let r = byExercise.get(set.ex);
    if (!r) {
      r = { maxKg: -Infinity, maxKgT: 0, maxE1: 0, maxE1T: 0, repsAt: new Map(), lastRecordT: 0, count: 0 };
      byExercise.set(set.ex, r);
    }
    const kinds = [];
    const est = e1rm(set, type, bw);
    if (r.count > 0) {
      if (set.kg > r.maxKg) kinds.push('weight');
      // more reps than ever at this weight or heavier (only if this weight was done before)
      let bestRepsHeavier = -1;
      for (const [kg, reps] of r.repsAt) if (kg >= set.kg) bestRepsHeavier = Math.max(bestRepsHeavier, reps);
      if (r.repsAt.has(set.kg) && set.reps > bestRepsHeavier) kinds.push('reps');
      if (est > 0 && r.maxE1 > 0 && est > r.maxE1) kinds.push('1rm');
    }
    if (set.kg > r.maxKg) { r.maxKg = set.kg; r.maxKgT = set.t; }
    if (est > r.maxE1) { r.maxE1 = est; r.maxE1T = set.t; }
    r.repsAt.set(set.kg, Math.max(r.repsAt.get(set.kg) ?? 0, set.reps));
    r.count += 1;
    if (kinds.length) { bySet.set(set.id, kinds); r.lastRecordT = set.t; }
  }
  return { bySet, byExercise };
}

/** Round to the nearest 2.5 kg. */
export function round25(kg) {
  return Math.round(kg / 2.5) * 2.5;
}

/** Parse a plate inventory string like "20,20,15,10,5" into a sorted list (largest first). */
export function parsePlates(text) {
  return String(text || '')
    .split(/[,\s]+/).map(Number).filter((n) => n > 0)
    .sort((a, b) => b - a);
}

/**
 * Plate combination for a total load (greedy, each plate used at most once).
 * Returns {plates: [..], exact: bool}.
 */
export function plateCombo(load, inventory) {
  let rest = load;
  const used = [];
  for (const p of inventory) {
    if (p <= rest + 1e-9) { used.push(p); rest -= p; }
  }
  return { plates: used, exact: Math.abs(rest) < 1e-9 };
}

/** Janick's warm-up ramp table. */
export const RAMP = [
  { pct: 0.5, reps: '8', rest: '30–60 s', label: 'Warm-up' },
  { pct: 0.67, reps: '5', rest: '~1 min', label: 'Ramp 1' },
  { pct: 0.83, reps: '5', rest: '1–2 min', label: 'Ramp 2' },
  { pct: 0.92, reps: '5', rest: '3 min', label: 'Ramp 3' },
  { pct: 1, reps: 'work', rest: '3–5 min', label: 'Working sets' },
];

/** Warm-up ramp rows for a working weight: load rounded to 2.5 kg plus plate combination. */
export function warmupRamp(workKg, inventory) {
  return RAMP.map((row) => {
    const load = row.pct === 1 ? workKg : round25(workKg * row.pct);
    return { ...row, load, ...plateCombo(load, inventory) };
  });
}

/**
 * Phases of the timer modal for an exercise type and its timer settings.
 * Each phase: {kind: 'prep'|'hold'|'switch'|'hang'|'off'|'rest'|'setBreak', label, sec, endsSet?}
 * endsSet marks the phase whose end completes one set (or one rep for block holds).
 */
export function timerPhases(type, t) {
  const p = [{ kind: 'prep', label: 'Get ready', sec: t.prep }];
  if (type === 'blockhold') {
    p.push({ kind: 'hold', label: 'Hold – hand 1', sec: t.hold });
    p.push({ kind: 'switch', label: 'Switch sides', sec: t.sw });
    p.push({ kind: 'hold', label: 'Hold – hand 2', sec: t.hold, endsSet: true });
    return p;
  }
  if (type === 'repeaters') {
    for (let s = 0; s < t.sets; s++) {
      for (let r = 0; r < t.reps; r++) {
        const last = r === t.reps - 1;
        p.push({ kind: 'hang', label: `Hang ${r + 1}/${t.reps}` + (t.sets > 1 ? ` · set ${s + 1}` : ''), sec: t.hang, endsSet: last });
        if (!last) p.push({ kind: 'off', label: 'Rest', sec: t.off });
      }
      if (s < t.sets - 1) p.push({ kind: 'setBreak', label: 'Set break', sec: t.setBreak });
    }
    return p;
  }
  // maxhang, timedhold: hang → rest, × sets
  for (let s = 0; s < t.sets; s++) {
    p.push({ kind: 'hang', label: `Hang` + (t.sets > 1 ? ` ${s + 1}/${t.sets}` : ''), sec: t.hang, endsSet: true });
    if (s < t.sets - 1) p.push({ kind: 'rest', label: 'Rest', sec: t.rest });
  }
  return p;
}

/** Where the timer is after `elapsed` seconds: {index, remaining, done}. */
export function phaseAt(phases, elapsed) {
  let acc = 0;
  for (let i = 0; i < phases.length; i++) {
    acc += phases[i].sec;
    if (elapsed < acc) return { index: i, remaining: acc - elapsed, done: false };
  }
  return { index: phases.length, remaining: 0, done: true };
}

/** Number of completed "endsSet" phases after `elapsed` seconds. */
export function completedUnits(phases, elapsed) {
  let acc = 0, n = 0;
  for (const ph of phases) {
    acc += ph.sec;
    if (elapsed >= acc && ph.endsSet) n++;
  }
  return n;
}

/** Format seconds as m:ss. */
export function mmss(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Format a number without trailing zeros, with up to 2 decimals. */
export function num(n) {
  return String(Math.round(n * 100) / 100);
}

/** Short text of sets: "60×8, 80×6" (holds: "60×4 @7s"). */
export function setsText(sets) {
  return sets.map((s) => `${num(s.kg)}×${num(s.reps)}` + (s.dur ? ` @${s.dur}s` : '')).join(', ');
}
