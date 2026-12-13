import { parseDateInput } from './taskService';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** "Sel, 15 Des" */
export function formatShortDate(value: string): string {
  return parseDateInput(value).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

// Warna garis per mata kuliah: nama yang sama selalu mendapat warna yang sama.
const COURSE_COLORS: readonly string[] = ['blue', 'teal', 'violet', 'green', 'magenta', 'amber'];

export function courseColor(course: string): string {
  let hash = 0;
  for (const char of course.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `var(--c-${COURSE_COLORS[hash % COURSE_COLORS.length]})`;
}
