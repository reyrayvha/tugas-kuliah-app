/**
 * Tipe data utama aplikasi TugasKu.
 * File ini mendemonstrasikan: primitive types, interface, type alias, union type, dan array.
 */

// Type alias + union type
export type TaskStatus = 'belum' | 'selesai';
export type Priority = 'rendah' | 'sedang' | 'tinggi';
export type FilterStatus = 'semua' | TaskStatus;
export type DeadlineTone = 'aman' | 'dekat' | 'terlambat' | 'selesai';
export type SortBy = 'deadline' | 'prioritas' | 'matkul';
export type Theme = 'light' | 'dark';
export type TaskGroup = 'terlambat' | 'pekanIni' | 'nanti' | 'selesai';

// Interface dengan primitive types (string, number, boolean)
export interface Task {
  id: string;
  title: string;
  course: string;
  description: string;
  deadline: string; // format YYYY-MM-DD
  priority: Priority;
  status: TaskStatus;
  createdAt: number; // timestamp (ms)
}

// Type alias turunan: data yang diisi pengguna lewat form
export type TaskInput = Omit<Task, 'id' | 'status' | 'createdAt'>;

export interface TaskStats {
  total: number;
  belum: number;
  selesai: number;
  terlambat: number;
}

export interface DeadlineInfo {
  text: string;
  tone: DeadlineTone;
  isOverdue: boolean;
}

// Array of tuple: daftar pilihan prioritas untuk form
export const PRIORITY_OPTIONS: Array<[Priority, string]> = [
  ['rendah', 'Rendah'],
  ['sedang', 'Sedang'],
  ['tinggi', 'Tinggi'],
];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  belum: 'Belum Selesai',
  selesai: 'Selesai',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  rendah: 'Rendah',
  sedang: 'Sedang',
  tinggi: 'Tinggi',
};

export const SORT_OPTIONS: Array<[SortBy, string]> = [
  ['deadline', 'Deadline terdekat'],
  ['prioritas', 'Prioritas tertinggi'],
  ['matkul', 'Mata kuliah (A–Z)'],
];

/** Urutan kelompok di daftar tugas. */
export const GROUP_ORDER: TaskGroup[] = ['terlambat', 'pekanIni', 'nanti', 'selesai'];

export const GROUP_LABEL: Record<TaskGroup, string> = {
  terlambat: 'Terlambat',
  pekanIni: '7 hari ke depan',
  nanti: 'Nanti',
  selesai: 'Selesai',
};

export const PRIORITY_RANK: Record<Priority, number> = { tinggi: 3, sedang: 2, rendah: 1 };
