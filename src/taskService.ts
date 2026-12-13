import { LocalStore, countBy, findById } from './storage';
import { PRIORITY_RANK } from './types';
import type { DeadlineInfo, FilterStatus, SortBy, Task, TaskGroup, TaskInput, TaskStats, TaskStatus } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function toDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateInput(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Selisih hari antara deadline dan hari ini (negatif = sudah lewat). */
export function daysFromToday(deadline: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((parseDateInput(deadline).getTime() - today) / DAY_MS);
}

export function getDeadlineInfo(task: Task): DeadlineInfo {
  if (task.status === 'selesai') {
    return { text: 'Sudah selesai', tone: 'selesai', isOverdue: false };
  }
  const days = daysFromToday(task.deadline);
  if (days < 0) return { text: `Terlambat ${Math.abs(days)} hari`, tone: 'terlambat', isOverdue: true };
  if (days === 0) return { text: 'Hari ini', tone: 'dekat', isOverdue: false };
  if (days === 1) return { text: 'Besok', tone: 'dekat', isOverdue: false };
  if (days <= 3) return { text: `${days} hari lagi`, tone: 'dekat', isOverdue: false };
  return { text: `${days} hari lagi`, tone: 'aman', isOverdue: false };
}

export function getTaskGroup(task: Task): TaskGroup {
  if (task.status === 'selesai') return 'selesai';
  const days = daysFromToday(task.deadline);
  if (days < 0) return 'terlambat';
  return days <= 6 ? 'pekanIni' : 'nanti';
}

function seedTasks(): Task[] {
  const inDays = (n: number): string => toDateInput(new Date(Date.now() + n * DAY_MS));
  const now = Date.now();
  return [
    {
      id: createId(),
      title: 'Tugas Pertemuan 6: Git, npm, TypeScript & Vite',
      course: 'Pengembangan Aplikasi Web',
      description: 'Buat aplikasi daftar tugas, unggah ke GitHub, dan deploy ke website pribadi.',
      deadline: inDays(2),
      priority: 'tinggi',
      status: 'belum',
      createdAt: now,
    },
    {
      id: createId(),
      title: 'Laporan praktikum normalisasi',
      course: 'Basis Data',
      description: 'Normalisasi tabel sampai 3NF beserta ERD.',
      deadline: inDays(6),
      priority: 'sedang',
      status: 'belum',
      createdAt: now - 1000,
    },
    {
      id: createId(),
      title: 'Membaca jurnal tentang UX research',
      course: 'Interaksi Manusia dan Komputer',
      description: '',
      deadline: inDays(-1),
      priority: 'rendah',
      status: 'selesai',
      createdAt: now - 2000,
    },
  ];
}

const byDeadline = (a: Task, b: Task): number => a.deadline.localeCompare(b.deadline);
const byPriority = (a: Task, b: Task): number => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
const byCourse = (a: Task, b: Task): number => a.course.localeCompare(b.course, 'id');

/** Comparator untuk tiap pilihan urutan; selalu ditutup dengan urutan deadline. */
const COMPARATORS: Record<SortBy, (a: Task, b: Task) => number> = {
  deadline: (a, b) => byDeadline(a, b) || byPriority(a, b),
  prioritas: (a, b) => byPriority(a, b) || byDeadline(a, b),
  matkul: (a, b) => byCourse(a, b) || byDeadline(a, b),
};

export class TaskService {
  private readonly store: LocalStore<Task[]>;
  private tasks: Task[];

  constructor(storageKey: string) {
    this.store = new LocalStore<Task[]>(storageKey, seedTasks);
    this.tasks = this.store.load();
  }

  getAll(sortBy: SortBy = 'deadline'): Task[] {
    return [...this.tasks].sort(COMPARATORS[sortBy]);
  }

  /** Filter berdasarkan status dan kata kunci (judul, mata kuliah, catatan), lalu urutkan. */
  filter(status: FilterStatus, query: string, sortBy: SortBy = 'deadline'): Task[] {
    const keyword = query.trim().toLowerCase();
    return this.getAll(sortBy).filter((task) => {
      const matchStatus = status === 'semua' || task.status === status;
      const matchKeyword =
        keyword === '' ||
        [task.title, task.course, task.description].some((text) => text.toLowerCase().includes(keyword));
      return matchStatus && matchKeyword;
    });
  }

  getById(id: string): Task | undefined {
    return findById(this.tasks, id);
  }

  courses(): string[] {
    return [...new Set(this.tasks.map((task) => task.course))].sort((a, b) => a.localeCompare(b, 'id'));
  }

  add(input: TaskInput): Task {
    const task: Task = { ...input, id: createId(), status: 'belum', createdAt: Date.now() };
    this.tasks.push(task);
    this.persist();
    return task;
  }

  update(id: string, changes: Partial<TaskInput>): Task | undefined {
    const task = findById(this.tasks, id);
    if (!task) return undefined;
    Object.assign(task, changes);
    this.persist();
    return task;
  }

  setStatus(id: string, status: TaskStatus): void {
    const task = findById(this.tasks, id);
    if (!task) return;
    task.status = status;
    this.persist();
  }

  remove(id: string): Task | undefined {
    const task = findById(this.tasks, id);
    if (!task) return undefined;
    this.tasks = this.tasks.filter((t) => t.id !== id);
    this.persist();
    return task;
  }

  /** Menghapus semua tugas berstatus selesai, mengembalikan tugas yang dihapus (untuk fitur urungkan). */
  removeCompleted(): Task[] {
    const removed = this.tasks.filter((task) => task.status === 'selesai');
    this.tasks = this.tasks.filter((task) => task.status !== 'selesai');
    this.persist();
    return removed;
  }

  /** Mengembalikan tugas yang baru dihapus. */
  restore(...items: Task[]): void {
    for (const item of items) {
      if (!findById(this.tasks, item.id)) this.tasks.push(item);
    }
    this.persist();
  }

  stats(): TaskStats {
    const byStatus = countBy(this.tasks, (task) => task.status);
    return {
      total: this.tasks.length,
      belum: byStatus.belum ?? 0,
      selesai: byStatus.selesai ?? 0,
      terlambat: this.tasks.filter((task) => getDeadlineInfo(task).isOverdue).length,
    };
  }

  private persist(): void {
    this.store.save(this.tasks);
  }
}
