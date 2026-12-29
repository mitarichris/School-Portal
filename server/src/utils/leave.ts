import { getPublicHolidays, startOfDay, compactDateKey } from './holidays';

export const LEAVE_TYPES = [
  'Annual leave',
  'Sick leave',
  'Special leave',
  'Unpaid leave',
  'Maternity leave',
  'Paternity leave',
  'Absence',
] as const;

export type LeaveType = (typeof LEAVE_TYPES)[number];

export const LEAVE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const parseDateOnly = (value: unknown): Date | null => {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
};

export const countLeaveDays = async (start: Date, end: Date): Promise<number> => {
  const from = startOfDay(start);
  const to = startOfDay(end);
  const holidays = await getPublicHolidays(from, to);
  let count = 0;
  for (let current = new Date(from); current <= to; current.setDate(current.getDate() + 1)) {
    if (current.getDay() === 0) continue;
    if (holidays.has(compactDateKey(current))) continue;
    count += 1;
  }
  return count;
};
