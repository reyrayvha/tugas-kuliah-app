import './style.css';
import { config } from './config';
import { TaskService, getDeadlineInfo } from './taskService';
import { PRIORITY_LABEL, PRIORITY_OPTIONS, STATUS_LABEL } from './types';
import type { FilterStatus, Priority, Task, TaskInput } from './types';

const service = new TaskService(config.storageKey);
let editingId: string | null = null;
let activeFilter: FilterStatus = 'semua';
let searchQuery = '';

// Helper generik untuk mengambil elemen DOM dengan tipe yang tepat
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
const formTitle = $<HTMLHeadingElement>('#form-title');
const formError = $<HTMLParagraphElement>('#form-error');
const submitBtn = $<HTMLButtonElement>('#submit-btn');
const cancelBtn = $<HTMLButtonElement>('#cancel-btn');
const list = $<HTMLUListElement>('#task-list');
const emptyState = $<HTMLDivElement>('#empty-state');
const courseList = $<HTMLDataListElement>('#course-list');
const searchInput = $<HTMLInputElement>('#search');
const clearDoneBtn = $<HTMLButtonElement>('#clear-done');
const filterButtons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(value: string): string {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function taskTemplate(task: Task): string {
  const info = getDeadlineInfo(task);
  const done: boolean = task.status === 'selesai';
  const note = task.description ? `<p class="task-note">${escapeHtml(task.description)}</p>` : '';
  return `
    <li class="task ${done ? 'is-done' : ''}" data-id="${task.id}">
      <button class="check" data-action="toggle" aria-pressed="${done}"
        aria-label="Tandai ${done ? 'belum selesai' : 'selesai'}: ${escapeHtml(task.title)}">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 6.8" /></svg>
      </button>
      <div class="task-body">
        <div class="task-top">
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
          <span class="badge status-${task.status}">${STATUS_LABEL[task.status]}</span>
        </div>
        <p class="task-meta">
          <span class="course">${escapeHtml(task.course)}</span>
          <span class="priority priority-${task.priority}">Prioritas ${PRIORITY_LABEL[task.priority]}</span>
        </p>
        ${note}
        <p class="task-deadline tone-${info.tone}">
          <time datetime="${task.deadline}">${formatDate(task.deadline)}</time> · ${info.text}
        </p>
      </div>
      <div class="task-actions">
        <button class="icon-btn" data-action="edit" aria-label="Edit tugas ${escapeHtml(task.title)}" title="Edit">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.5 3.5l3 3L7 16H4v-3z" /></svg>
        </button>
        <button class="icon-btn danger" data-action="delete" aria-label="Hapus tugas ${escapeHtml(task.title)}" title="Hapus">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" /></svg>
        </button>
      </div>
    </li>`;
}

function getVisibleTasks(): Task[] {
  return service.filter(activeFilter, searchQuery);
}

function renderStats(): void {
  const stats = service.stats();
  $('#stat-total').textContent = String(stats.total);
  $('#stat-belum').textContent = String(stats.belum);
  $('#stat-selesai').textContent = String(stats.selesai);
  $('#stat-terlambat').textContent = String(stats.terlambat);

  const counts: Record<FilterStatus, number> = { semua: stats.total, belum: stats.belum, selesai: stats.selesai };
  clearDoneBtn.hidden = stats.selesai === 0;
  document.querySelectorAll<HTMLSpanElement>('[data-count]').forEach((el) => {
    el.textContent = String(counts[el.dataset.count as FilterStatus]);
  });
}

function renderEmptyState(): void {
  const filtered = searchQuery.trim() !== '' || activeFilter !== 'semua';
  $('#empty-title').textContent = filtered ? 'Tidak ada tugas yang cocok' : 'Belum ada tugas di sini';
  $('#empty-text').textContent = filtered
    ? 'Coba ubah kata kunci atau pilih filter lain.'
    : 'Tambahkan tugas pertama lewat form di samping.';
}

function renderCourseSuggestions(): void {
  const courses: string[] = [...new Set(service.getAll().map((task) => task.course))];
  courseList.innerHTML = courses.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');
}

function render(): void {
  const tasks = getVisibleTasks();
  list.innerHTML = tasks.map(taskTemplate).join('');
  emptyState.hidden = tasks.length > 0;
  renderEmptyState();
  renderStats();
  renderCourseSuggestions();
}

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
  if (!input.title) return (showError('Judul tugas wajib diisi.'), titleInput.focus(), null);
  if (!input.course) return (showError('Mata kuliah wajib diisi.'), courseInput.focus(), null);
  if (!input.deadline) return (showError('Deadline wajib diisi.'), deadlineInput.focus(), null);
  showError('');
  return input;
}

function resetForm(): void {
  editingId = null;
  form.reset();
  prioritySelect.value = 'sedang';
  formTitle.textContent = 'Tambah Tugas';
  submitBtn.textContent = 'Tambah Tugas';
  cancelBtn.hidden = true;
  form.closest('.form-panel')?.classList.remove('is-editing');
  showError('');
}

function startEdit(task: Task): void {
  editingId = task.id;
  titleInput.value = task.title;
  courseInput.value = task.course;
  deadlineInput.value = task.deadline;
  prioritySelect.value = task.priority;
  descriptionInput.value = task.description;
  formTitle.textContent = 'Edit Tugas';
  submitBtn.textContent = 'Simpan Perubahan';
  cancelBtn.hidden = false;
  form.closest('.form-panel')?.classList.add('is-editing');
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  titleInput.focus({ preventScroll: true });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = readForm();
  if (!input) return;
  if (editingId) {
    service.update(editingId, input);
  } else {
    service.add(input);
  }
  resetForm();
  render();
});

cancelBtn.addEventListener('click', resetForm);

list.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  const item = button?.closest<HTMLLIElement>('.task');
  if (!button || !item?.dataset.id) return;
  const task = service.getById(item.dataset.id);
  if (!task) return;

  switch (button.dataset.action) {
    case 'toggle':
      service.setStatus(task.id, task.status === 'selesai' ? 'belum' : 'selesai');
      break;
    case 'edit':
      startEdit(task);
      return;
    case 'delete':
      if (!confirm(`Hapus tugas "${task.title}"?`)) return;
      service.remove(task.id);
      if (editingId === task.id) resetForm();
      break;
  }
  render();
});

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value;
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter as FilterStatus;
    filterButtons.forEach((b) => {
      const active = b === button;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    render();
  });
});

clearDoneBtn.addEventListener('click', () => {
  const { selesai } = service.stats();
  if (selesai === 0 || !confirm(`Hapus ${selesai} tugas yang sudah selesai?`)) return;
  if (editingId && service.getById(editingId)?.status === 'selesai') resetForm();
  service.removeCompleted();
  render();
});

// Inisialisasi
prioritySelect.innerHTML = PRIORITY_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
$('#app-name').textContent = config.appName;
$('#app-version').textContent = `v${config.appVersion}`;
document.title = `${config.appName} - Daftar Tugas Kuliah`;
resetForm();
render();
