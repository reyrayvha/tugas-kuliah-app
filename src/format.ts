import { parseDateInput } from './taskService';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** "Selasa, 15 Desember" */
export function formatLongDate(value: string): string {
  return parseDateInput(value).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** "Sel, 15 Des" */
export function formatShortDate(value: string): string {
  return parseDateInput(value).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
}

// Warna titik penanda per mata kuliah: nama yang sama selalu mendapat warna yang sama.
const COURSE_COLORS: readonly string[] = ['blue', 'teal', 'violet', 'green', 'magenta', 'amber'];

export function courseColor(course: string): string {
  let hash = 0;
  for (const char of course.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `var(--c-${COURSE_COLORS[hash % COURSE_COLORS.length]})`;
}
