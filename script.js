
let tasks = load();
let filter = 'all';

const $ = s => document.querySelector(s);
const input    = $('#input');
const priority = $('#priority');
const addBtn   = $('#addBtn');
const listEl   = $('#list');
const emptyEl  = $('#empty');
const emptyTxt = $('#emptyText');
const summary  = $('#summary');
const ringFill = $('#ringFill');
const ringPct  = $('#ringPct');

const RING_LEN = 2 * Math.PI * 19; 


$('#date').textContent = new Date().toLocaleDateString('en-IN', {
  weekday: 'long', day: 'numeric', month: 'long'
});


function load() {
  try { return JSON.parse(localStorage.getItem('todo_tasks')) || []; }
  catch { return []; }
}
function save() {
  try { localStorage.setItem('todo_tasks', JSON.stringify(tasks)); } catch {}
}


function addTask() {
  const text = input.value.trim();
  if (!text) { input.focus(); return; }
  tasks.unshift({ id: Date.now(), text, done: false, prio: priority.value });
  input.value = '';
  save(); render();
  toast('Task added');
}

function toggle(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; save(); render(); }
}

function remove(id, el) {
  el.classList.add('removing');
  setTimeout(() => {
    tasks = tasks.filter(t => t.id !== id);
    save(); render();
  }, 200);
}

function edit(id, newText) {
  const t = tasks.find(t => t.id === id);
  if (t) {
    const v = newText.trim();
    if (v) t.text = v;
    save(); render();
  }
}

function clearDone() {
  const had = tasks.some(t => t.done);
  tasks = tasks.filter(t => !t.done);
  save(); render();
  if (had) toast('Completed tasks cleared');
}

function visible() {
  if (filter === 'active')    return tasks.filter(t => !t.done);
  if (filter === 'completed') return tasks.filter(t => t.done);
  return tasks;
}

function render() {
  const list = visible();
  listEl.innerHTML = '';

  
  if (list.length === 0) {
    emptyEl.hidden = false;
    emptyTxt.textContent =
      tasks.length === 0 ? 'Nothing here yet. Add a task to get started!'
      : filter === 'active' ? 'No active tasks — you’re all caught up! 🎉'
      : 'No completed tasks yet.';
  } else {
    emptyEl.hidden = true;
  }

  list.forEach(t => {
    const li = document.createElement('li');
    li.className = 'task' + (t.done ? ' done' : '');
    li.dataset.id = t.id;
    li.dataset.prio = t.prio;
    li.draggable = true;
    li.innerHTML = `
      <div class="check" role="checkbox" aria-checked="${t.done}" tabindex="0">
        <svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>
      </div>
      <span class="task__text">${escapeHtml(t.text)}</span>
      <div class="task__actions">
        <button class="icon-btn edit" aria-label="Edit task">
          <svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
        </button>
        <button class="icon-btn del" aria-label="Delete task">
          <svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </button>
      </div>`;
    listEl.appendChild(li);
  });

  updateProgress();
}

function updateProgress() {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  ringFill.style.strokeDasharray = RING_LEN;
  ringFill.style.strokeDashoffset = RING_LEN * (1 - pct / 100);
  ringPct.textContent = pct + '%';

  if (total === 0) summary.textContent = 'No tasks yet — add your first one below.';
  else if (done === total) summary.textContent = `All ${total} done. Great work! ✅`;
  else summary.textContent = `${done} of ${total} completed · ${total - done} left to do`;
}

function startEdit(li, id) {
  const span = li.querySelector('.task__text');
  if (!span) return;
  const current = tasks.find(t => t.id === id)?.text || '';
  const field = document.createElement('input');
  field.className = 'task__edit';
  field.value = current;
  field.maxLength = 120;
  span.replaceWith(field);
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);

  const commit = () => edit(id, field.value);
  field.addEventListener('keydown', e => {
    if (e.key === 'Enter') field.blur();
    if (e.key === 'Escape') render();
  });
  field.addEventListener('blur', commit);
}


function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}


addBtn.addEventListener('click', addTask);
input.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });


listEl.addEventListener('click', e => {
  const li = e.target.closest('.task');
  if (!li) return;
  const id = Number(li.dataset.id);
  if (e.target.closest('.check'))      toggle(id);
  else if (e.target.closest('.del'))   remove(id, li);
  else if (e.target.closest('.edit'))  startEdit(li, id);
});
listEl.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('check')) {
    e.preventDefault();
    toggle(Number(e.target.closest('.task').dataset.id));
  }
});


listEl.addEventListener('dblclick', e => {
  const li = e.target.closest('.task');
  if (li && e.target.classList.contains('task__text')) startEdit(li, Number(li.dataset.id));
});


$('#filters').addEventListener('click', e => {
  const btn = e.target.closest('.filter');
  if (!btn) return;
  filter = btn.dataset.filter;
  document.querySelectorAll('.filter').forEach(f => f.classList.toggle('active', f === btn));
  render();
});

$('#clearDone').addEventListener('click', clearDone);


let dragId = null;
listEl.addEventListener('dragstart', e => {
  const li = e.target.closest('.task');
  if (!li) return;
  dragId = Number(li.dataset.id);
  li.classList.add('dragging');
});
listEl.addEventListener('dragend', e => {
  const li = e.target.closest('.task');
  if (li) li.classList.remove('dragging');
  dragId = null;
});
listEl.addEventListener('dragover', e => {
  e.preventDefault();
  const after = getDragAfter(e.clientY);
  const dragging = listEl.querySelector('.dragging');
  if (!dragging) return;
  if (after == null) listEl.appendChild(dragging);
  else listEl.insertBefore(dragging, after);
});
listEl.addEventListener('drop', () => {
 
  const ids = [...listEl.querySelectorAll('.task')].map(li => Number(li.dataset.id));
  tasks.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  save();
});
function getDragAfter(y) {
  const els = [...listEl.querySelectorAll('.task:not(.dragging)')];
  return els.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) return { offset, element: child };
    return closest;
  }, { offset: -Infinity }).element;
}


render();
input.focus();
