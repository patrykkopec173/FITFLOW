import { referenceWeek } from '../data/home';
import type { TrainingSession } from '../types/fitness';

export type CalendarDate = { year: number; month: number; day: number };
export const demoToday: CalendarDate = { year: 2026, month: 10, day: 24 };
export function systemToday(): CalendarDate {
  const date = new Date();
  return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
}
export const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;
export const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function moveMonth(date: CalendarDate, change: number): CalendarDate {
  const next = new Date(date.year, date.month + change, 1, 12);
  return { year: next.getFullYear(), month: next.getMonth(), day: Math.min(date.day, daysInMonth(next.getFullYear(), next.getMonth())) };
}

export function setMonth(date: CalendarDate, year: number, month: number): CalendarDate {
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

export function calendarCells(year: number, month: number): (number | null)[] {
  const mondayFirstOffset = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const dayCount = daysInMonth(year, month);
  const cellCount = Math.ceil((mondayFirstOffset + dayCount) / 7) * 7;
  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - mondayFirstOffset + 1;
    return day >= 1 && day <= dayCount ? day : null;
  });
}

export function sameDay(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

export function addDays(date: CalendarDate, amount: number): CalendarDate {
  const next = new Date(date.year, date.month, date.day + amount, 12);
  return { year: next.getFullYear(), month: next.getMonth(), day: next.getDate() };
}

export function startOfWeek(date: CalendarDate): CalendarDate {
  const weekday = new Date(date.year, date.month, date.day, 12).getDay();
  return addDays(date, -((weekday + 6) % 7));
}

export function weekDates(date: CalendarDate): CalendarDate[] {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export function dateKey(date: CalendarDate): string {
  return `${date.year}-${String(date.month + 1).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

export function parseDateKey(key: string): CalendarDate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [year, monthOneBased, day] = key.split('-').map(Number);
  if (year < 2000 || year > 2100 || monthOneBased < 1 || monthOneBased > 12 || day < 1 || day > daysInMonth(year, monthOneBased - 1)) return null;
  return { year, month: monthOneBased - 1, day };
}

/** The pilot fixtures live in one week only; other dates intentionally have no data. */
export function sessionForDate(date: CalendarDate): TrainingSession | undefined {
  if (date.year !== 2026 || date.month !== 10) return undefined;
  return referenceWeek.find((item) => item.date === date.day)?.session;
}

export function fullDate(date: CalendarDate): string {
  const weekday = weekdayNames[new Date(date.year, date.month, date.day, 12).getDay()];
  return `${weekday}, ${date.day} ${monthNames[date.month]}`;
}
