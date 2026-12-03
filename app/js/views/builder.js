// Workout builder: name, exercises (drag to reorder, delete), add exercise.
import { icon } from '../icons.js';
import { state, change, uid, historyOf, setsOf } from '../store.js';
import { go } from '../app.js';
import { setsText } from '../calc.js';
import { esc, confirmBox } from '../ui.js';
import { pickExercise } from './picker.js';

/** Render the builder. params: {workoutId|null, back?} — draft kept in params while editing. */
export function renderBuilder(root, params) {
  const existing = state.workouts.find((w) => w.id === params.workoutId);
  params.draft = params.draft || { name: existing?.name || '', items: existing ? [...existing.items] : [] };
  const d = params.draft;
  const lastSets = (exId) => {
    const s = historyOf(exId)[0];
    return s ? setsText(setsOf(s, exId)) : '';
  };
  root.innerHTML = `<main class="builder">
    <div class="sheet-head"><button data-cancel>Cancel</button><b>${existing ? 'Edit workout' : 'New workout'}</b><button class="strong" data-save>Save</button></div>
    <label class="form">Workout name<input data-name value="${esc(d.name)}" placeholder="e.g. Kraft"></label>
    <div class="list" data-items>${d.items.map((id, i) => `
      <div class="row builder-row" data-i="${i}">
        <span class="handle" data-handle aria-label="drag">${icon('drag')}</span>
        <div class="grow"><div>${esc(state.exercises[id]?.name)}</div><small class="muted">${esc(lastSets(id)) || 'not done yet'}</small></div>
        <button class="pill danger" data-del="${i}" aria-label="delete">${icon('delete')}</button></div>`).join('')}</div>
    <button class="row add" data-add><span>${icon('add')} Add exercise</span></button>
    ${existing ? '<button class="row danger-text" data-remove>Delete this workout</button>' : ''}
  </main>`;

  const nameInput = root.querySelector('[data-name]');
  nameInput.addEventListener('input', () => { d.name = nameInput.value; });
  root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    d.items.splice(+b.dataset.del, 1); renderBuilder(root, params);
  }));
  root.querySelector('[data-add]').addEventListener('click', () => pickExercise((ex) => {
    d.items.push(ex.id); renderBuilder(root, params);
  }, d.items));
  root.querySelector('[data-cancel]').addEventListener('click', () => go(params.back || 'home', params.backParams));
  root.querySelector('[data-save]').addEventListener('click', () => {
    const name = d.name.trim() || 'Workout';
    change((st) => {
      if (existing) Object.assign(st.workouts.find((w) => w.id === existing.id), { name, items: d.items });
      else st.workouts.push({ id: uid(), name, items: d.items });
      // a running session of this workout gets new exercises added at the end
      const run = st.sessions.find((s) => s.status === 'active' && existing && s.workoutId === existing.id);
      if (run) { run.name = name; for (const id of d.items) if (!run.exOrder.includes(id)) run.exOrder.push(id); }
    });
    go(params.back || 'home', params.backParams);
  });
  root.querySelector('[data-remove]')?.addEventListener('click', async () => {
    if (await confirmBox(`Delete the workout "${existing.name}"? Its past sessions stay in your history.`, 'Delete', true)) {
      change((st) => { st.workouts = st.workouts.filter((w) => w.id !== existing.id); });
      go('home');
    }
  });
  enableDrag(root.querySelector('[data-items]'), (from, to) => {
    const [moved] = d.items.splice(from, 1);
    d.items.splice(to, 0, moved);
    renderBuilder(root, params);
  });
}

/** Drag and drop by the drag handle (pointer events, works with touch). */
function enableDrag(list, onDrop) {
  list.querySelectorAll('[data-handle]').forEach((h) => {
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const row = h.closest('.builder-row');
      const rows = [...list.children];
      const from = rows.indexOf(row);
      const startY = e.clientY;
      const height = row.getBoundingClientRect().height;
      row.classList.add('dragging');
      h.setPointerCapture(e.pointerId);
      let to = from;
      const move = (ev) => {
        const dy = ev.clientY - startY;
        row.style.transform = `translateY(${dy}px)`;
        to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / height)));
      };
      const up = () => {
        h.removeEventListener('pointermove', move);
        h.removeEventListener('pointerup', up);
        h.removeEventListener('pointercancel', up);
        row.classList.remove('dragging');
        row.style.transform = '';
        if (to !== from) onDrop(from, to);
      };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up);
      h.addEventListener('pointercancel', up);
    });
  });
}
