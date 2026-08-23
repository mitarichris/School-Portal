import { Request, Response } from 'express';
import Attendance from '../models/Attendance';
import DayOff from '../models/DayOff';
import Student from '../models/Student';
import Parent from '../models/Parent';
import Course from '../models/Course';
import Enrollment from '../models/Enrollment';
import { AuthRequest } from '../middleware/auth';
import { resolveTeacherCourseIds, teacherCanAccessCourse, teacherHasSessionToday } from '../utils/teacherScope';

const TERMS = ['Term 1', 'Term 2', 'Term 3'];

const normalizeTerm = (term?: string): string | undefined => {
  if (!term) return undefined;
  const t = String(term).trim().toLowerCase().replace('term', '').trim();
  const num = parseInt(t, 10);
  if (isNaN(num) || num < 1 || num > 3) return undefined;
  return `Term ${num}`;
};

const isDayOff = async (date: Date): Promise<boolean> => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  const dayOff = await DayOff.findOne({ date: { $gte: start, $lte: end } });
  return !!dayOff;
};

export const getAttendanceRecords = async (req: AuthRequest, res: Response) => {
  try {
    if (!['ADMIN', 'DOS', 'DOD', 'TEACHER'].includes(req.user?.role || '')) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const filter: Record<string, any> = {};
    if (req.user?.role === 'TEACHER') {
      const courseIds = await resolveTeacherCourseIds(req);
      if (courseIds && courseIds.length) filter.courseId = { $in: courseIds };
    }
    const records = await Attendance.find(filter)
      .populate({ path: 'studentId', populate: { path: 'userId', select: 'firstName lastName' } })
      .populate('courseId')
      .sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const courseId = String(req.params.courseId);
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const { date } = req.query;
    const filter: Record<string, any> = { courseId };
    if (date) filter.date = new Date(String(date));
    const records = await Attendance.find(filter)
      .populate({ path: 'studentId', populate: { path: 'userId', select: 'firstName lastName' } })
      .populate('courseId')
      .sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const markAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const { studentId, courseId, status, date, term, remarks } = req.body;
    if (!courseId) return res.status(400).json({ message: 'Course is required' });

    const attendanceDate = new Date(date);
    const today = new Date();
    if (attendanceDate.toDateString() !== today.toDateString()) {
      return res.status(400).json({ message: 'Attendance can only be marked for today' });
    }
    if (await isDayOff(attendanceDate)) {
      return res.status(400).json({ message: 'Cannot mark attendance on a day off' });
    }

    if (req.user?.role === 'TEACHER' && !(await teacherCanAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized to mark attendance for this course' });
    }
    if (req.user?.role === 'TEACHER' && !(await teacherHasSessionToday(req.user.id, courseId))) {
      return res.status(403).json({ message: 'You can only mark attendance for a class you are scheduled to teach today' });
    }
    if (req.user?.role === 'TEACHER') {
      const enrolled = await Enrollment.findOne({ studentId, courseId });
      if (!enrolled) return res.status(400).json({ message: 'Student is not enrolled in this course' });
    }
    const record = await Attendance.create({
      studentId, courseId, status,
      date: new Date(date),
      term: normalizeTerm(term),
      remarks,
    });
    const populated = await Attendance.findById(record._id)
      .populate({ path: 'studentId', populate: { path: 'userId', select: 'firstName lastName' } })
      .populate('courseId');
    res.status(201).json({ record: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Attendance already marked for this student, course, and date' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { status, remarks } = req.body;
    const existing = await Attendance.findById(id);
    if (!existing) return res.status(404).json({ message: 'Attendance record not found' });
    if (req.user?.role === 'TEACHER' && !(await teacherCanAccessCourse(req, existing.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this record' });
    }
    const record = await Attendance.findByIdAndUpdate(id, { status, remarks }, { new: true });
    res.json({ record });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await Attendance.findById(id);
    if (!existing) return res.status(404).json({ message: 'Attendance record not found' });
    if (req.user?.role === 'TEACHER' && !(await teacherCanAccessCourse(req, existing.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this record' });
    }
    await Attendance.findByIdAndDelete(id);
    res.json({ message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const studentId = String(req.params.studentId);
    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const role = req.user?.role;
    if (!['ADMIN', 'DOS', 'DOD'].includes(role || '')) {
      if (role === 'STUDENT') {
        const me = await Student.findOne({ userId: req.user!.id });
        if (!me || me._id.toString() !== studentId) return res.status(403).json({ message: 'Not authorized' });
      } else if (role === 'PARENT') {
        const parent = await Parent.findOne({ userId: req.user!.id });
        if (!parent || !student.parentId || student.parentId.toString() !== parent._id.toString()) {
          return res.status(403).json({ message: 'Not authorized' });
        }
      } else if (role === 'TEACHER') {
        const courseIds = await resolveTeacherCourseIds(req);
        if (!courseIds || courseIds.length === 0) return res.status(403).json({ message: 'Not authorized' });
        const enrollments = await Enrollment.find({ studentId }).select('courseId');
        const sharesCourse = enrollments.some((e) => courseIds.some((c) => c.toString() === e.courseId.toString()));
        if (!sharesCourse) return res.status(403).json({ message: 'Not authorized' });
      } else {
        return res.status(403).json({ message: 'Not authorized' });
      }
    }

    const [records, dayOffs] = await Promise.all([
      Attendance.find({ studentId }).populate('courseId').sort({ date: -1 }),
      DayOff.find(),
    ]);

    const validRecords = records.filter((r) => r.courseId);

    res.json({ records: validRecords, dayOffs });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const markBulkAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const { records, courseId, date, term } = req.body;
    if (!courseId) return res.status(400).json({ message: 'Course is required' });
    const attendanceDate = new Date(date);
    const today = new Date();
    if (attendanceDate.toDateString() !== today.toDateString()) {
      return res.status(400).json({ message: 'Attendance can only be marked for today' });
    }
    if (await isDayOff(attendanceDate)) {
      return res.status(400).json({ message: 'Cannot mark attendance on a day off' });
    }
    if (req.user?.role === 'TEACHER' && !(await teacherCanAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized to mark attendance for this course' });
    }
    if (req.user?.role === 'TEACHER' && !(await teacherHasSessionToday(req.user.id, courseId))) {
      return res.status(403).json({ message: 'You can only mark attendance for a class you are scheduled to teach today' });
    }
    if (req.user?.role === 'TEACHER') {
      const ids = records.map((r: any) => r.studentId);
      const enrolledCount = await Enrollment.countDocuments({ courseId, studentId: { $in: ids } });
      if (enrolledCount !== new Set(ids).size) {
        return res.status(400).json({ message: 'One or more students are not enrolled in this course' });
      }
    }
    const created = [];
    for (const r of records) {
      try {
        const record = await Attendance.create({
          studentId: r.studentId,
          courseId: r.courseId || courseId,
          status: r.status,
          date: new Date(r.date || date),
          term: normalizeTerm(r.term || term),
          remarks: r.remarks,
        });
        created.push(record);
      } catch (e: any) {
        if (e.code === 11000) continue;
      }
    }
    res.status(201).json({ records: created, count: created.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createDayOff = async (req: AuthRequest, res: Response) => {
  try {
    const { date, reason } = req.body;
    if (!date) return res.status(400).json({ message: 'Date is required' });
    const dayOff = await DayOff.create({ date: new Date(date), reason });
    res.status(201).json({ dayOff });
  } catch (error: any) {
    if (error.code === 11000) return res.status(400).json({ message: 'Day off already set for this date' });
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseDayOffs = async (req: Request, res: Response) => {
  try {
    const dayOffs = await DayOff.find().sort({ date: -1 });
    res.json({ dayOffs });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAllDayOffs = async (req: Request, res: Response) => {
  try {
    const dayOffs = await DayOff.find().sort({ date: -1 });
    res.json({ dayOffs });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteDayOff = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await DayOff.findByIdAndDelete(id);
    res.json({ message: 'Day off deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
