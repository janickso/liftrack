// Home: workouts, running workout, empty workout, create, records, free timer, settings.
import { icon } from '../icons.js';
import { state, save, activeSession } from '../store.js';
import { go } from '../app.js';
import { startSession, resumeSession } from '../actions.js';
import { esc, confirmBox } from '../ui.js';

/** Render the Home screen. */
export function renderHome(root) {
  const running = activeSession();
  const free = state.freeTimer;
  root.innerHTML = `
  <main class="home">
    <div class="logo">lift<b>rack</b></div>
    <h2>Select workout</h2>
    <div class="list">
      ${running ? `<button class="row running" data-resume><span>${icon('play')} ${esc(running.name)}</span><small>unfinished · tap to continue</small></button>` : ''}
      ${state.workouts.map((w) => `
        <div class="row"><button class="row-main" data-preview="${w.id}">${esc(w.name)}</button>
        <button class="pill" data-edit="${w.id}">Edit</button></div>`).join('')}
      <button class="row" data-empty><span>Empty workout</span><small>add exercises as you go</small></button>
      <button class="row add" data-create><span>${icon('add')} Create a workout</span></button>
      <button class="row" data-records><span>${icon('trophy')} Records</span></button>
    </div>
    <div class="home-bottom">
      <button class="freetimer" data-timerbar data-free>
        ${free ? '<span data-total>0:00</span><b data-30>30</b><small>tap to stop</small>' : `${icon('timer')}<small>start timer</small>`}
      </button>
      <button class="gear" data-settings aria-label="settings">${icon('settings')}</button>
    </div>
  </main>`;

  const startOrBlock = startWorkout;
  root.querySelector('[data-resume]')?.addEventListener('click', () => { resumeSession(running); go('training'); });
  root.querySelectorAll('[data-preview]').forEach((b) => b.addEventListener('click', () => go('preview', { workoutId: b.dataset.preview })));
  root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => go('builder', { workoutId: b.dataset.edit })));
  root.querySelector('[data-empty]').addEventListener('click', () => startOrBlock(null));
  root.querySelector('[data-create]').addEventListener('click', () => go('builder', { workoutId: null }));
  root.querySelector('[data-records]').addEventListener('click', () => go('records'));
  root.querySelector('[data-settings]').addEventListener('click', () => go('settings'));
  root.querySelector('[data-free]').addEventListener('click', () => {
    state.freeTimer = state.freeTimer ? null : { start: Date.now(), pausedAt: null, pausedMs: 0 };
    save();
    renderHome(root);
  });
}


/** Start a workout (or empty one); if another one is unfinished, offer to continue that one. */
export async function startWorkout(workoutId) {
  const running = activeSession();
  if (running) {
    const ok = await confirmBox(`"${running.name}" is still unfinished. Continue it first?`, 'Continue');
    if (ok) { resumeSession(running); go('training'); }
    return;
  }
  startSession(workoutId);
  go('training');
}
