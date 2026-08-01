import { Request, Response } from 'express';
import Exam from '../models/Exam';

export const getExams = async (_req: Request, res: Response) => {
  try {
    const exams = await Exam.find().populate('teacherId').populate('courseId').populate('subjectId').sort({ examDate: -1 });
    res.json({ exams });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getExam = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const exam = await Exam.findById(id).populate('teacherId').populate('courseId').populate('subjectId');
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    res.json({ exam });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createExam = async (req: Request, res: Response) => {
  try {
    const { title, description, examDate, duration, maxScore, type, teacherId, courseId, subjectId } = req.body;
    const exam = await Exam.create({
      title, description, type,
      examDate: examDate ? new Date(examDate) : undefined,
      duration: duration ? parseInt(duration) : undefined,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      teacherId, courseId: courseId || undefined, subjectId: subjectId || undefined,
    });
    const populated = await Exam.findById(exam._id).populate('teacherId').populate('courseId').populate('subjectId');
    res.status(201).json({ exam: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateExam = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, description, examDate, duration, maxScore, type, courseId, subjectId } = req.body;
    const exam = await Exam.findByIdAndUpdate(id, {
      title, description, type,
      examDate: examDate ? new Date(examDate) : undefined,
      duration: duration ? parseInt(duration) : undefined,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      courseId: courseId || undefined,
      subjectId: subjectId || undefined,
    }, { new: true });
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    const populated = await Exam.findById(exam._id).populate('teacherId').populate('courseId').populate('subjectId');
    res.json({ exam: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteExam = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Exam.findByIdAndDelete(id);
    res.json({ message: 'Exam deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
