import { Request, Response } from 'express';
import StaffAttendance from '../models/StaffAttendance';
import User from '../models/User';
import DayOff from '../models/DayOff';
import { AuthRequest } from '../middleware/auth';
import { buildTimesheet } from '../utils/timesheet';

const STAFF_ROLES = ['DOS', 'DOD', 'BURSAR'];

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

const isWeekend = (date: Date): boolean => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

const isDayOff = async (date: Date): Promise<boolean> => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  const dayOff = await DayOff.findOne({ date: { $gte: start, $lte: end } });
  return !!dayOff;
};

export const getStaffAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.date) {
      const d = toDate(String(req.query.date));
      if (d) {
        const start = new Date(d);
        start.setHours(0, 0, 0, 0);
        const end = new Date(d);
        end.setHours(23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      }
    }
    const records = await StaffAttendance.find(filter)
      .populate({ path: 'userId', select: 'firstName lastName email role' })
      .sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getExpectedStaff = async (req: Request, res: Response) => {
  try {
    const date = toDate(String(req.query.date || ''));
    if (!date) return res.status(400).json({ message: 'A valid date is required' });

    if (isWeekend(date)) {
      return res.json({ date: date.toISOString(), expected: [], message: 'Weekend - no staff expected' });
    }

    if (await isDayOff(date)) {
      return res.json({ date: date.toISOString(), expected: [], message: 'Day off - no staff expected' });
    }

    const staff = await User.find({ role: { $in: STAFF_ROLES } }).select('firstName lastName email role');

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const records = await StaffAttendance.find({ date: { $gte: start, $lte: end } });
    const recordByUser = new Map(records.map((r) => [r.userId.toString(), r]));

    const expected = staff
      .map((s) => ({
        userId: s._id.toString(),
        user: { id: s._id.toString(), firstName: s.firstName, lastName: s.lastName, email: s.email, role: s.role },
        record: (() => {
          const r = recordByUser.get(s._id.toString());
          return r
            ? {
                id: r._id.toString(),
                status: r.status,
                workStatus: r.workStatus,
                clockInAt: r.clockInAt,
                breakInAt: r.breakInAt,
                breakOutAt: r.breakOutAt,
                clockOutAt: r.clockOutAt,
                remarks: r.remarks,
              }
            : null;
        })(),
      }))
      .sort((a, b) => (a.user.firstName || '').localeCompare(b.user.firstName || ''));

    res.json({ date: date.toISOString(), expected });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMyStaffAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const records = await StaffAttendance.find({ userId: req.user!.id }).sort({ date: -1 });

    const today = new Date();
    const dayStart = new Date(today);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(today);
    dayEnd.setHours(23, 59, 59, 999);
    const todayRecord = await StaffAttendance.findOne({ userId: req.user!.id, date: { $gte: dayStart, $lte: dayEnd } });

    const isWknd = isWeekend(today);
    const isDayOffDay = await isDayOff(today);

    res.json({
      records,
      today: {
        record: todayRecord
          ? {
              id: todayRecord._id.toString(),
              status: todayRecord.status,
              workStatus: todayRecord.workStatus,
              clockInAt: todayRecord.clockInAt,
              breakInAt: todayRecord.breakInAt,
              breakOutAt: todayRecord.breakOutAt,
              clockOutAt: todayRecord.clockOutAt,
              remarks: todayRecord.remarks,
            }
          : null,
        isWeekend: isWknd,
        isDayOff: isDayOffDay,
        canMark: !isWknd && !isDayOffDay,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMyStaffTimesheet = async (req: AuthRequest, res: Response) => {
  try {
    const month = String(req.query.month || '').trim() || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ message: 'Month must be YYYY-MM' });
    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const end = new Date(y, m, 0, 23, 59, 59, 999);
    const records = await StaffAttendance.find({ userId: req.user!.id, date: { $gte: start, $lte: end } }).sort({ date: 1 });
    const timesheet = await buildTimesheet(month, records as any);
    res.json({ timesheet });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStaffTimesheet = async (req: AuthRequest, res: Response) => {
  try {
    const month = String(req.query.month || '').trim() || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ message: 'Month must be YYYY-MM' });
    const userId = String(req.query.userId || req.user!.id);
    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const end = new Date(y, m, 0, 23, 59, 59, 999);
    const records = await StaffAttendance.find({ userId, date: { $gte: start, $lte: end } }).sort({ date: 1 });
    const timesheet = await buildTimesheet(month, records as any);
    res.json({ timesheet, userId });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const markStaffAttendance = async (_req: AuthRequest, res: Response) => {
  return res.status(403).json({ message: 'Self-marking is disabled. Scan the school attendance QR code to clock in.' });
};

export const deleteStaffAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const record = await StaffAttendance.findByIdAndDelete(id);
    if (!record) return res.status(404).json({ message: 'Attendance record not found' });
    res.json({ message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
