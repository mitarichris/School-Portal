import { Request, Response } from 'express';
import AttendanceQrSetting from '../models/AttendanceQrSetting';
import StaffAttendance from '../models/StaffAttendance';
import TeacherAttendance from '../models/TeacherAttendance';
import Teacher from '../models/Teacher';
import User from '../models/User';

import { AuthRequest } from '../middleware/auth';
import { makeToken, dayBounds, parseDate, isWeekend, distanceMeters } from '../utils/attendanceQr';
import { isPublicHoliday as isDayOff } from '../utils/holidays';
import { getTeacherDaySchedule } from '../utils/workSchedule';

const STAFF_ROLES = ['DOS', 'DOD', 'BURSAR'];
const VALID_ACTIONS = ['CLOCK_IN', 'BREAK_IN', 'BREAK_OUT', 'CLOCK_OUT'] as const;
type ScanAction = typeof VALID_ACTIONS[number];
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const getOrCreateSetting = async () => {
  let s = await AttendanceQrSetting.findOne({ key: 'default' });
  if (!s) {
    s = await AttendanceQrSetting.create({ key: 'default', token: makeToken(), tokenExpiresAt: new Date(Date.now() + TOKEN_TTL_MS), radiusMeters: 150 });
  }
  return s;
};

const ensureFreshToken = async (s: any) => {
  if (!s.tokenExpiresAt || s.tokenExpiresAt.getTime() < Date.now()) {
    s.token = makeToken();
    s.tokenExpiresAt = new Date(Date.now() + TOKEN_TTL_MS);
    await s.save();
  }
  return s;
};

const validateScan = async (req: AuthRequest, res: Response) => {
  const token = String(req.body.token || '');
  if (!token) { res.status(400).json({ message: 'QR token is required' }); return null; }
  const setting = await getOrCreateSetting();
  if (setting.token !== token || setting.tokenExpiresAt.getTime() < Date.now()) {
    res.status(400).json({ message: 'QR code is invalid or expired. Scan the current code at school.' });
    return null;
  }
  if (setting.schoolLat == null || setting.schoolLng == null) {
    res.status(400).json({ message: 'School location is not configured. Ask admin to set it.' });
    return null;
  }
  const lat = Number(req.body.lat);
  const lng = Number(req.body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ message: 'Your location is required. Allow location access and try again.' });
    return null;
  }
  const dist = distanceMeters(lat, lng, setting.schoolLat, setting.schoolLng);
  const radius = setting.radiusMeters || 150;
  if (dist > radius) {
    res.status(403).json({ message: `You must be at school to scan attendance (${Math.round(dist)}m away, allowed ${radius}m).` });
    return null;
  }
  return setting;
};

type ScanRecordLike = { workStatus?: string; clockInAt?: Date; breakInAt?: Date; breakOutAt?: Date; clockOutAt?: Date };

const allowedActions = (r: ScanRecordLike | null, breakNeeded: boolean) => ({
  CLOCK_IN: !r?.clockInAt,
  BREAK_IN: !!r?.clockInAt && !r.breakInAt && !r.clockOutAt && breakNeeded,
  BREAK_OUT: !!r?.breakInAt && !r.breakOutAt && !r.clockOutAt,
  CLOCK_OUT: !!r?.clockInAt && !r.clockOutAt && (!r.breakInAt || !!r.breakOutAt),
});

const nextAction = (r: ScanRecordLike | null, breakNeeded: boolean) => {
  if (!r || !r.clockInAt) return 'CLOCK_IN';
  if (r.clockOutAt) return 'DONE';
  if (!r.breakInAt) return breakNeeded ? 'BREAK_IN' : 'CLOCK_OUT';
  if (!r.breakOutAt) return 'BREAK_OUT';
  return 'CLOCK_OUT';
};

const invalidActionMessage = (action: ScanAction, r: ScanRecordLike | null, breakNeeded: boolean) => {
  if (action === 'CLOCK_IN') return r?.clockOutAt ? 'You have already clocked out for today.' : 'You have already clocked in today.';
  if (action === 'BREAK_IN') {
    if (!breakNeeded) return 'No break is needed for your shift today. You can clock out directly.';
    if (!r?.clockInAt) return 'Clock in before starting a break.';
    if (r.clockOutAt) return 'You have already clocked out for today.';
    return 'You have already started a break.';
  }
  if (action === 'BREAK_OUT') {
    if (!r?.clockInAt) return 'Clock in before ending a break.';
    return 'You are not currently on a break.';
  }
  if (!r?.clockInAt) return 'Clock in before clocking out.';
  if (r.clockOutAt) return 'You have already clocked out for today.';
  return 'Please end your break before clocking out.';
};

const applyScanAction = async (
  Model: any,
  record: any,
  action: ScanAction,
  now: Date,
  baseFields: Record<string, unknown>
) => {
  if (!record) {
    return Model.create({ ...baseFields, date: dayBounds(now).start, status: 'PRESENT', workStatus: 'CLOCKED_IN', clockInAt: now, remarks: 'QR scan' });
  }
  if (action === 'CLOCK_IN') { record.clockInAt = now; record.workStatus = 'CLOCKED_IN'; record.status = record.status || 'PRESENT'; }
  else if (action === 'BREAK_IN') { record.breakInAt = now; record.workStatus = 'ON_BREAK'; }
  else if (action === 'BREAK_OUT') { record.breakOutAt = now; record.workStatus = 'CLOCKED_IN'; }
  else if (action === 'CLOCK_OUT') { record.clockOutAt = now; record.workStatus = 'CLOCKED_OUT'; }
  await record.save();
  return record;
};

export const getQrSetting = async (_req: AuthRequest, res: Response) => {
  try {
    const s = await ensureFreshToken(await getOrCreateSetting());
    res.json({ token: s.token, tokenExpiresAt: s.tokenExpiresAt, schoolLat: s.schoolLat, schoolLng: s.schoolLng, radiusMeters: s.radiusMeters, scanPath: `/attendance/scan?token=${s.token}` });
  } catch { res.status(500).json({ message: 'Server error' }); }
};

export const refreshQrToken = async (req: AuthRequest, res: Response) => {
  try {
    const s = await getOrCreateSetting();
    s.token = makeToken();
    s.tokenExpiresAt = new Date(Date.now() + TOKEN_TTL_MS);
    s.updatedBy = req.user?.id as any;
    await s.save();
    res.json({ token: s.token, tokenExpiresAt: s.tokenExpiresAt, schoolLat: s.schoolLat, schoolLng: s.schoolLng, radiusMeters: s.radiusMeters, scanPath: `/attendance/scan?token=${s.token}` });
  } catch { res.status(500).json({ message: 'Server error' }); }
};

export const updateQrSetting = async (req: AuthRequest, res: Response) => {
  try {
    const s = await getOrCreateSetting();
    if (req.body.schoolLat !== undefined) s.schoolLat = req.body.schoolLat === '' || req.body.schoolLat === null ? undefined : Number(req.body.schoolLat);
    if (req.body.schoolLng !== undefined) s.schoolLng = req.body.schoolLng === '' || req.body.schoolLng === null ? undefined : Number(req.body.schoolLng);
    if (req.body.radiusMeters !== undefined) s.radiusMeters = Math.max(20, Number(req.body.radiusMeters) || 150);
    s.updatedBy = req.user?.id as any;
    await s.save();
    const fresh = await ensureFreshToken(s);
    res.json({ token: fresh.token, tokenExpiresAt: fresh.tokenExpiresAt, schoolLat: fresh.schoolLat, schoolLng: fresh.schoolLng, radiusMeters: fresh.radiusMeters, scanPath: `/attendance/scan?token=${fresh.token}` });
  } catch { res.status(500).json({ message: 'Server error' }); }
};

export const scanStaffAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!.id);
    if (!user || !STAFF_ROLES.includes(user.role)) return res.status(403).json({ message: 'Not authorized' });
    const ok = await validateScan(req, res); if (!ok) return;
    const now = new Date();
    if (isWeekend(now)) return res.status(400).json({ message: 'Cannot mark attendance on weekends' });
    if (await isDayOff(now)) return res.status(400).json({ message: 'Cannot mark attendance on a day off' });
    const { start, end } = dayBounds(now);
    const record = await StaffAttendance.findOne({ userId: user._id, date: { $gte: start, $lte: end } });
    const requested = req.body.action as string | undefined;
    const action: ScanAction | 'DONE' = requested && (VALID_ACTIONS as readonly string[]).includes(requested)
      ? (requested as ScanAction)
      : nextAction(record, true);
    if (action === 'DONE') return res.status(400).json({ message: 'You have already clocked out for today' });
    if (!allowedActions(record, true)[action]) {
      return res.status(400).json({ message: invalidActionMessage(action, record, true) });
    }
    const updated = await applyScanAction(StaffAttendance, record, action, now, { userId: user._id });
    const msg = action === 'CLOCK_IN' ? 'Clocked in successfully' : action === 'BREAK_IN' ? 'Break started' : action === 'BREAK_OUT' ? 'Break ended' : 'Clocked out successfully';
    res.json({ message: msg, action, record: updated });
  } catch { res.status(500).json({ message: 'Server error' }); }
};

export const scanTeacherAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user!.id });
    if (!teacher) return res.status(403).json({ message: 'Teacher profile not found' });
    const ok = await validateScan(req, res); if (!ok) return;
    const now = new Date();
    if (await isDayOff(now)) return res.status(400).json({ message: 'Cannot mark attendance on a day off' });
    const { start, end } = dayBounds(now);
    const record = await TeacherAttendance.findOne({ teacherId: teacher._id, date: { $gte: start, $lte: end } });
    const schedule = await getTeacherDaySchedule(teacher._id, now);
    const breakNeeded = schedule ? schedule.breakNeeded : false;
    const requested = req.body.action as string | undefined;
    const action: ScanAction | 'DONE' = requested && (VALID_ACTIONS as readonly string[]).includes(requested)
      ? (requested as ScanAction)
      : nextAction(record, breakNeeded);
    if (action === 'DONE') return res.status(400).json({ message: 'You have already clocked out for today' });
    if (!allowedActions(record, breakNeeded)[action]) {
      return res.status(400).json({ message: invalidActionMessage(action, record, breakNeeded) });
    }
    const updated = await applyScanAction(TeacherAttendance, record, action, now, { teacherId: teacher._id, recordedById: req.user?.id as any });
    const msg = action === 'CLOCK_IN' ? 'Clocked in successfully' : action === 'BREAK_IN' ? 'Break started' : action === 'BREAK_OUT' ? 'Break ended' : 'Clocked out successfully';
    res.json({ message: msg, action, record: updated, breakNeeded, schedule });
  } catch { res.status(500).json({ message: 'Server error' }); }
};

export const getMyStaffScanStatus = async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const { start, end } = dayBounds(now);
    const record = await StaffAttendance.findOne({ userId: req.user!.id, date: { $gte: start, $lte: end } });
    const breakNeeded = true;
    res.json({ record, nextAction: nextAction(record, breakNeeded), breakNeeded, schedule: null, allowed: allowedActions(record, breakNeeded), isWeekend: isWeekend(now), isDayOff: await isDayOff(now) });
  } catch { res.status(500).json({ message: 'Server error' }); }
};

export const getMyTeacherScanStatus = async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const teacher = await Teacher.findOne({ userId: req.user!.id }).select('_id');
    if (!teacher) return res.status(403).json({ message: 'Not authorized' });
    const schedule = await getTeacherDaySchedule(teacher._id, now);
    const breakNeeded = schedule ? schedule.breakNeeded : false;
    const { start, end } = dayBounds(now);
    const record = await TeacherAttendance.findOne({ teacherId: teacher._id, date: { $gte: start, $lte: end } });
    res.json({ record, nextAction: nextAction(record, breakNeeded), breakNeeded, schedule, allowed: allowedActions(record, breakNeeded), isDayOff: await isDayOff(now) });
  } catch { res.status(500).json({ message: 'Server error' }); }
};
