import DayOff from '../models/DayOff';

export interface BuiltinHoliday {
  date: string;
  reason: string;
}

export const RWANDA_HOLIDAYS: BuiltinHoliday[] = [
  { date: '2026-01-01', reason: "New Year's Day" },
  { date: '2026-01-02', reason: "Day after New Year's Day" },
  { date: '2026-02-01', reason: "National Heroes' Day" },
  { date: '2026-04-03', reason: 'Good Friday' },
  { date: '2026-04-06', reason: 'Easter Monday' },
  { date: '2026-04-07', reason: 'Genocide against the Tutsi Memorial Day' },
  { date: '2026-05-01', reason: 'Labour Day' },
  { date: '2026-07-01', reason: 'Independence Day' },
  { date: '2026-07-04', reason: 'Liberation Day' },
  { date: '2026-08-07', reason: 'Umuganura Day' },
  { date: '2026-08-15', reason: 'Assumption Day' },
  { date: '2026-12-25', reason: 'Christmas Day' },
  { date: '2026-12-26', reason: 'Boxing Day' },
];

const builtinByDate = new Map(RWANDA_HOLIDAYS.map((h) => [h.date, h.reason]));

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

export const builtinHolidayReason = (value: Date | string): string | undefined =>
  builtinByDate.get(localDateKey(value));

export const getPublicHolidays = async (
  start: Date,
  end: Date
): Promise<Map<string, string | undefined>> => {
  const map = new Map<string, string | undefined>();
  for (const h of RWANDA_HOLIDAYS) {
    const [y, m, d] = h.date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt >= start && dt <= end) map.set(`${y}-${m - 1}-${d}`, h.reason);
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

export const ensureRwandaHolidays = async (): Promise<void> => {
  for (const h of RWANDA_HOLIDAYS) {
    const [y, m, d] = h.date.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    // eslint-disable-next-line no-await-in-loop
    await DayOff.updateOne({ date }, { $setOnInsert: { date, reason: h.reason } }, { upsert: true });
  }
};
