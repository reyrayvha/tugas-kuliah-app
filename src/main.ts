import './style.css';
import { config } from './config';
import { LocalStore } from './storage';
import { TaskService, daysFromToday, getDeadlineInfo, toDateInput } from './taskService';
import { buildSections } from './sections';
import { courseColor, escapeHtml, formatShortDate } from './format';
import { showToast } from './toast';
import { PRIORITY_LABEL, PRIORITY_OPTIONS, SORT_OPTIONS } from './types';
import type { FilterStatus, Priority, SortBy, Task, TaskInput, TaskSection, Theme } from './types';

// ---------- State ----------
interface ViewState {
  filter: FilterStatus;
  course: string | null;
  query: string;
  groupBy: SortBy;
  showDone: boolean;
  editingId: string | null;
  justCompletedId: string | null;
}

const service = new TaskService(config.storageKey);
const groupStore = new LocalStore<SortBy>(`${config.storageKey}.sort`, () => 'deadline');
const themeStore = new LocalStore<Theme>('tugasku.theme', () =>
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
);

const state: ViewState = {
  filter: 'semua',
  course: null,
  query: '',
  groupBy: groupStore.load(),
  showDone: false,
  editingId: null,
  justCompletedId: null,
};

const VIEW_LABEL: Record<FilterStatus, string> = {
  semua: 'Semua tugas',
  belum: 'Belum selesai',
  selesai: 'Selesai',
};

// ---------- DOM ----------
function $<T extends HTMLElement>(selector: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Elemen ${selector} tidak ditemukan`);
  return el;
}

const addForm = $<HTMLFormElement>('#add-form');
const addTitle = $<HTMLInputElement>('#add-title');
const editDialog = $<HTMLDialogElement>('#edit-dialog');
const editForm = $<HTMLFormElement>('#edit-form');
const sectionsEl = $<HTMLDivElement>('#sections');
const searchInput = $<HTMLInputElement>('#search');
const sortSelect = $<HTMLSelectElement>('#sort');
const themeToggle = $<HTMLButtonElement>('#theme-toggle');

// ---------- Form tugas (dipakai form tambah & dialog edit) ----------
function detailFieldsTemplate(): string {
  const options = PRIORITY_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
  return `
    <div class="fields">
      <label class="field field-course">
        <span>Mata kuliah</span>
        <input name="course" type="text" maxlength="80" placeholder="Contoh: Basis Data" autocomplete="off" />
      </label>
      <label class="field">
        <span>Deadline</span>
        <input name="deadline" type="date" />
      </label>
      <label class="field">
        <span>Prioritas</span>
        <select name="priority">${options}</select>
      </label>
      <label class="field field-note">
        <span>Catatan <em>opsional</em></span>
        <textarea name="description" rows="2" maxlength="500" placeholder="Detail tugas atau link pengumpulan"></textarea>
      </label>
    </div>
    <p class="form-error" role="alert" hidden></p>`;
}

type FieldName = keyof TaskInput;
type FieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function getField(form: HTMLFormElement, name: FieldName): FieldElement {
  return form.elements.namedItem(name) as FieldElement;
}

function setFormError(form: HTMLFormElement, message: string): void {
  const error = $<HTMLParagraphElement>('.form-error', form);
  error.textContent = message;
  error.hidden = message === '';
}

function readTaskForm(form: HTMLFormElement): TaskInput | null {
  const input: TaskInput = {
    title: getField(form, 'title').value.trim(),
    course: getField(form, 'course').value.trim(),
    deadline: getField(form, 'deadline').value,
    priority: getField(form, 'priority').value as Priority,
    description: getField(form, 'description').value.trim(),
  };
  const required: Array<[FieldName, string]> = [
    ['title', 'judul tugas'],
    ['course', 'mata kuliah'],
    ['deadline', 'deadline'],
  ];
  const missing = required.filter(([name]) => input[name] === '');
  required.forEach(([name]) => getField(form, name).removeAttribute('aria-invalid'));
  if (missing.length > 0) {
    missing.forEach(([name]) => getField(form, name).setAttribute('aria-invalid', 'true'));
    const names = missing.map(([, label]) => label);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} dan ${names[names.length - 1]}` : names[0];
    setFormError(form, `Isi ${list} dulu.`);
    getField(form, missing[0][0]).focus();
    return null;
  }
  setFormError(form, '');
  return input;
}

function fillTaskForm(form: HTMLFormElement, values: TaskInput): void {
  (Object.keys(values) as FieldName[]).forEach((name) => {
    getField(form, name).value = values[name];
    getField(form, name).removeAttribute('aria-invalid');
  });
  setFormError(form, '');
}

function defaultDeadline(): string {
  return toDateInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
}

// ---------- Template ----------
const ICON_EDIT = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.5 3.5l3 3L7 16H4v-3z" /></svg>';
const ICON_DELETE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" /></svg>';
const ICON_FLAG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 14V2.5M3.5 3h8l-1.8 3 1.8 3h-8" /></svg>';
const ICON_CHEVRON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" /></svg>';

function taskTemplate(task: Task, section: TaskSection): string {
  const done = task.status === 'selesai';
  const title = escapeHtml(task.title);
  const info = getDeadlineInfo(task);
  const meta: string[] = [];

  if (state.groupBy !== 'matkul' || done) {
    meta.push(`<span class="meta-course"><i style="--dot: ${courseColor(task.course)}"></i>${escapeHtml(task.course)}</span>`);
  }
  if (!done && task.priority !== 'rendah' && state.groupBy !== 'prioritas') {
    meta.push(`<span class="meta-flag flag-${task.priority}">${ICON_FLAG}${PRIORITY_LABEL[task.priority]}</span>`);
  }
  if (section.tone === 'late') {
    meta.push(`<span class="meta-due is-late">${formatShortDate(task.deadline)}, terlambat ${Math.abs(daysFromToday(task.deadline))} hari</span>`);
  } else if (state.groupBy !== 'deadline' || done) {
    meta.push(`<span class="meta-due tone-${info.tone}">${done ? formatShortDate(task.deadline) : `${formatShortDate(task.deadline)}, ${info.text.toLowerCase()}`}</span>`);
  }

  const note = task.description ? `<p class="task-note">${escapeHtml(task.description)}</p>` : '';
  const classes = ['task', `prio-${task.priority}`, done ? 'is-done' : '', task.id === state.justCompletedId ? 'just-done' : '']
    .filter(Boolean)
    .join(' ');

  return `
    <li class="${classes}" data-id="${task.id}">
      <button type="button" class="check" data-action="toggle" aria-pressed="${done}"
        aria-label="${done ? 'Tandai belum selesai' : 'Tandai selesai'}: ${title}">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 10.5l3 3 6-6.5" /></svg>
      </button>
      <div class="task-body">
        <p class="task-title">${title}</p>
        ${note}
        ${meta.length ? `<p class="task-meta">${meta.join('')}</p>` : ''}
      </div>
      <div class="task-actions">
        <button type="button" class="icon-btn" data-action="edit" aria-label="Edit ${title}" title="Edit">${ICON_EDIT}</button>
        <button type="button" class="icon-btn danger" data-action="delete" aria-label="Hapus ${title}" title="Hapus">${ICON_DELETE}</button>
      </div>
    </li>`;
}

function sectionTemplate(section: TaskSection): string {
  const count = `<span class="section-count">${section.tasks.length}</span>`;
  if (section.tone === 'done') {
    const open = state.showDone || state.filter === 'selesai';
    return `
      <section class="section section-done${open ? ' is-open' : ''}">
        <div class="section-head">
          <button type="button" class="done-toggle" data-action="toggle-done" aria-expanded="${open}">
            ${ICON_CHEVRON}<h2>Selesai</h2>${count}
          </button>
          ${open ? '<button type="button" class="link-btn" data-action="clear-done">Hapus semua</button>' : ''}
        </div>
        ${open ? `<ul class="task-list">${section.tasks.map((t) => taskTemplate(t, section)).join('')}</ul>` : ''}
      </section>`;
  }
  return `
    <section class="section tone-${section.tone}">
      <div class="section-head">
        <h2>${escapeHtml(section.title)}</h2>
        ${section.subtitle ? `<span class="section-sub">${section.subtitle}</span>` : ''}
        ${count}
      </div>
      <ul class="task-list">${section.tasks.map((t) => taskTemplate(t, section)).join('')}</ul>
    </section>`;
}

// ---------- Render ----------
function navItem(attrs: string, label: string, count: number, active: boolean, dot = ''): string {
  return `
    <button type="button" class="nav-item${active ? ' is-active' : ''}" ${attrs} aria-current="${active ? 'page' : 'false'}">
      ${dot}<span class="nav-label">${label}</span><span class="nav-count">${count || ''}</span>
    </button>`;
}

function renderSidebar(): void {
  const stats = service.stats();
  const counts: Record<FilterStatus, number> = { semua: stats.total, belum: stats.belum, selesai: stats.selesai };
  $('#nav-views').innerHTML = (Object.keys(VIEW_LABEL) as FilterStatus[])
    .map((view) => navItem(`data-view="${view}"`, VIEW_LABEL[view], counts[view], state.course === null && state.filter === view))
    .join('');

  const all = service.getAll();
  const courses = service.courses();
  $('#courses-heading').hidden = courses.length === 0;
  $('#nav-courses').innerHTML = courses
    .map((course) => {
      const pending = all.filter((t) => t.course === course && t.status === 'belum').length;
      const dot = `<i class="nav-dot" style="--dot: ${courseColor(course)}"></i>`;
      return navItem(`data-course="${escapeHtml(course)}"`, escapeHtml(course), pending, state.course === course, dot);
    })
    .join('');

  const percent = stats.total === 0 ? 0 : Math.round((stats.selesai / stats.total) * 100);
  $('#progress-label').textContent = `${stats.selesai} dari ${stats.total} tugas selesai`;
  $('#progress-fill').style.width = `${percent}%`;
  $('#progress-bar').setAttribute('aria-valuenow', String(percent));
}

function renderMain(): void {
  const stats = service.stats();
  $('#view-title').textContent = state.course ?? VIEW_LABEL[state.filter];
  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const lateText = stats.terlambat > 0 ? `, ${stats.terlambat} terlambat` : '';
  $('#view-sub').textContent =
    state.course === null ? `${today}. ${stats.belum} tugas belum selesai${lateText}.` : today;

  const tasks = service.filter(state.filter, state.query, 'deadline', state.course);
  const sections = buildSections(tasks, state.groupBy);
  sectionsEl.innerHTML = sections.map(sectionTemplate).join('');

  const filtered = state.query.trim() !== '' || state.filter !== 'semua' || state.course !== null;
  $('#empty-state').hidden = tasks.length > 0;
  $('#empty-title').textContent = filtered ? 'Tidak ada tugas di sini' : 'Belum ada tugas';
  $('#empty-text').textContent = filtered
    ? 'Ubah kata kunci pencarian atau pilih tampilan lain di menu.'
    : 'Tulis judul tugas di kolom "Tambah tugas baru" di atas.';
}

function render(): void {
  renderSidebar();
  renderMain();
  state.justCompletedId = null;
}

// ---------- Tambah tugas ----------
function openComposer(): void {
  addForm.classList.add('is-open');
}

function resetComposer(close: boolean): void {
  addForm.reset();
  fillTaskForm(addForm, {
    title: '',
    course: state.course ?? '',
    deadline: defaultDeadline(),
    priority: 'sedang',
    description: '',
  });
  if (close) addForm.classList.remove('is-open');
}

addTitle.addEventListener('focus', openComposer);
$('#add-cancel').addEventListener('click', () => resetComposer(true));
addForm.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    resetComposer(true);
    addTitle.blur();
  }
});
addForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = readTaskForm(addForm);
  if (!input) return;
  service.add(input);
  resetComposer(false);
  addTitle.focus();
  render();
  showToast('Tugas ditambahkan');
});

// ---------- Edit tugas ----------
function openEdit(task: Task): void {
  state.editingId = task.id;
  const { title, course, deadline, priority, description } = task;
  fillTaskForm(editForm, { title, course, deadline, priority, description });
  editDialog.showModal();
}

function closeEdit(): void {
  state.editingId = null;
  editDialog.close();
}

$('#edit-cancel').addEventListener('click', closeEdit);
editDialog.addEventListener('click', (event) => {
  if (event.target === editDialog) closeEdit();
});
editDialog.addEventListener('close', () => {
  state.editingId = null;
});
editForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = readTaskForm(editForm);
  if (!input || !state.editingId) return;
  service.update(state.editingId, input);
  closeEdit();
  render();
  showToast('Perubahan disimpan');
});

// ---------- Aksi di daftar ----------
function deleteWithUndo(task: Task): void {
  const removed = service.remove(task.id);
  if (!removed) return;
  render();
  showToast('Tugas dihapus', {
    label: 'Urungkan',
    onClick: () => {
      service.restore(removed);
      render();
    },
  });
}

function clearDoneWithUndo(): void {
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
}

sectionsEl.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  if (!button) return;
  const action = button.dataset.action;

  if (action === 'toggle-done') {
    state.showDone = !state.showDone;
    renderMain();
    return;
  }
  if (action === 'clear-done') {
    clearDoneWithUndo();
    return;
  }

  const id = button.closest<HTMLLIElement>('.task')?.dataset.id;
  const task = id ? service.getById(id) : undefined;
  if (!task) return;

  if (action === 'toggle') {
    const next = task.status === 'selesai' ? 'belum' : 'selesai';
    service.setStatus(task.id, next);
    if (next === 'selesai') {
      state.justCompletedId = task.id;
      showToast('Tugas selesai', {
        label: 'Urungkan',
        onClick: () => {
          service.setStatus(task.id, 'belum');
          render();
        },
      });
    }
    render();
  } else if (action === 'edit') {
    openEdit(task);
  } else if (action === 'delete') {
    deleteWithUndo(task);
  }
});

// ---------- Navigasi, pencarian, pengelompokan ----------
$('.nav').addEventListener('click', (event) => {
  const item = (event.target as HTMLElement).closest<HTMLButtonElement>('.nav-item');
  if (!item) return;
  if (item.dataset.view) {
    state.filter = item.dataset.view as FilterStatus;
    state.course = null;
  } else if (item.dataset.course !== undefined) {
    state.course = state.course === item.dataset.course ? null : item.dataset.course;
    state.filter = 'semua';
  }
  if (!addForm.classList.contains('is-open')) resetComposer(true);
  render();
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value;
  renderMain();
});

sortSelect.addEventListener('change', () => {
  state.groupBy = sortSelect.value as SortBy;
  groupStore.save(state.groupBy);
  renderMain();
});

// ---------- Tema ----------
function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  $('#theme-label').textContent = theme === 'dark' ? 'Mode terang' : 'Mode gelap';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#18191b' : '#ffffff');
}

themeToggle.addEventListener('click', () => {
  const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  themeStore.save(next);
  applyTheme(next);
});

// ---------- Inisialisasi ----------
$('#add-details').innerHTML = detailFieldsTemplate();
$('#edit-details').innerHTML = detailFieldsTemplate();
sortSelect.innerHTML = SORT_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
sortSelect.value = state.groupBy;
$('#app-name').textContent = config.appName;
$('#app-version').textContent = `v${config.appVersion}`;
document.title = `${config.appName} - Daftar Tugas Kuliah`;
applyTheme(themeStore.load());
resetComposer(true);
render();
