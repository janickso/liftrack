// Logic tests (no browser needed): node --test app/tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { warmupRamp, parsePlates, e1rm, timerPhases, phaseAt, completedUnits, computeRecords, setVolume } from '../js/calc.js';
import { parseCSV, exportCSV, importRows } from '../js/csv.js';

const PLATES = parsePlates('20,20,15,10,5,2.5,2.5,1.25,1.25');

test('warm-up ramp matches Janick\'s table (working weight 60)', () => {
  const r = warmupRamp(60, PLATES);
  assert.deepEqual(r.map((x) => x.load), [30, 40, 50, 55, 60]);
  assert.deepEqual(r.map((x) => x.plates.join('+')), ['20+10', '20+20', '20+20+10', '20+20+15', '20+20+15+5']);
  assert.ok(r.every((x) => x.exact));
});

test('estimated 1RM: Epley, only up to 10 reps, never for holds', () => {
  assert.equal(e1rm({ kg: 100, reps: 1 }, 'lift'), 100);
  assert.equal(Math.round(e1rm({ kg: 100, reps: 5 }, 'lift') * 10) / 10, 116.7);
  assert.equal(e1rm({ kg: 100, reps: 11 }, 'lift'), 0);
  assert.equal(e1rm({ kg: 50, reps: 3 }, 'blockhold'), 0);
});

test('bodyweight sets count body weight + added weight', () => {
  assert.equal(setVolume({ kg: 10, reps: 5 }, 'bodyweight', 80), 450);
  assert.equal(setVolume({ kg: 10, reps: 5 }, 'lift', 80), 50);
});

test('block hold sequence: 10 s prep, hold, 15 s switch, hold', () => {
  const p = timerPhases('blockhold', { prep: 10, hold: 5, sw: 15 });
  assert.deepEqual(p.map((x) => x.sec), [10, 5, 15, 5]);
  assert.equal(phaseAt(p, 12).index, 1);
  assert.equal(completedUnits(p, 34), 0);
  assert.equal(completedUnits(p, 35), 1);
  assert.ok(phaseAt(p, 35).done);
});

test('repeaters 7/3 × 6, 2 sets: one unit per completed set', () => {
  const p = timerPhases('repeaters', { prep: 10, hang: 7, off: 3, reps: 6, sets: 2, setBreak: 180 });
  const oneSet = 6 * 7 + 5 * 3;
  assert.equal(completedUnits(p, 10 + oneSet), 1);
  assert.equal(completedUnits(p, 10 + oneSet * 2 + 180), 2);
});

test('records: first set not marked; heavier, more reps, higher 1RM are', () => {
  const S = (id, kg, reps, t) => ({ set: { id, ex: 'a', kg, reps, t }, type: 'lift', bw: 0 });
  const { bySet } = computeRecords([S(1, 60, 5, 1), S(2, 60, 6, 2), S(3, 65, 3, 3), S(4, 60, 4, 4)]);
  assert.equal(bySet.has(1), false);
  assert.deepEqual(bySet.get(2), ['reps', '1rm']);
  assert.ok(bySet.get(3).includes('weight'));
  assert.equal(bySet.has(4), false);
});

test('CSV: HeavySet import, duplicate skip, export → import round trip', () => {
  let n = 0;
  const uid = () => `id${n++}`;
  const csv = `Date,Workout Name,Exercise Name,Reps,Weight (kg),Weight (lb),Notes,Duration
2023-07-28 11:07:25,Gym,Front Squat,6,50.0,110.2,,0
2023-07-28 11:07:27,Gym,Front Squat,6,50.0,110.2,"limit, go 52,5",0
2023-07-29 10:00:00,Climbing,Dips,8,0.0,0.0,,0
`;
  const st = { settings: {}, exercises: {}, workouts: [], sessions: [] };
  const r1 = importRows(st, parseCSV(csv), uid);
  assert.deepEqual([r1.sets, r1.sessions, r1.exercises], [3, 2, 2]);
  const r2 = importRows(st, parseCSV(csv), uid);
  assert.equal(r2.sets, 0);
  assert.equal(r2.skipped, 3);
  const fresh = { settings: {}, exercises: {}, workouts: [], sessions: [] };
  const r3 = importRows(fresh, parseCSV(exportCSV(st)), uid);
  assert.equal(r3.sets, 3);
  assert.equal(fresh.sessions.flatMap((s) => s.sets).find((x) => x.note).note, 'limit, go 52,5');
});
