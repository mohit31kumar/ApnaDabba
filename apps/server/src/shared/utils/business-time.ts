import { env } from '../../config/env';

type Calendar = { year: number; month: number; day: number; hour: number; minute: number; second: number };
function getCalendar(at: Date): Calendar {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: env.BUSINESS_TIME_ZONE,
    hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at);
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return {
    year: Number(value.year), month: Number(value.month), day: Number(value.day),
    hour: Number(value.hour), minute: Number(value.minute), second: Number(value.second),
  };
}
function pad(value: number): string { return String(value).padStart(2, '0'); }

export function businessDate(at = new Date()): string {
  const { year, month, day } = getCalendar(at);
  return year + '-' + pad(month) + '-' + pad(day);
}
export function addBusinessDays(day: string, count: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(count)) throw new Error('INVALID_DATE');
  const next = new Date(day + 'T00:00:00.000Z');
  if (!Number.isFinite(next.getTime()) || next.toISOString().slice(0, 10) !== day) throw new Error('INVALID_DATE');
  next.setUTCDate(next.getUTCDate() + count);
  return next.toISOString().slice(0, 10);
}
export function businessDateTime(day: string, hour: number, minute = 0): Date {
  addBusinessDays(day, 0); // Validate the calendar day.
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new Error('INVALID_DATE');
  }
  const [year, month, date] = day.split('-').map(Number);
  const target = Date.UTC(year, month - 1, date, hour, minute, 0);
  let candidate = target;
  // Resolve a timezone's offset iteratively (including changes due to DST).
  for (let i = 0; i < 4; i++) {
    const local = getCalendar(new Date(candidate));
    const observed = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
    if (observed === target) break;
    candidate -= observed - target;
  }
  const local = getCalendar(new Date(candidate));
  if (Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second) !== target) {
    throw new Error('INVALID_DATE'); // Nonexistent DST wall clock time.
  }
  return new Date(candidate);
}
export function businessDayWindow(day: string): { start: Date; end: Date } {
  return { start: businessDateTime(day, 0), end: businessDateTime(addBusinessDays(day, 1), 0) };
}
