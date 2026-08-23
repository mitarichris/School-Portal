import { Response } from 'express';
import Exam from '../models/Exam';
import Student from '../models/Student';
import Course from '../models/Course';
import Teacher from '../models/Teacher';
import ExamSubmission from '../models/ExamSubmission';
import { AuthRequest } from '../middleware/auth';
import { resolveTeacherCourseIds, teacherCanAccessCourse } from '../utils/teacherScope';
import { resolveStudentCourseIds, canAccessCourse, studentCanAccessCourse } from '../utils/studentScope';
import { getCourseStudents } from '../utils/courseStudents';
import { computeCompetency } from '../utils/results';

const withCounts = async (exams: any[]) => {
  return Promise.all(
    exams.map(async (exam) => {
      const count = await ExamSubmission.countDocuments({ examId: exam._id });
      return { ...exam.toObject(), _count: { submissions: count } };
    })
  );
};

const EXAM_WINDOW_HOURS = 3;

const windowEnd = (examDate?: Date): number | null => {
  if (!examDate) return null;
  return new Date(examDate).getTime() + EXAM_WINDOW_HOURS * 60 * 60 * 1000;
};

export const getExams = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.user?.role === 'STUDENT') {
      filter.courseId = { $in: await resolveStudentCourseIds(req) };
    } else {
      const courseIds = await resolveTeacherCourseIds(req);
      if (courseIds) filter.courseId = { $in: courseIds };
    }
    const exams = await Exam.find(filter).populate('teacherId').populate('courseId').sort({ examDate: -1 });
    res.json({ exams: await withCounts(exams) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseExams = async (req: AuthRequest, res: Response) => {
  try {
    const courseId = String(req.params.courseId);
    if (!(await canAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized for this course' });
    }
    const exams = await Exam.find({ courseId })
      .populate('teacherId')
      .populate('courseId')
      .sort({ examDate: -1 });
    res.json({ exams: await withCounts(exams) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getExam = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const exam = await Exam.findById(id).populate('teacherId').populate('courseId');
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    if (!(await canAccessCourse(req, exam.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this exam' });
    }
    const count = await ExamSubmission.countDocuments({ examId: id });
    res.json({ exam: { ...exam.toObject(), _count: { submissions: count } } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createExam = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, examDate, duration, maxScore, type, teacherId, courseId, fileType, fileSize } = req.body;
    if (!(await canAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized to create exams for this course' });
    }
    if (req.user?.role === 'TEACHER') {
      const teacher = await Teacher.findOne({ userId: req.user.id });
      if (teacher) {
        await Course.updateOne({ _id: courseId, teacherId: null }, { teacherId: teacher._id });
      }
    }
    const finalFileUrl = req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl;
    const exam = await Exam.create({
      title, description, type,
      fileUrl: finalFileUrl,
      fileType,
      fileSize: req.file ? req.file.size : (fileSize ? parseInt(fileSize) : undefined),
      examDate: examDate ? new Date(examDate) : undefined,
      duration: duration ? parseInt(duration) : 180,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      teacherId, courseId: courseId || undefined,
    });
    const populated = await Exam.findById(exam._id).populate('teacherId').populate('courseId');
    res.status(201).json({ exam: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateExam = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, description, examDate, duration, maxScore, type, courseId, fileType, fileSize } = req.body;
    const existing = await Exam.findById(id);
    if (!existing) return res.status(404).json({ message: 'Exam not found' });
    if (!(await canAccessCourse(req, existing.courseId?.toString())) || !(await canAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized for this exam' });
    }
    const update: Record<string, any> = {
      title, description, type,
      examDate: examDate ? new Date(examDate) : undefined,
      duration: duration ? parseInt(duration) : 180,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      courseId: courseId || undefined,
    };
    if (req.file) {
      update.fileUrl = `/uploads/${req.file.filename}`;
      update.fileSize = req.file.size;
    } else if (req.body.fileUrl) {
      update.fileUrl = req.body.fileUrl;
    }
    update.fileType = fileType;
    if (fileSize && !req.file) update.fileSize = parseInt(fileSize);
    const exam = await Exam.findByIdAndUpdate(id, update, { new: true });
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    const populated = await Exam.findById(exam._id).populate('teacherId').populate('courseId');
    res.json({ exam: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteExam = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await Exam.findById(id);
    if (!existing) return res.status(404).json({ message: 'Exam not found' });
    if (!(await canAccessCourse(req, existing.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this exam' });
    }
    await Exam.findByIdAndDelete(id);
    await ExamSubmission.deleteMany({ examId: id });
    res.json({ message: 'Exam deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getExamSubmissions = async (req: AuthRequest, res: Response) => {
  try {
    const examId = String(req.params.id);
    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    if (!(await teacherCanAccessCourse(req, exam.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this exam' });
    }
    const submissions = await ExamSubmission.find({ examId })
      .populate({ path: 'studentId', populate: { path: 'userId', select: 'firstName lastName' } })
      .sort({ submittedAt: -1 });
    res.json({ submissions });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getExamStudents = async (req: AuthRequest, res: Response) => {
  try {
    const examId = String(req.params.id);
    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    if (!exam.courseId) return res.status(400).json({ message: 'Exam has no course' });
    if (!(await teacherCanAccessCourse(req, exam.courseId.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this exam' });
    }
    const students = await getCourseStudents(exam.courseId);
    const submissions = await ExamSubmission.find({ examId });
    const subMap = new Map(submissions.map((s) => [s.studentId.toString(), s]));
    const roster = students.map((student) => {
      const submission = subMap.get(student.id) || null;
      const passed =
        submission && submission.score !== undefined && submission.score !== null
          ? computeCompetency(submission.score, exam.maxScore)
          : null;
      return {
        student,
        status: submission ? 'SUBMITTED' : 'NOT_SUBMITTED',
        submission,
        passed,
      };
    });
    res.json({ roster });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const submitExam = async (req: AuthRequest, res: Response) => {
  try {
    const examId = String(req.params.examId);
    const { content } = req.body;
    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    if (!(await studentCanAccessCourse(req, exam.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this exam' });
    }
    const now = Date.now();
    if (exam.examDate) {
      const start = new Date(exam.examDate).getTime();
      const end = windowEnd(exam.examDate)!;
      if (now < start) return res.status(400).json({ message: 'Exam has not started yet' });
      if (now > end) return res.status(400).json({ message: 'Exam submission window has passed' });
    }
    const student = await Student.findOne({ userId: req.user!.id });
    if (!student) return res.status(403).json({ message: 'Not authorized' });
    const finalFileUrl = req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl;
    const existing = await ExamSubmission.findOne({ studentId: student._id, examId });
    if (existing) {
      return res.status(400).json({ message: 'Already submitted this exam' });
    }
    const submission = await ExamSubmission.create({
      studentId: student._id,
      examId,
      fileUrl: finalFileUrl,
      content,
    });
    const populated = await ExamSubmission.findById(submission._id).populate('studentId');
    res.status(201).json({ submission: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Already submitted this exam' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const gradeExamSubmission = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { score, feedback } = req.body;
    const submission = await ExamSubmission.findById(id).populate('studentId');
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    const exam = await Exam.findById(submission.examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    if (!(await teacherCanAccessCourse(req, exam.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this submission' });
    }
    const updated = await ExamSubmission.findByIdAndUpdate(
      id,
      { score, feedback, gradedAt: new Date() },
      { new: true }
    ).populate('studentId');
    res.json({ submission: updated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
