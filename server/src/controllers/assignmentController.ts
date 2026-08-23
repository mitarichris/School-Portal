import { Response } from 'express';
import Assignment from '../models/Assignment';
import Submission from '../models/Submission';
import Student from '../models/Student';
import Course from '../models/Course';
import Teacher from '../models/Teacher';
import { AuthRequest } from '../middleware/auth';
import { resolveTeacherCourseIds, teacherCanAccessCourse } from '../utils/teacherScope';
import { resolveStudentCourseIds, canAccessCourse, studentCanAccessCourse } from '../utils/studentScope';
import { getCourseStudents } from '../utils/courseStudents';
import { computeCompetency } from '../utils/results';

export const getAssignments = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.user?.role === 'STUDENT') {
      filter.courseId = { $in: await resolveStudentCourseIds(req) };
    } else {
      const courseIds = await resolveTeacherCourseIds(req);
      if (courseIds) filter.courseId = { $in: courseIds };
    }
    const assignments = await Assignment.find(filter).populate('teacherId').populate('courseId').sort({ createdAt: -1 });
    const assignmentsWithCount = await Promise.all(
      assignments.map(async (a) => {
        const count = await Submission.countDocuments({ assignmentId: a._id });
        return { ...a.toObject(), _count: { submissions: count } };
      })
    );
    res.json({ assignments: assignmentsWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAssignmentSubmissions = async (req: AuthRequest, res: Response) => {
  try {
    const assignmentId = String(req.params.id);
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!(await teacherCanAccessCourse(req, assignment.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this assignment' });
    }
    const submissions = await Submission.find({ assignmentId })
      .populate({ path: 'studentId', populate: { path: 'userId', select: 'firstName lastName' } })
      .sort({ submittedAt: -1 });
    res.json({ submissions });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAssignmentStudents = async (req: AuthRequest, res: Response) => {
  try {
    const assignmentId = String(req.params.id);
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!assignment.courseId) return res.status(400).json({ message: 'Assignment has no course' });
    if (!(await teacherCanAccessCourse(req, assignment.courseId.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this assignment' });
    }
    const students = await getCourseStudents(assignment.courseId);
    const submissions = await Submission.find({ assignmentId });
    const subMap = new Map(submissions.map((s) => [s.studentId.toString(), s]));
    const roster = students.map((student) => {
      const submission = subMap.get(student.id) || null;
      const passed =
        submission && submission.score !== undefined && submission.score !== null
          ? computeCompetency(submission.score, assignment.maxScore || assignment.totalPoints)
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

export const getAssignment = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const assignment = await Assignment.findById(id).populate('teacherId').populate('courseId').populate({ path: 'submissions', populate: 'studentId' });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!(await canAccessCourse(req, assignment.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this assignment' });
    }
    res.json({ assignment });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createAssignment = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, fileUrl, dueDate, maxScore, totalPoints, teacherId, courseId } = req.body;
    if (!(await teacherCanAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized to create assignments for this course' });
    }
    if (req.user?.role === 'TEACHER') {
      const teacher = await Teacher.findOne({ userId: req.user.id });
      if (teacher) {
        await Course.updateOne({ _id: courseId, teacherId: null }, { teacherId: teacher._id });
      }
    }
    const finalFileUrl = req.file ? `/uploads/${req.file.filename}` : fileUrl;
    const assignment = await Assignment.create({
      title, description, fileUrl: finalFileUrl,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      totalPoints: totalPoints ? parseInt(totalPoints) : undefined,
      teacherId, courseId: courseId || undefined,
    });
    const populated = await Assignment.findById(assignment._id).populate('teacherId').populate('courseId');
    res.status(201).json({ assignment: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateAssignment = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, description, fileUrl, dueDate, maxScore, totalPoints, courseId } = req.body;
    const existing = await Assignment.findById(id);
    if (!existing) return res.status(404).json({ message: 'Assignment not found' });
    if (!(await teacherCanAccessCourse(req, existing.courseId?.toString())) || !(await teacherCanAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized for this assignment' });
    }
    const update: Record<string, any> = {
      title, description,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      totalPoints: totalPoints ? parseInt(totalPoints) : undefined,
      courseId: courseId || undefined,
    };
    if (req.file) {
      update.fileUrl = `/uploads/${req.file.filename}`;
    } else if (fileUrl) {
      update.fileUrl = fileUrl;
    }
    const assignment = await Assignment.findByIdAndUpdate(id, update, { new: true });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    const populated = await Assignment.findById(assignment._id).populate('teacherId').populate('courseId');
    res.json({ assignment: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteAssignment = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await Assignment.findById(id);
    if (!existing) return res.status(404).json({ message: 'Assignment not found' });
    if (!(await teacherCanAccessCourse(req, existing.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this assignment' });
    }
    await Assignment.findByIdAndDelete(id);
    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseAssignments = async (req: AuthRequest, res: Response) => {
  try {
    const courseId = String(req.params.courseId);
    if (!(await canAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized for this course' });
    }
    const assignments = await Assignment.find({ courseId }).populate('submissions').sort({ createdAt: -1 });
    res.json({ assignments });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const submitAssignment = async (req: AuthRequest, res: Response) => {
  try {
    const assignmentId = String(req.params.assignmentId);
    const { fileUrl, content } = req.body;
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!(await studentCanAccessCourse(req, assignment.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this assignment' });
    }
    if (assignment.dueDate && new Date(assignment.dueDate).getTime() < Date.now()) {
      return res.status(400).json({ message: 'Submission deadline has passed' });
    }
    const student = await Student.findOne({ userId: req.user!.id });
    if (!student) return res.status(403).json({ message: 'Not authorized' });
    const finalFileUrl = req.file ? `/uploads/${req.file.filename}` : fileUrl;
    const existing = await Submission.findOne({ studentId: student._id, assignmentId });
    if (existing) {
      return res.status(400).json({ message: 'Already submitted this assignment' });
    }
    const submission = await Submission.create({
      studentId: student._id,
      assignmentId,
      fileUrl: finalFileUrl,
      content,
    });
    const populated = await Submission.findById(submission._id).populate('studentId');
    res.status(201).json({ submission: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Already submitted this assignment' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const gradeSubmission = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { score, feedback } = req.body;
    const submission = await Submission.findById(id).populate('studentId');
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    const assignment = await Assignment.findById(submission.assignmentId);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!(await teacherCanAccessCourse(req, assignment.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this submission' });
    }
    const updated = await Submission.findByIdAndUpdate(id, { score, feedback, gradedAt: new Date() }, { new: true }).populate('studentId');
    res.json({ submission: updated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
