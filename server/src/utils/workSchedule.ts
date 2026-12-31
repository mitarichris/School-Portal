import Timetable from '../models/Timetable';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const BREAK_REQUIRED_AFTER_MINUTES = 4 * 60; // shifts over 4h expect a break

export interface DaySchedule {
  startTime: string;
  endTime: string;
  spanMinutes: number;
  sessionCount: number;
  breakNeeded: boolean;
}

const parseMinutes = (value: string): number | null => {
  const s = String(value || '').trim();
  const m24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = Number(m24[1]);
    const m = Number(m24[2]);
    if (h >= 0 && h < 24 && m >= 0 && m < 60) return h * 60 + m;
    return null;
  }
  const m12 = s.match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/);
  if (m12) {
    let h = Number(m12[1]) % 12;
    const m = Number(m12[2]);
    if (m12[3].toUpperCase() === 'PM') h += 12;
    if (m >= 0 && m < 60) return h * 60 + m;
  }
  return null;
};

const formatHm = (mins: number) =>
  `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

export const getTeacherDaySchedule = async (teacherId: unknown, date: Date): Promise<DaySchedule | null> => {
  const day = WEEKDAYS[date.getDay()];
  const sessions = await Timetable.find({ day, teacherId }).select('startTime endTime').lean();
  let minStart = Infinity;
  let maxEnd = -Infinity;
  let count = 0;
  for (const s of sessions) {
    const start = parseMinutes(s.startTime);
    const end = parseMinutes(s.endTime);
    if (start === null || end === null || end <= start) continue;
    if (start < minStart) minStart = start;
    if (end > maxEnd) maxEnd = end;
    count++;
  }
  if (count === 0 || !Number.isFinite(minStart) || !Number.isFinite(maxEnd)) return null;
  const spanMinutes = maxEnd - minStart;
  return {
    startTime: formatHm(minStart),
    endTime: formatHm(maxEnd),
    spanMinutes,
    sessionCount: count,
    breakNeeded: spanMinutes > BREAK_REQUIRED_AFTER_MINUTES,
  };
};
