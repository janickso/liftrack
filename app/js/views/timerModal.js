// Timer modal for block holds, repeaters, max hangs and timed holds.
import { change, state } from '../store.js';
import { timerPhases, phaseAt, completedUnits, mmss } from '../calc.js';
import { ding } from '../device.js';
import { esc, openModal } from '../ui.js';

const FIELDS = {
  blockhold: [['prep', 'Preparation (s)'], ['hold', 'Hold, each hand (s)'], ['sw', 'Side switch (s)'], ['rest', 'Rest after rep (s)']],
  repeaters: [['prep', 'Preparation (s)'], ['hang', 'Hang (s)'], ['off', 'Rest between hangs (s)'], ['reps', 'Hangs per set'], ['sets', 'Sets'], ['setBreak', 'Set break (s)']],
  maxhang: [['prep', 'Preparation (s)'], ['hang', 'Hang (s)'], ['rest', 'Rest between hangs (s)'], ['sets', 'Hangs']],
  timedhold: [['prep', 'Preparation (s)'], ['hang', 'Hold (s)'], ['rest', 'Rest (s)'], ['sets', 'Holds']],
};

/** Text before the start: what follows the preparation. */
function upcomingText(phases) {
  return phases[1] ? `${phases[0].sec} s prep, then: ${phases[1].label}` : '';
}

/**
 * Open the timer modal for an exercise.
 * onFinish(units, timerSettings) is called by FINISH (units = completed reps/sets).
 */
export function openTimerModal(ex, onFinish, setTick, onCancel) {
  const t = { ...ex.timer };
  if (ex.type === 'blockhold') t.rest = ex.rest.sec;
  const run = { started: null, pausedAt: null, pausedMs: 0, lastIndex: -1, doneSignaled: false };
  let phases = timerPhases(ex.type, t);
  const elapsed = (now) => (run.started ? ((run.pausedAt ?? now) - run.started - run.pausedMs) / 1000 : 0);
  const label = ex.type === 'blockhold' ? 'FINISH REP' : 'FINISH SET';

  openModal(`<div class="sheet-head"><button data-close>Cancel</button><b>${esc(ex.name)}</b><button data-adjust>Adjust</button></div>
    <button class="timerface" data-face>
      <div class="phase" data-phase>Tap to start</div>
      <div class="count" data-count>${mmss(t.prep)}</div>
      <div class="upcoming" data-up>${esc(upcomingText(phases))}</div>
    </button>
    <div class="adjust hidden" data-form>${FIELDS[ex.type].map(([k, l]) => `<label>${l}<input type="number" inputmode="numeric" min="1" value="${t[k]}" data-k="${k}"></label>`).join('')}
      <button class="btn" data-apply>Save settings</button></div>
    <div class="timer-bottom"><span class="muted small" data-units></span><button class="btn primary" data-finish>${label}</button></div>`,
  (el, close) => {
    const $ = (s) => el.querySelector(s);
    const update = (now = Date.now()) => {
      if (!el.isConnected) { setTick(null); onCancel?.(); return; }
      const e = elapsed(now);
      const pos = phaseAt(phases, e);
      const units = completedUnits(phases, e);
      $('[data-units]').textContent = run.started ? `done: ${units}` : '';
      if (!run.started) return;
      if (pos.done) {
        $('[data-phase]').textContent = 'Done';
        $('[data-count]').textContent = '0:00';
        $('[data-up]').textContent = `tap ${label}`;
        if (!run.doneSignaled) { run.doneSignaled = true; if (!state.settings.muted) ding('done'); }
        el.querySelector('.timerface').className = 'timerface done';
        return;
      }
      const ph = phases[pos.index];
      if (pos.index !== run.lastIndex) {
        if (run.lastIndex >= 0 && !state.settings.muted) ding('phase');
        run.lastIndex = pos.index;
      }
      $('[data-phase]').textContent = ph.label + (run.pausedAt ? ' · paused' : '');
      $('[data-count]').textContent = mmss(Math.ceil(pos.remaining));
      $('[data-up]').textContent = phases[pos.index + 1] ? `upcoming: ${phases[pos.index + 1].label}` : 'upcoming: done';
      el.querySelector('.timerface').className = `timerface ${ph.kind}`;
    };
    setTick(update);
    $('[data-face]').addEventListener('click', () => {
      const now = Date.now();
      if (!run.started) run.started = now;
      else if (run.pausedAt) { run.pausedMs += now - run.pausedAt; run.pausedAt = null; }
      else if (!phaseAt(phases, elapsed(now)).done) run.pausedAt = now;
      update(now);
    });
    $('[data-adjust]').addEventListener('click', () => $('[data-form]').classList.toggle('hidden'));
    $('[data-apply]').addEventListener('click', () => {
      el.querySelectorAll('[data-k]').forEach((i) => { t[i.dataset.k] = Math.max(1, Math.round(+i.value || 1)); });
      change((st) => {
        const live = st.exercises[ex.id];
        const { rest, ...timer } = t;
        live.timer = { ...live.timer, ...timer };
        if (live.type === 'blockhold') live.rest = { ...live.rest, sec: rest };
      });
      phases = timerPhases(ex.type, t);
      run.started = null; run.pausedAt = null; run.pausedMs = 0; run.lastIndex = -1; run.doneSignaled = false;
      $('[data-form]').classList.add('hidden');
      $('[data-phase]').textContent = 'Tap to start';
      $('[data-count]').textContent = mmss(t.prep);
      $('[data-up]').textContent = upcomingText(phases);
    });
    $('[data-finish]').addEventListener('click', () => {
      const units = completedUnits(phases, elapsed(Date.now()));
      close(); setTick(null);
      onFinish(units, t);
    });
    el.querySelector('[data-close]').addEventListener('click', () => { setTick(null); onCancel?.(); });
  });
}
