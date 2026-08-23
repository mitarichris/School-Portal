import { Request, Response } from 'express';
import Mark from '../models/Mark';
import Course from '../models/Course';
import Submission from '../models/Submission';
import ExamSubmission from '../models/ExamSubmission';

const TERMS = ['Term 1', 'Term 2', 'Term 3'];

const normalizeTerm = (term?: string): string | undefined => {
  if (!term) return undefined;
  const t = String(term).trim().toLowerCase().replace('term', '').trim();
  const num = parseInt(t, 10);
  if (isNaN(num) || num < 1 || num > 3) return undefined;
  return `Term ${num}`;
};

const computeGrade = (score: number, totalScore?: number): string => {
  const total = totalScore && totalScore > 0 ? totalScore : 100;
  const pct = (score / total) * 100;
  if (pct > 80) return 'COMPETENT';
  if (pct >= 70) return 'GOOD';
  return 'NOT_YET_COMPETENT';
};

const avg = (values: number[]): number | null => {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
};

const round1 = (n: number): number => Math.round(n * 10) / 10;

export const getMarkSuggestion = async (req: Request, res: Response) => {
  try {
    const studentId = String(req.params.studentId);
    const courseId = String(req.params.courseId);

    const [submissions, examSubmissions] = await Promise.all([
      Submission.find({ studentId }).populate('assignmentId'),
      ExamSubmission.find({ studentId }).populate('examId'),
    ]);

    const assignmentPcts: number[] = [];
    for (const s of submissions as any[]) {
      if (s.score == null) continue;
      const assign = s.assignmentId;
      if (!assign || assign.courseId?.toString() !== courseId) continue;
      const max = assign.maxScore || assign.totalPoints || 100;
      if (!max || max <= 0) continue;
      assignmentPcts.push((s.score / max) * 100);
    }

    const examPcts: number[] = [];
    for (const s of examSubmissions as any[]) {
      if (s.score == null) continue;
      const exam = s.examId;
      if (!exam || exam.courseId?.toString() !== courseId) continue;
      const max = exam.maxScore || 100;
      if (!max || max <= 0) continue;
      examPcts.push((s.score / max) * 100);
    }

    const assignmentAvg = avg(assignmentPcts);
    const examAvg = avg(examPcts);
    const assignmentScore = assignmentAvg != null ? round1((assignmentAvg / 100) * 50) : null;
    const examScore = examAvg != null ? round1((examAvg / 100) * 50) : null;
    const totalScore = round1((assignmentScore || 0) + (examScore || 0));

    res.json({
      suggestion: {
        assignmentScore,
        examScore,
        totalScore,
        total: 100,
        assignmentCount: assignmentPcts.length,
        examCount: examPcts.length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMarks = async (_req: Request, res: Response) => {
  try {
    const marks = await Mark.find().populate('studentId').populate('courseId').populate('examId').sort({ createdAt: -1 });
    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMark = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const mark = await Mark.findById(id).populate('studentId').populate('courseId').populate('examId');
    if (!mark) return res.status(404).json({ message: 'Mark not found' });
    res.json({ mark });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createMark = async (req: Request, res: Response) => {
  try {
    const { score, totalScore, assignmentScore, examScore, remarks, term, academicYear, studentId, courseId, examId } = req.body;
    if (!courseId) return res.status(400).json({ message: 'Course is required' });
    const course = await Course.findById(courseId);
    if (!course) return res.status(400).json({ message: 'Course not found' });
    const finalTerm = normalizeTerm(term);
    if (!finalTerm) return res.status(400).json({ message: 'Term must be Term 1, Term 2, or Term 3' });
    const numScore = Number(score);
    const numTotal = totalScore ? Number(totalScore) : undefined;
    const mark = await Mark.create({
      score: numScore,
      totalScore: numTotal,
      assignmentScore: assignmentScore != null ? Number(assignmentScore) : undefined,
      examScore: examScore != null ? Number(examScore) : undefined,
      grade: computeGrade(numScore, numTotal),
      remarks,
      term: finalTerm,
      academicYear,
      studentId,
      courseId,
      examId: examId || undefined,
    });
    const populated = await Mark.findById(mark._id).populate('studentId').populate('courseId');
    res.status(201).json({ mark: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Mark already exists for this student, course, and term' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateMark = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { score, totalScore, assignmentScore, examScore, remarks, term, academicYear } = req.body;
    const mark = await Mark.findByIdAndUpdate(id, {
      score: score !== undefined ? Number(score) : undefined,
      totalScore: totalScore !== undefined ? Number(totalScore) : undefined,
      assignmentScore: assignmentScore !== undefined ? Number(assignmentScore) : undefined,
      examScore: examScore !== undefined ? Number(examScore) : undefined,
      grade: score !== undefined ? computeGrade(Number(score), totalScore ? Number(totalScore) : undefined) : undefined,
      remarks,
      term: normalizeTerm(term),
      academicYear,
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
    const marks = await Mark.find({ studentId }).populate('courseId').populate('examId').sort({ term: 1 });
    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseMarks = async (req: Request, res: Response) => {
  try {
    const courseId = String(req.params.courseId);
    const marks = await Mark.find({ courseId }).populate('studentId').sort({ term: 1 });
    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
