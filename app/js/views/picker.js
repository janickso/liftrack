// Exercise search: suggestions by name; creates a new exercise (with type) if none matches.
import { icon } from '../icons.js';
import { exerciseList, setCount, createExercise } from '../store.js';
import { TYPES } from '../calc.js';
import { esc, openModal } from '../ui.js';

/** Open the exercise picker; onPick(exercise) is called with the chosen or created one. */
export function pickExercise(onPick, excludeIds = []) {
  openModal(`<div class="sheet-head"><button data-close>Cancel</button><b>Add exercise</b><span></span></div>
    <input class="search" type="search" placeholder="Search by name" data-q autocomplete="off">
    <div class="list picklist" data-results></div>`,
  (el, close) => {
    const q = el.querySelector('[data-q]');
    const results = el.querySelector('[data-results]');
    const show = () => {
      const text = q.value.trim().toLowerCase();
      const found = exerciseList()
        .filter((e) => !excludeIds.includes(e.id) && e.name.toLowerCase().includes(text))
        .sort((a, b) => setCount(b.id) - setCount(a.id))
        .slice(0, 30);
      results.innerHTML = found.map((e) => `<button class="row" data-id="${e.id}"><span>${esc(e.name)}</span><small>${TYPES[e.type]}</small></button>`).join('')
        + (text && !found.some((e) => e.name.toLowerCase() === text)
          ? `<button class="row add" data-new>${icon('add')} Create “${esc(q.value.trim())}”</button>` : '');
      results.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
        close(); onPick(exerciseList().find((e) => e.id === b.dataset.id));
      }));
      results.querySelector('[data-new]')?.addEventListener('click', () => {
        close(); pickType(q.value.trim(), onPick);
      });
    };
    q.addEventListener('input', show);
    show();
    setTimeout(() => q.focus(), 50);
  });
}

/** Ask for the type of a new exercise, then create it. */
function pickType(name, onPick) {
  openModal(`<div class="sheet-head"><button data-close>Cancel</button><b>Type of “${esc(name)}”</b><span></span></div>
    <div class="list">${Object.entries(TYPES).map(([k, v]) => `<button class="row" data-t="${k}">${v}</button>`).join('')}</div>`,
  (el, close) => el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
    close(); onPick(createExercise(name, b.dataset.t));
  })));
}
