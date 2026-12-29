import { Request, Response } from 'express';
import TeacherAttendance from '../models/TeacherAttendance';
import Timetable from '../models/Timetable';
import Teacher from '../models/Teacher';
import DayOff from '../models/DayOff';
import { AuthRequest } from '../middleware/auth';
import { buildTimesheet } from '../utils/timesheet';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const teacherPopulate = [{ path: 'teacherId', populate: { path: 'userId', select: 'firstName lastName' } }];

const toDate = (value?: string): Date | undefined => {
  if (!value) return undefined;
  const parts = value.split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return isNaN(d.getTime()) ? undefined : d;
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? undefined : d;
};

const normalizeTerm = (term?: string): string | undefined => {
  if (!term) return undefined;
  const t = String(term).trim().toLowerCase().replace('term', '').trim();
  if (['1', '2', '3'].includes(t)) return `Term ${t}`;
  return undefined;
};

const isDayOff = async (date: Date): Promise<boolean> => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  const dayOff = await DayOff.findOne({ date: { $gte: start, $lte: end } });
  return !!dayOff;
};

export const getTeacherAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.date) filter.date = new Date(String(req.query.date));
    if (req.query.teacherId) filter.teacherId = String(req.query.teacherId);
    const records = await TeacherAttendance.find(filter).populate(teacherPopulate).sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getExpectedTeachers = async (req: Request, res: Response) => {
  try {
    const date = toDate(String(req.query.date || ''));
    if (!date) return res.status(400).json({ message: 'A valid date is required' });
    const day = WEEKDAYS[date.getDay()];

    const sessions = await Timetable.find({ day })
      .populate({ path: 'teacherId', populate: { path: 'userId', select: 'firstName lastName' } })
      .populate('courseId', 'name code level');

    const teacherMap = new Map<string, any>();
    for (const s of sessions) {
      const teacherId = s.teacherId && typeof s.teacherId === 'object'
        ? (s.teacherId as any)._id.toString()
        : String(s.teacherId || '');
      if (!teacherId || !s.teacherId) continue;
      const existing = teacherMap.get(teacherId);
      if (existing) {
        existing.sessions.push({ id: s._id, startTime: s.startTime, endTime: s.endTime, course: s.courseId });
      } else {
        teacherMap.set(teacherId, {
          teacherId,
          teacher: s.teacherId,
          sessions: [{ id: s._id, startTime: s.startTime, endTime: s.endTime, course: s.courseId }],
        });
      }
    }

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const records = await TeacherAttendance.find({ date: { $gte: start, $lte: end } });
    const statusByTeacher = new Map(records.map((r) => [r.teacherId.toString(), r]));

    const expected = Array.from(teacherMap.values())
      .sort((a, b) => (a.teacher?.userId?.firstName || '').localeCompare(b.teacher?.userId?.firstName || ''))
      .map((e) => ({
        teacherId: e.teacherId,
        teacher: e.teacher,
        sessions: e.sessions,
        record: statusByTeacher.get(e.teacherId)
          ? {
              id: statusByTeacher.get(e.teacherId)!._id.toString(),
              status: statusByTeacher.get(e.teacherId)!.status,
              workStatus: statusByTeacher.get(e.teacherId)!.workStatus,
              clockInAt: statusByTeacher.get(e.teacherId)!.clockInAt,
              breakInAt: statusByTeacher.get(e.teacherId)!.breakInAt,
              breakOutAt: statusByTeacher.get(e.teacherId)!.breakOutAt,
              clockOutAt: statusByTeacher.get(e.teacherId)!.clockOutAt,
              term: statusByTeacher.get(e.teacherId)!.term,
              remarks: statusByTeacher.get(e.teacherId)!.remarks,
            }
          : null,
      }));

    res.json({ date: date.toISOString(), day, expected });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMyTeacherAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user!.id });
    if (!teacher) return res.status(403).json({ message: 'Not authorized' });
    const records = await TeacherAttendance.find({ teacherId: teacher._id }).sort({ date: -1 });

    const today = new Date();
    const day = WEEKDAYS[today.getDay()];
    const sessions = await Timetable.find({ day, teacherId: teacher._id })
      .populate('courseId', 'name code level')
      .sort({ startTime: 1 });

    const dayStart = new Date(today);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(today);
    dayEnd.setHours(23, 59, 59, 999);
    const todayRecord = await TeacherAttendance.findOne({ teacherId: teacher._id, date: { $gte: dayStart, $lte: dayEnd } });

    res.json({
      records,
      today: {
        expected: sessions.length > 0,
        sessions: sessions.map((s) => ({
          id: s._id.toString(),
          startTime: s.startTime,
          endTime: s.endTime,
          course: s.courseId,
        })),
        record: todayRecord
          ? {
              id: todayRecord._id.toString(),
              status: todayRecord.status,
              workStatus: todayRecord.workStatus,
              clockInAt: todayRecord.clockInAt,
              breakInAt: todayRecord.breakInAt,
              breakOutAt: todayRecord.breakOutAt,
              clockOutAt: todayRecord.clockOutAt,
              term: todayRecord.term,
              remarks: todayRecord.remarks,
            }
          : null,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMyTeacherTimesheet = async (req: AuthRequest, res: Response) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user!.id });
    if (!teacher) return res.status(403).json({ message: 'Not authorized' });
    const month = String(req.query.month || '').trim() || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ message: 'Month must be YYYY-MM' });
    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const end = new Date(y, m, 0, 23, 59, 59, 999);
    const records = await TeacherAttendance.find({ teacherId: teacher._id, date: { $gte: start, $lte: end } }).sort({ date: 1 });
    const timesheet = await buildTimesheet(month, records as any);
    res.json({ timesheet });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTeacherTimesheet = async (req: Request, res: Response) => {
  try {
    const teacherId = String(req.query.teacherId || '');
    if (!teacherId) return res.status(400).json({ message: 'teacherId is required' });
    const month = String(req.query.month || '').trim() || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ message: 'Month must be YYYY-MM' });
    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const end = new Date(y, m, 0, 23, 59, 59, 999);
    const records = await TeacherAttendance.find({ teacherId, date: { $gte: start, $lte: end } }).sort({ date: 1 });
    const timesheet = await buildTimesheet(month, records as any);
    res.json({ timesheet, teacherId });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const markMyAttendance = async (_req: AuthRequest, res: Response) => {
  return res.status(403).json({ message: 'Self-marking is disabled. Scan the school attendance QR code to clock in.' });
};

export const markTeacherAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const { teacherId, date, status, term, remarks } = req.body;
    if (!teacherId || !date || !status) {
      return res.status(400).json({ message: 'Teacher, date and status are required' });
    }
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

    const attendanceDate = new Date(date);
    if (await isDayOff(attendanceDate)) {
      return res.status(400).json({ message: 'Cannot mark attendance on a day off' });
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const record = await TeacherAttendance.findOneAndUpdate(
      { teacherId, date: { $gte: dayStart, $lte: dayEnd } },
      { teacherId, date: dayStart, status, term: normalizeTerm(term), remarks, recordedById: req.user?.id },
      { upsert: true, new: true }
    ).populate(teacherPopulate);

    res.status(201).json({ record });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteTeacherAttendance = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const record = await TeacherAttendance.findByIdAndDelete(id);
    if (!record) return res.status(404).json({ message: 'Attendance record not found' });
    res.json({ message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
