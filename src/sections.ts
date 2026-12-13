import { groupBy } from './storage';
import { daysFromToday } from './taskService';
import { formatLongDate, formatShortDate } from './format';
import { PRIORITY_LABEL } from './types';
import type { Priority, SortBy, Task, TaskSection } from './types';

const PRIORITY_ORDER: Priority[] = ['tinggi', 'sedang', 'rendah'];

function dateSection(date: string, tasks: Task[]): TaskSection {
  const days = daysFromToday(date);
  if (days === 0) return { key: date, title: 'Hari ini', subtitle: formatShortDate(date), tone: 'today', tasks };
  if (days === 1) return { key: date, title: 'Besok', subtitle: formatShortDate(date), tone: 'normal', tasks };
  return { key: date, title: formatLongDate(date), tone: 'normal', tasks };
}

/**
 * Menyusun tugas menjadi bagian-bagian sesuai pilihan pengelompokan.
 * Tugas yang sudah selesai selalu dikumpulkan di bagian "Selesai" paling bawah.
 */
export function buildSections(tasks: Task[], by: SortBy): TaskSection[] {
  const pending = tasks.filter((task) => task.status === 'belum');
  const done = tasks.filter((task) => task.status === 'selesai');
  const sections: TaskSection[] = [];

  if (by === 'deadline') {
    const late = pending.filter((task) => daysFromToday(task.deadline) < 0);
    if (late.length > 0) sections.push({ key: 'late', title: 'Terlambat', tone: 'late', tasks: late });
    const byDate = groupBy(
      pending.filter((task) => daysFromToday(task.deadline) >= 0),
      (task) => task.deadline,
    );
    Object.keys(byDate)
      .sort()
      .forEach((date) => sections.push(dateSection(date, byDate[date] ?? [])));
  } else if (by === 'prioritas') {
    const byPriority = groupBy(pending, (task) => task.priority);
    PRIORITY_ORDER.filter((p) => byPriority[p]?.length).forEach((p) =>
      sections.push({ key: p, title: `Prioritas ${PRIORITY_LABEL[p].toLowerCase()}`, tone: 'normal', tasks: byPriority[p] ?? [] }),
    );
  } else {
    const byCourse = groupBy(pending, (task) => task.course);
    Object.keys(byCourse)
      .sort((a, b) => a.localeCompare(b, 'id'))
      .forEach((course) => sections.push({ key: `c:${course}`, title: course, tone: 'normal', tasks: byCourse[course] ?? [] }));
  }

  if (done.length > 0) sections.push({ key: 'done', title: 'Selesai', tone: 'done', tasks: done });
  return sections;
}
