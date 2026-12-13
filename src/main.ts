import './style.css';
import { config } from './config';
import { LocalStore, groupBy } from './storage';
import { TaskService, getDeadlineInfo, getTaskGroup, toDateInput } from './taskService';
import { courseColor, escapeHtml, formatShortDate, greeting } from './format';
import { showToast } from './toast';
import { GROUP_LABEL, GROUP_ORDER, PRIORITY_LABEL, PRIORITY_OPTIONS, SORT_OPTIONS } from './types';
import type { FilterStatus, Priority, SortBy, Task, TaskInput, Theme } from './types';

// ---------- State ----------
interface ViewState {
  filter: FilterStatus;
  query: string;
  sortBy: SortBy;
  editingId: string | null;
  justCompletedId: string | null;
}

const service = new TaskService(config.storageKey);
const sortStore = new LocalStore<SortBy>(`${config.storageKey}.sort`, () => 'deadline');
const themeStore = new LocalStore<Theme>('tugasku.theme', () =>
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
);

const state: ViewState = {
  filter: 'semua',
  query: '',
  sortBy: sortStore.load(),
  editingId: null,
  justCompletedId: null,
};

// ---------- DOM ----------
function $<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Elemen ${selector} tidak ditemukan`);
  return el;
}

const form = $<HTMLFormElement>('#task-form');
const titleInput = $<HTMLInputElement>('#title');
const courseInput = $<HTMLInputElement>('#course');
const deadlineInput = $<HTMLInputElement>('#deadline');
const prioritySelect = $<HTMLSelectElement>('#priority');
const descriptionInput = $<HTMLTextAreaElement>('#description');
const formError = $<HTMLParagraphElement>('#form-error');
const submitBtn = $<HTMLButtonElement>('#submit-btn');
const cancelBtn = $<HTMLButtonElement>('#cancel-btn');
const composer = $<HTMLElement>('#composer');
const groupsEl = $<HTMLDivElement>('#task-groups');
const emptyState = $<HTMLDivElement>('#empty-state');
const searchInput = $<HTMLInputElement>('#search');
const sortSelect = $<HTMLSelectElement>('#sort');
const clearDoneBtn = $<HTMLButtonElement>('#clear-done');
const themeToggle = $<HTMLButtonElement>('#theme-toggle');
const filterButtons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');

// ---------- Templates ----------
const ICON_EDIT = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.5 3.5l3 3L7 16H4v-3z" /></svg>';
const ICON_DELETE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" /></svg>';

function taskTemplate(task: Task): string {
  const info = getDeadlineInfo(task);
  const done = task.status === 'selesai';
  const title = escapeHtml(task.title);
  const note = task.description ? `<p class="task-note">${escapeHtml(task.description)}</p>` : '';
  const pop = task.id === state.justCompletedId ? ' just-done' : '';
  return `
    <li class="task${done ? ' is-done' : ''}${pop}" data-id="${task.id}" style="--course: ${courseColor(task.course)}">
      <button type="button" class="check" data-action="toggle" aria-pressed="${done}"
        aria-label="${done ? 'Tandai belum selesai' : 'Tandai selesai'}: ${title}">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 6.8" /></svg>
      </button>
      <div class="task-main">
        <h3 class="task-title">${title}</h3>
        <p class="task-meta">
          <span class="course">${escapeHtml(task.course)}</span>
          <span class="priority priority-${task.priority}">Prioritas ${PRIORITY_LABEL[task.priority].toLowerCase()}</span>
        </p>
        ${note}
      </div>
      <p class="task-due tone-${info.tone}">
        <time datetime="${task.deadline}">${formatShortDate(task.deadline)}</time>
        <span class="due-rel">${info.text}</span>
      </p>
      <div class="task-actions">
        <button type="button" class="icon-btn" data-action="edit" aria-label="Edit ${title}" title="Edit">${ICON_EDIT}</button>
        <button type="button" class="icon-btn danger" data-action="delete" aria-label="Hapus ${title}" title="Hapus">${ICON_DELETE}</button>
      </div>
    </li>`;
}

// ---------- Render ----------
function renderPlanner(): void {
  const now = new Date();
  const stats = service.stats();
  $('#greeting').textContent = `${greeting(now)}!`;
  $('#today-label').textContent = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

  const parts: string[] = [];
  if (stats.belum === 0) {
    parts.push(stats.total === 0 ? 'Belum ada tugas yang dicatat.' : 'Semua tugas sudah selesai.');
  } else {
    parts.push(`${stats.belum} tugas belum selesai`);
    if (stats.terlambat > 0) parts.push(`${stats.terlambat} sudah lewat deadline`);
  }
  $('#summary').textContent = parts.join(', ') + (stats.belum > 0 ? '.' : '');

  const percent = stats.total === 0 ? 0 : Math.round((stats.selesai / stats.total) * 100);
  $('#progress-fill').style.width = `${percent}%`;
  $('#progress-bar').setAttribute('aria-valuenow', String(percent));
  $('#progress-text').textContent = `${percent}% selesai`;

  // Kalender 7 hari ke depan, mulai hari ini
  const todayIso = toDateInput(now);
  const pending = service.getAll('prioritas').filter((task) => task.status === 'belum');
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const iso = toDateInput(date);
    const dayTasks = pending.filter((task) => task.deadline === iso);
    const shown = dayTasks.slice(0, 2);
    const more = dayTasks.length - shown.length;
    const label = `${date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}: ${dayTasks.length} deadline`;
    days.push(`
      <li class="day${iso === todayIso ? ' is-today' : ''}${date.getDay() === 0 ? ' is-sunday' : ''}" aria-label="${label}">
        <span class="day-name">${iso === todayIso ? 'Hari ini' : date.toLocaleDateString('id-ID', { weekday: 'short' })}</span>
        <span class="day-num">${date.getDate()}</span>
        <ul class="day-tasks" aria-hidden="true">
          ${shown.map((t) => `<li style="--course: ${courseColor(t.course)}" title="${escapeHtml(t.title)}">${escapeHtml(t.title)}</li>`).join('')}
          ${more > 0 ? `<li class="day-more">+${more} lagi</li>` : ''}
        </ul>
        ${dayTasks.length > 0 ? `<span class="day-dots" aria-hidden="true">${'<i></i>'.repeat(Math.min(dayTasks.length, 3))}</span>` : ''}
      </li>`);
  }
  $('#week').innerHTML = days.join('');
}

function renderList(): void {
  const tasks = service.filter(state.filter, state.query, state.sortBy);
  const groups = groupBy(tasks, getTaskGroup);
  groupsEl.innerHTML = GROUP_ORDER.filter((key) => groups[key]?.length)
    .map((key) => {
      const items = groups[key] ?? [];
      return `
        <section class="group group-${key}">
          <h3 class="group-title">${GROUP_LABEL[key]} <span class="group-count">${items.length}</span></h3>
          <ul class="task-list">${items.map(taskTemplate).join('')}</ul>
        </section>`;
    })
    .join('');

  const filtered = state.query.trim() !== '' || state.filter !== 'semua';
  emptyState.hidden = tasks.length > 0;
  $('#empty-title').textContent = filtered ? 'Tidak ada tugas yang cocok' : 'Belum ada tugas';
  $('#empty-text').textContent = filtered
    ? 'Ubah kata kunci atau pilih filter lain.'
    : 'Tulis tugas pertamamu di form, nanti muncul di sini dan di kalender 7 hari ke depan.';

  const stats = service.stats();
  const counts: Record<FilterStatus, number> = { semua: stats.total, belum: stats.belum, selesai: stats.selesai };
  document.querySelectorAll<HTMLSpanElement>('[data-count]').forEach((el) => {
    el.textContent = String(counts[el.dataset.count as FilterStatus]);
  });
  clearDoneBtn.hidden = stats.selesai === 0;

  $<HTMLDataListElement>('#course-list').innerHTML = service
    .courses()
    .map((course) => `<option value="${escapeHtml(course)}"></option>`)
    .join('');
}

function render(): void {
  renderPlanner();
  renderList();
  state.justCompletedId = null;
}

// ---------- Form ----------
function showError(message: string): void {
  formError.textContent = message;
  formError.hidden = message === '';
}

function readForm(): TaskInput | null {
  const input: TaskInput = {
    title: titleInput.value.trim(),
    course: courseInput.value.trim(),
    deadline: deadlineInput.value,
    priority: prioritySelect.value as Priority,
    description: descriptionInput.value.trim(),
  };
  const missing: Array<[string, HTMLElement]> = [];
  if (!input.title) missing.push(['judul tugas', titleInput]);
  if (!input.course) missing.push(['mata kuliah', courseInput]);
  if (!input.deadline) missing.push(['deadline', deadlineInput]);
  [titleInput, courseInput, deadlineInput].forEach((el) => el.removeAttribute('aria-invalid'));
  if (missing.length > 0) {
    missing.forEach(([, el]) => el.setAttribute('aria-invalid', 'true'));
    const names = missing.map(([name]) => name);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} dan ${names[names.length - 1]}` : names[0];
    showError(`Isi ${list} dulu.`);
    missing[0][1].focus();
    return null;
  }
  showError('');
  return input;
}

function resetForm(): void {
  state.editingId = null;
  form.reset();
  prioritySelect.value = 'sedang';
  deadlineInput.value = toDateInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  $('#form-title').textContent = 'Tambah tugas';
  submitBtn.textContent = 'Tambah tugas';
  cancelBtn.hidden = true;
  composer.classList.remove('is-editing');
  [titleInput, courseInput, deadlineInput].forEach((el) => el.removeAttribute('aria-invalid'));
  showError('');
}

function startEdit(task: Task): void {
  state.editingId = task.id;
  titleInput.value = task.title;
  courseInput.value = task.course;
  deadlineInput.value = task.deadline;
  prioritySelect.value = task.priority;
  descriptionInput.value = task.description;
  $('#form-title').textContent = 'Edit tugas';
  submitBtn.textContent = 'Simpan perubahan';
  cancelBtn.hidden = false;
  composer.classList.add('is-editing');
  composer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  titleInput.focus({ preventScroll: true });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = readForm();
  if (!input) return;
  if (state.editingId) {
    service.update(state.editingId, input);
    showToast('Perubahan disimpan');
  } else {
    service.add(input);
    showToast('Tugas ditambahkan');
  }
  resetForm();
  render();
});

cancelBtn.addEventListener('click', resetForm);

// ---------- Daftar tugas ----------
groupsEl.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  const id = button?.closest<HTMLLIElement>('.task')?.dataset.id;
  const task = id ? service.getById(id) : undefined;
  if (!button || !task) return;

  switch (button.dataset.action) {
    case 'toggle': {
      const next = task.status === 'selesai' ? 'belum' : 'selesai';
      service.setStatus(task.id, next);
      if (next === 'selesai') state.justCompletedId = task.id;
      break;
    }
    case 'edit':
      startEdit(task);
      return;
    case 'delete': {
      const removed = service.remove(task.id);
      if (state.editingId === task.id) resetForm();
      if (removed) {
        showToast('Tugas dihapus', {
          label: 'Urungkan',
          onClick: () => {
            service.restore(removed);
            render();
          },
        });
      }
      break;
    }
  }
  render();
});

clearDoneBtn.addEventListener('click', () => {
  if (state.editingId && service.getById(state.editingId)?.status === 'selesai') resetForm();
  const removed = service.removeCompleted();
  if (removed.length === 0) return;
  render();
  showToast(`${removed.length} tugas selesai dihapus`, {
    label: 'Urungkan',
    onClick: () => {
      service.restore(...removed);
      render();
    },
  });
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value;
  renderList();
});

sortSelect.addEventListener('change', () => {
  state.sortBy = sortSelect.value as SortBy;
  sortStore.save(state.sortBy);
  renderList();
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    state.filter = button.dataset.filter as FilterStatus;
    filterButtons.forEach((b) => {
      const active = b === button;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderList();
  });
});

// ---------- Tema ----------
function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0f1626' : '#eef1f6');
}

themeToggle.addEventListener('click', () => {
  const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  themeStore.save(next);
  applyTheme(next);
});

// ---------- Inisialisasi ----------
prioritySelect.innerHTML = PRIORITY_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
sortSelect.innerHTML = SORT_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
sortSelect.value = state.sortBy;
$('#app-name').textContent = config.appName;
$('#app-version').textContent = `v${config.appVersion}`;
document.title = `${config.appName} - Daftar Tugas Kuliah`;
applyTheme(themeStore.load());
resetForm();
render();
