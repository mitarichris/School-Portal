import { Request, Response } from 'express';
import Mark from '../models/Mark';

export const getMarks = async (_req: Request, res: Response) => {
  try {
    const marks = await Mark.find().populate('studentId').populate('subjectId').populate('examId').sort({ createdAt: -1 });
    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMark = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const mark = await Mark.findById(id).populate('studentId').populate('subjectId').populate('examId');
    if (!mark) return res.status(404).json({ message: 'Mark not found' });
    res.json({ mark });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createMark = async (req: Request, res: Response) => {
  try {
    const { score, totalScore, grade, remarks, term, academicYear, studentId, subjectId, examId } = req.body;
    const mark = await Mark.create({
      score: Number(score),
      totalScore: totalScore ? Number(totalScore) : undefined,
      grade, remarks, term, academicYear,
      studentId, subjectId, examId: examId || undefined,
    });
    const populated = await Mark.findById(mark._id).populate('studentId').populate('subjectId');
    res.status(201).json({ mark: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Mark already exists for this student, subject, and term' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateMark = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { score, totalScore, grade, remarks, term, academicYear } = req.body;
    const mark = await Mark.findByIdAndUpdate(id, {
      score: score ? Number(score) : undefined,
      totalScore: totalScore ? Number(totalScore) : undefined,
      grade, remarks, term, academicYear,
    }, { new: true });
    if (!mark) return res.status(404).json({ message: 'Mark not found' });
    res.json({ mark });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteMark = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Mark.findByIdAndDelete(id);
    res.json({ message: 'Mark deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentMarks = async (req: Request, res: Response) => {
  try {
    const studentId = String(req.params.studentId);
    const marks = await Mark.find({ studentId }).populate('subjectId').populate('examId').sort({ term: 1 });
    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
