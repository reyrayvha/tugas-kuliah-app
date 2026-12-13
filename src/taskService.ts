import { LocalStore, countBy, findById } from './storage';
import type { DeadlineInfo, FilterStatus, Task, TaskInput, TaskStats, TaskStatus } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function toDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysFromToday(deadline: string): number {
  const [y, m, d] = deadline.split('-').map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / DAY_MS);
}

export function getDeadlineInfo(task: Task): DeadlineInfo {
  if (task.status === 'selesai') {
    return { text: 'Sudah dikerjakan', tone: 'selesai', isOverdue: false };
  }
  const days = daysFromToday(task.deadline);
  if (days < 0) return { text: `Terlambat ${Math.abs(days)} hari`, tone: 'terlambat', isOverdue: true };
  if (days === 0) return { text: 'Deadline hari ini', tone: 'dekat', isOverdue: false };
  if (days <= 3) return { text: `${days} hari lagi`, tone: 'dekat', isOverdue: false };
  return { text: `${days} hari lagi`, tone: 'aman', isOverdue: false };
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

/** Urutkan: belum selesai dulu, lalu berdasarkan deadline terdekat. */
function compareTasks(a: Task, b: Task): number {
  if (a.status !== b.status) return a.status === 'belum' ? -1 : 1;
  return a.deadline.localeCompare(b.deadline) || b.createdAt - a.createdAt;
}

export class TaskService {
  private readonly store: LocalStore<Task[]>;
  private tasks: Task[];

  constructor(storageKey: string) {
    this.store = new LocalStore<Task[]>(storageKey, seedTasks);
    this.tasks = this.store.load();
  }

  getAll(): Task[] {
    return [...this.tasks].sort(compareTasks);
  }

  /** Filter berdasarkan status dan kata kunci (judul, mata kuliah, catatan). */
  filter(status: FilterStatus, query: string): Task[] {
    const keyword = query.trim().toLowerCase();
    return this.getAll().filter((task) => {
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

  remove(id: string): boolean {
    const before = this.tasks.length;
    this.tasks = this.tasks.filter((task) => task.id !== id);
    this.persist();
    return this.tasks.length < before;
  }

  /** Menghapus semua tugas berstatus selesai, mengembalikan jumlah yang dihapus. */
  removeCompleted(): number {
    const before = this.tasks.length;
    this.tasks = this.tasks.filter((task) => task.status !== 'selesai');
    this.persist();
    return before - this.tasks.length;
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
