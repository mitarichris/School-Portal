import { Request, Response } from 'express';
import Discipline from '../models/Discipline';
import Student from '../models/Student';
import Parent from '../models/Parent';
import { AuthRequest } from '../middleware/auth';

export const DISCIPLINE_TOTAL = 40;

export const getDisciplineSummary = async (studentId: string) => {
  const records = await Discipline.find({ studentId }).sort({ date: -1 });
  const totalDeducted = records.reduce((sum, r) => sum + (r.marksDeducted || 0), 0);
  return {
    records,
    totalDeducted,
    remaining: Math.max(0, DISCIPLINE_TOTAL - totalDeducted),
  };
};

export const getDisciplineRecords = async (req: AuthRequest, res: Response) => {
  try {
    if (!['ADMIN', 'DOS', 'DOD', 'TEACHER'].includes(req.user?.role || '')) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const records = await Discipline.find()
      .populate({
        path: 'studentId',
        populate: [
          { path: 'userId', select: 'firstName lastName' },
          { path: 'departmentId', select: 'name code' },
        ],
      })
      .sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentDiscipline = async (req: AuthRequest, res: Response) => {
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
      } else {
        return res.status(403).json({ message: 'Not authorized' });
      }
    }

    const summary = await getDisciplineSummary(studentId);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getDisciplineRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const record = await Discipline.findById(id).populate('studentId');
    if (!record) return res.status(404).json({ message: 'Discipline record not found' });
    res.json({ record });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createDisciplineRecord = async (req: AuthRequest, res: Response) => {
  try {
    const { studentId, incident, description, severity, action, marksDeducted, date } = req.body;
    const student = await Student.findById(studentId);
    if (!student) return res.status(400).json({ message: 'Student not found' });
    const deduction = marksDeducted !== undefined ? Math.max(0, Number(marksDeducted)) : 0;
    const record = await Discipline.create({
      studentId,
      incident,
      description,
      severity,
      action,
      marksDeducted: deduction,
      date: date ? new Date(date) : undefined,
      recordedById: req.user?.id,
    });
    const populated = await Discipline.findById(record._id).populate({
      path: 'studentId',
      populate: [
        { path: 'userId', select: 'firstName lastName' },
        { path: 'departmentId', select: 'name code' },
      ],
    });
    const summary = await getDisciplineSummary(studentId);
    res.status(201).json({ record: populated, summary });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateDisciplineRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { incident, description, severity, action, marksDeducted, date } = req.body;
    const record = await Discipline.findByIdAndUpdate(id, {
      incident,
      description,
      severity,
      action,
      marksDeducted: marksDeducted !== undefined ? Math.max(0, Number(marksDeducted)) : undefined,
      date: date ? new Date(date) : undefined,
    }, { new: true });
    if (!record) return res.status(404).json({ message: 'Discipline record not found' });
    res.json({ record });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteDisciplineRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const record = await Discipline.findById(id);
    if (!record) return res.status(404).json({ message: 'Discipline record not found' });
    await Discipline.findByIdAndDelete(id);
    res.json({ message: 'Discipline record deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
