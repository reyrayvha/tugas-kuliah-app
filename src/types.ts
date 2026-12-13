/**
 * Tipe data utama aplikasi TugasKu.
 * File ini mendemonstrasikan: primitive types, interface, type alias, union type, dan array.
 */

// Type alias + union type
export type TaskStatus = 'belum' | 'selesai';
export type Priority = 'rendah' | 'sedang' | 'tinggi';
export type FilterStatus = 'semua' | TaskStatus;
export type DeadlineTone = 'aman' | 'dekat' | 'terlambat' | 'selesai';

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
