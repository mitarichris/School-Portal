import DayOff from '../models/DayOff';

export interface BuiltinHoliday {
  date: string;
  reason: string;
}

const pad2 = (n: number) => String(n).padStart(2, '0');
const fmtDate = (year: number, month: number, day: number) =>
  `${year}-${pad2(month)}-${pad2(day)}`;

// Gregorian Easter Sunday (Anonymous algorithm)
const easterSunday = (year: number): Date => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
};

const addDays = (date: Date, days: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

// Umuganura (National Harvest Day) is observed on the first Friday of August.
const umuganuraDate = (year: number): Date => {
  const d = new Date(year, 7, 1); // Aug 1
  const day = d.getDay(); // 0=Sun..5=Fri
  const diff = (5 - day + 7) % 7; // days until Friday (0 if already Friday)
  d.setDate(1 + diff);
  return d;
};

export const getRwandaHolidaysForYear = (year: number): BuiltinHoliday[] => {
  const easter = easterSunday(year);
  const goodFriday = addDays(easter, -2);
  const easterMonday = addDays(easter, 1);
  const umuganura = umuganuraDate(year);

  return [
    { date: fmtDate(year, 1, 1), reason: "New Year's Day" },
    { date: fmtDate(year, 1, 2), reason: "Day after New Year's Day" },
    { date: fmtDate(year, 2, 1), reason: "National Heroes' Day" },
    { date: fmtDate(goodFriday.getFullYear(), goodFriday.getMonth() + 1, goodFriday.getDate()), reason: 'Good Friday' },
    { date: fmtDate(easterMonday.getFullYear(), easterMonday.getMonth() + 1, easterMonday.getDate()), reason: 'Easter Monday' },
    { date: fmtDate(year, 4, 7), reason: 'Genocide against the Tutsi Memorial Day' },
    { date: fmtDate(year, 5, 1), reason: 'Labour Day' },
    { date: fmtDate(year, 7, 1), reason: 'Independence Day' },
    { date: fmtDate(year, 7, 4), reason: 'Liberation Day' },
    { date: fmtDate(umuganura.getFullYear(), umuganura.getMonth() + 1, umuganura.getDate()), reason: 'Umuganura Day' },
    { date: fmtDate(year, 8, 15), reason: 'Assumption Day' },
    { date: fmtDate(year, 12, 25), reason: 'Christmas Day' },
    { date: fmtDate(year, 12, 26), reason: 'Boxing Day' },
  ].sort((a, b) => a.date.localeCompare(b.date));
};



export const localDateKey = (value: Date | string): string => {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const compactDateKey = (value: Date | string): string => {
  const d = new Date(value);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export const startOfDay = (value: Date | string): Date => {
  const d = new Date(value);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
};

export const endOfDay = (value: Date | string): Date => {
  const d = new Date(value);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
};

export const builtinHolidayReason = (value: Date | string): string | undefined => {
  const d = new Date(value);
  const year = d.getFullYear();
  return getRwandaHolidaysForYear(year).find((h) => h.date === localDateKey(value))?.reason;
};

export const getPublicHolidays = async (
  start: Date,
  end: Date
): Promise<Map<string, string | undefined>> => {
  const map = new Map<string, string | undefined>();

  const startYear = new Date(start).getFullYear();
  const endYear = new Date(end).getFullYear();
  for (let year = startYear; year <= endYear; year++) {
    for (const h of getRwandaHolidaysForYear(year)) {
      const [y, m, d] = h.date.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      if (dt >= start && dt <= end) map.set(`${y}-${m - 1}-${d}`, h.reason);
    }
  }

  const docs = await DayOff.find({ date: { $gte: start, $lte: end } });
  for (const doc of docs) {
    const key = compactDateKey(doc.date);
    if (!map.has(key)) map.set(key, doc.reason || undefined);
  }
  return map;
};

export const isPublicHoliday = async (value: Date | string): Promise<boolean> => {
  if (builtinHolidayReason(value)) return true;
  const dayOff = await DayOff.findOne({ date: { $gte: startOfDay(value), $lte: endOfDay(value) } });
  return !!dayOff;
};

// Seeds Rwanda public holidays into DayOff for a year range (inclusive).
// Defaults to 2026-2060 so the calendar has them available going forward.
export const ensureRwandaHolidays = async (
  startYear = 2026,
  endYear = 2060
): Promise<void> => {
  const ops: {
    updateOne: {
      filter: { date: Date };
      update: { $setOnInsert: { date: Date; reason: string } };
      upsert: true;
    };
  }[] = [];

  for (let year = startYear; year <= endYear; year++) {
    for (const h of getRwandaHolidaysForYear(year)) {
      const [y, m, d] = h.date.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      ops.push({
        updateOne: {
          filter: { date },
          update: { $setOnInsert: { date, reason: h.reason } },
          upsert: true,
        },
      });
    }
  }

  // Single round-trip instead of hundreds of sequential writes.
  if (ops.length > 0) await DayOff.bulkWrite(ops, { ordered: false });
};
