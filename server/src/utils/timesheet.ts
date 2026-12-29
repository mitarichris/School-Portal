import DayOff from '../models/DayOff';

export interface DayRecord {
  date: Date;
  clockInAt?: Date;
  breakInAt?: Date;
  breakOutAt?: Date;
  clockOutAt?: Date;
}

export interface TimesheetDay {
  date: string;
  label: string;
  clockIn?: string;
  breakIn?: string;
  breakOut?: string;
  clockOut?: string;
  workedMinutes: number;
  workedLabel: string;
  isPublicHoliday: boolean;
  isWeekend: boolean;
  holidayReason?: string;
}

export interface TimesheetJournalEntry {
  type: 'IN' | 'BREAK' | 'BACK' | 'OUT';
  label: string;
  at: string;
  date: string;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');

export const monthBounds = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
  const end = new Date(y, m, 0, 23, 59, 59, 999);
  return { start, end, year: y, monthIndex: m - 1, daysInMonth: new Date(y, m, 0).getDate() };
};

export const formatHm = (minutes: number) => {
  const sign = minutes < 0 ? '-' : '';
  const abs = Math.abs(Math.round(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h} h ${pad(m)}`;
};

const formatTime = (d?: Date) => {
  if (!d) return undefined;
  const dt = new Date(d);
  return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};

const formatJournalDate = (d: Date) => {
  const dt = new Date(d);
  return `${DAY_NAMES[dt.getDay()]} ${dt.getDate()} ${MONTH_NAMES[dt.getMonth()]} ${formatTime(dt)}`;
};

const workedMinutesFor = (r: DayRecord) => {
  if (!r.clockInAt || !r.clockOutAt) return 0;
  let ms = new Date(r.clockOutAt).getTime() - new Date(r.clockInAt).getTime();
  if (r.breakInAt && r.breakOutAt) {
    const breakMs = new Date(r.breakOutAt).getTime() - new Date(r.breakInAt).getTime();
    if (breakMs > 0) ms -= breakMs;
  }
  return Math.max(0, Math.round(ms / 60000));
};

export const buildTimesheet = async (month: string, records: DayRecord[]) => {
  const { start, end, year, monthIndex, daysInMonth } = monthBounds(month);
  const holidays = await DayOff.find({ date: { $gte: start, $lte: end } });
  const holidayMap = new Map<string, string | undefined>();
  for (const h of holidays) {
    const d = new Date(h.date);
    holidayMap.set(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, h.reason || undefined);
  }

  const recordMap = new Map<string, DayRecord>();
  for (const r of records) {
    const d = new Date(r.date);
    recordMap.set(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, r);
  }

  const days: TimesheetDay[] = [];
  let workedMinutesTotal = 0;
  let expectedMinutesTotal = 0;
  let publicHolidays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, monthIndex, day);
    const key = `${year}-${monthIndex}-${day}`;
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const isPublicHoliday = holidayMap.has(key);
    const rec = recordMap.get(key);
    const workedMinutes = rec ? workedMinutesFor(rec) : 0;

    if (isPublicHoliday) publicHolidays++;
    if (!isWeekend && !isPublicHoliday) expectedMinutesTotal += 8 * 60;
    workedMinutesTotal += workedMinutes;

    days.push({
      date: `${year}-${pad(monthIndex + 1)}-${pad(day)}`,
      label: `${DAY_NAMES[date.getDay()]} ${day} ${MONTH_NAMES[monthIndex]}`,
      clockIn: formatTime(rec?.clockInAt),
      breakIn: formatTime(rec?.breakInAt),
      breakOut: formatTime(rec?.breakOutAt),
      clockOut: formatTime(rec?.clockOutAt),
      workedMinutes,
      workedLabel: formatHm(workedMinutes),
      isPublicHoliday,
      isWeekend,
      holidayReason: holidayMap.get(key),
    });
  }

  const workedDaySet = new Set<string>();
  for (const r of records) {
    if (r.clockInAt) {
      const d = new Date(r.date);
      workedDaySet.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    }
  }

  const journal: TimesheetJournalEntry[] = [];
  for (const r of records) {
    if (r.clockInAt) journal.push({ type: 'IN', label: 'In school', at: new Date(r.clockInAt).toISOString(), date: formatJournalDate(new Date(r.clockInAt)) });
    if (r.breakInAt) journal.push({ type: 'BREAK', label: 'Break school', at: new Date(r.breakInAt).toISOString(), date: formatJournalDate(new Date(r.breakInAt)) });
    if (r.breakOutAt) journal.push({ type: 'BACK', label: 'Back school', at: new Date(r.breakOutAt).toISOString(), date: formatJournalDate(new Date(r.breakOutAt)) });
    if (r.clockOutAt) journal.push({ type: 'OUT', label: 'Out school', at: new Date(r.clockOutAt).toISOString(), date: formatJournalDate(new Date(r.clockOutAt)) });
  }
  journal.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const balanceMinutes = workedMinutesTotal - expectedMinutesTotal;
  return {
    month,
    totals: {
      workedMinutes: workedMinutesTotal,
      workedLabel: formatHm(workedMinutesTotal),
      expectedMinutes: expectedMinutesTotal,
      expectedLabel: formatHm(expectedMinutesTotal),
      balanceMinutes,
      balanceLabel: `${balanceMinutes >= 0 ? '+' : ''}${formatHm(balanceMinutes)}`,
      daysWorked: workedDaySet.size,
      publicHolidays,
    },
    days,
    journal,
  };
};
