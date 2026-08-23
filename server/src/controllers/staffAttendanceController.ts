import { Request, Response } from 'express';
import StaffAttendance from '../models/StaffAttendance';
import User from '../models/User';
import DayOff from '../models/DayOff';
import { AuthRequest } from '../middleware/auth';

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
    const staffIds = staff.map((s) => s._id);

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
            ? { id: r._id.toString(), status: r.status, remarks: r.remarks }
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
          ? { id: todayRecord._id.toString(), status: todayRecord.status, remarks: todayRecord.remarks }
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

export const markStaffAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const user = await User.findById(userId);
    if (!user || !STAFF_ROLES.includes(user.role)) {
      return res.status(403).json({ message: 'Only DOS, DOD, and School Bursar can mark staff attendance' });
    }

    const date = toDate(String(req.body.date || ''));
    if (!date) return res.status(400).json({ message: 'A valid date is required' });

    if (isWeekend(date)) {
      return res.status(400).json({ message: 'Cannot mark attendance on weekends' });
    }

    if (await isDayOff(date)) {
      return res.status(400).json({ message: 'Cannot mark attendance on a day off' });
    }

    const today = new Date();
    if (date.toDateString() !== today.toDateString()) {
      return res.status(400).json({ message: 'You can only mark attendance for today' });
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const record = await StaffAttendance.findOneAndUpdate(
      { userId, date: { $gte: dayStart, $lte: dayEnd } },
      {
        userId,
        date: dayStart,
        status: 'PRESENT',
        remarks: req.body.remarks || 'Self-marked',
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ record, message: 'Attendance marked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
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
