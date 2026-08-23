import { Request, Response } from 'express';
import Timetable from '../models/Timetable';
import Teacher from '../models/Teacher';
import Student from '../models/Student';
import { AuthRequest } from '../middleware/auth';

const populateQuery = [
  { path: 'courseId', select: 'name code level' },
  { path: 'departmentId', select: 'name code' },
  { path: 'teacherId', populate: { path: 'userId', select: 'firstName lastName' } },
];

export const getTimetables = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.level) filter.level = String(req.query.level);
    if (req.query.departmentId) filter.departmentId = String(req.query.departmentId);
    const entries = await Timetable.find(filter).populate(populateQuery).sort({ day: 1, startTime: 1 });
    res.json({ timetables: entries });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMyTimetable = async (req: AuthRequest, res: Response) => {
  try {
    const teacher = await Teacher.findOne({ userId: req.user!.id });
    if (!teacher) return res.status(403).json({ message: 'Not authorized' });
    const entries = await Timetable.find({ teacherId: teacher._id })
      .populate(populateQuery)
      .sort({ day: 1, startTime: 1 });
    res.json({ timetables: entries });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTeacherTimetable = async (req: Request, res: Response) => {
  try {
    const teacherId = String(req.params.teacherId);
    const entries = await Timetable.find({ teacherId })
      .populate(populateQuery)
      .sort({ day: 1, startTime: 1 });
    res.json({ timetables: entries });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentTimetable = async (req: AuthRequest, res: Response) => {
  try {
    const student = await Student.findOne({ userId: req.user!.id });
    if (!student) return res.status(403).json({ message: 'Not authorized' });
    const entries = await Timetable.find({ level: student.level, departmentId: student.departmentId })
      .populate(populateQuery)
      .sort({ day: 1, startTime: 1 });
    res.json({ timetables: entries });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createTimetableEntry = async (req: Request, res: Response) => {
  try {
    const { departmentId, level, day, startTime, endTime, courseId, teacherId } = req.body;
    if (!departmentId || !level || !day || !startTime || !endTime || !courseId || !teacherId) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    const entry = await Timetable.create({ departmentId, level, day, startTime, endTime, courseId, teacherId });
    const populated = await Timetable.findById(entry._id).populate(populateQuery);
    res.status(201).json({ timetable: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A session already exists for this class, day and start time' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateTimetableEntry = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { departmentId, level, day, startTime, endTime, courseId, teacherId } = req.body;
    const updates: Record<string, any> = {};
    if (departmentId) updates.departmentId = departmentId;
    if (level) updates.level = level;
    if (day) updates.day = day;
    if (startTime) updates.startTime = startTime;
    if (endTime) updates.endTime = endTime;
    if (courseId) updates.courseId = courseId;
    if (teacherId) updates.teacherId = teacherId;

    const entry = await Timetable.findByIdAndUpdate(id, updates, { new: true }).populate(populateQuery);
    if (!entry) return res.status(404).json({ message: 'Timetable entry not found' });
    res.json({ timetable: entry });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A session already exists for this class, day and start time' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteTimetableEntry = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const entry = await Timetable.findByIdAndDelete(id);
    if (!entry) return res.status(404).json({ message: 'Timetable entry not found' });
    res.json({ message: 'Timetable entry deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
