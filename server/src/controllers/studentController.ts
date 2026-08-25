import { Request, Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Student from '../models/Student';
import Course from '../models/Course';
import Parent from '../models/Parent';
import Teacher from '../models/Teacher';
import Enrollment from '../models/Enrollment';
import Mark from '../models/Mark';
import Attendance from '../models/Attendance';
import Discipline from '../models/Discipline';
import Submission from '../models/Submission';
import ExamSubmission from '../models/ExamSubmission';
import { AuthRequest } from '../middleware/auth';
import { resolveTeacherCourseIds } from '../utils/teacherScope';
import { buildStudentResults } from '../utils/results';

export const syncStudentEnrollments = async (studentId: string, level: string, departmentId: string) => {
  const courses = await Course.find({ level, departmentIds: departmentId });
  const courseIds = courses.map((c) => c._id);
  const studentObjectId = new mongoose.Types.ObjectId(studentId);
  await Enrollment.deleteMany({ studentId: studentObjectId, courseId: { $nin: courseIds } });
  if (courseIds.length) {
    await Enrollment.bulkWrite(
      courseIds.map((courseId) => ({
        updateOne: {
          filter: { studentId: studentObjectId, courseId },
          update: { $setOnInsert: { studentId: studentObjectId, courseId } },
          upsert: true,
        },
      }))
    );
  }
};

export const getStudents = async (_req: Request, res: Response) => {
  try {
    const students = await Student.find()
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate({ path: 'parentId', populate: { path: 'userId', select: 'firstName lastName' } });

    const levelOrder = ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'];
    const tradeOrder = ['SWD', 'NIT', 'MUP', 'CSA'];
    students.sort((a, b) => {
      const al = levelOrder.indexOf(a.level || '');
      const bl = levelOrder.indexOf(b.level || '');
      if (al !== bl) return (al === -1 ? 99 : al) - (bl === -1 ? 99 : bl);
      const ad = a.departmentId && typeof a.departmentId === 'object' ? (a.departmentId as any).code : '';
      const bd = b.departmentId && typeof b.departmentId === 'object' ? (b.departmentId as any).code : '';
      const at = tradeOrder.indexOf(ad);
      const bt = tradeOrder.indexOf(bd);
      if (at !== bt) return (at === -1 ? 99 : at) - (bt === -1 ? 99 : bt);
      const an = (a.userId as any)?.firstName || '';
      const bn = (b.userId as any)?.firstName || '';
      return an.localeCompare(bn) || ((a.userId as any)?.lastName || '').localeCompare((b.userId as any)?.lastName || '');
    });

    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudent = async (req: AuthRequest, res: Response) => {
  try {
    let id = String(req.params.id);
    if (id === 'undefined' || id === 'null' || id === 'NaN') {
      return res.status(400).json({ message: 'Invalid student ID' });
    }
    if (req.user?.role === 'STUDENT') {
      const student = await Student.findOne({ userId: req.user.id });
      if (!student) return res.status(403).json({ message: 'Not authorized' });
      id = student._id.toString();
    }
    const student = await Student.findById(id)
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'firstName lastName' },
      });

    if (!student) return res.status(404).json({ message: 'Student not found' });

    const [enrollments, marks, attendance, discipline, submissions, examSubmissions] = await Promise.all([
      Enrollment.find({ studentId: id }).populate({
        path: 'courseId',
        populate: {
          path: 'teacherId',
          populate: { path: 'userId', select: 'firstName lastName' },
        },
      }),
      Mark.find({ studentId: id }).populate('courseId').populate('examId'),
      Attendance.find({ studentId: id }).populate('courseId'),
      Discipline.find({ studentId: id }),
      Submission.find({ studentId: id }).populate('assignmentId'),
      ExamSubmission.find({ studentId: id }).populate('examId'),
    ]);

    const totalDeducted = discipline.reduce((sum, d) => sum + (d.marksDeducted || 0), 0);

    const result = {
      ...student.toObject(),
      enrollments,
      marks,
      attendance,
      discipline,
      disciplineRemaining: 40 - totalDeducted,
      submissions,
      examSubmissions,
      results: await buildStudentResults(id),
    };

    res.json({ student: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createStudent = async (req: Request, res: Response) => {
  try {
    let { userId, email, password, departmentId, level, parentId, gender, dateOfBirth, phone, address, firstName, lastName, parentFirstName, parentLastName, parentEmail, parentPassword, parentPhone, parentAddress } = req.body;

    if (!departmentId || !level) {
      return res.status(400).json({ message: 'Trade and level are required' });
    }

    if (!userId && firstName && lastName) {
      const finalEmail = email || `student-${Date.now()}@schoolhub.com`;
      const finalPassword = password || 'password123';
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const user = await User.create({
        email: finalEmail,
        password: hashedPassword,
        firstName,
        lastName,
        role: 'STUDENT',
      });
      userId = user._id;
    }

    if (!parentId) {
      if (!parentFirstName || !parentLastName) {
        return res.status(400).json({ message: 'Select a parent or provide new parent details' });
      }
      const finalEmail = parentEmail || `parent-${Date.now()}@schoolhub.com`;
      const finalPassword = parentPassword || 'password123';
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const parentUser = await User.create({
        email: finalEmail,
        password: hashedPassword,
        firstName: parentFirstName,
        lastName: parentLastName,
        role: 'PARENT',
      });
      const parentDoc = await Parent.create({ userId: parentUser._id, phone: parentPhone, address: parentAddress });
      parentId = parentDoc._id;
    }

    const student = await Student.create({
      userId,
      departmentId,
      level,
      parentId,
      gender,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      phone,
      address,
    });

    await syncStudentEnrollments(student._id.toString(), level, departmentId);

    const populated = await Student.findById(student._id)
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'firstName lastName email' },
      });
    res.status(201).json({ student: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateStudent = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { departmentId, level, parentId, gender, dateOfBirth, phone, address, firstName, lastName, email, passedLevel } = req.body;

    if (req.user?.role === 'DOS' && passedLevel === undefined) {
      return res.status(403).json({ message: 'Not authorized to edit student details' });
    }

    if ((firstName || lastName || email)) {
      const student = await Student.findById(id).populate('userId');
      if (student && student.userId) {
        const userUpdates: Record<string, string> = {};
        if (firstName) userUpdates.firstName = firstName;
        if (lastName) userUpdates.lastName = lastName;
        if (email) userUpdates.email = email;
        await User.findByIdAndUpdate(student.userId, userUpdates);
      }
    }

    const updates: Record<string, any> = {
      gender,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      phone,
      address,
    };
    if (departmentId) updates.departmentId = departmentId;
    if (level) updates.level = level;
    if (parentId) updates.parentId = parentId;
    if (passedLevel !== undefined) updates.passedLevel = passedLevel;

    const student = await Student.findByIdAndUpdate(id, updates, { new: true })
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'firstName lastName email' },
      });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    if (departmentId && level) {
      await syncStudentEnrollments(student._id.toString(), level, departmentId);
    }

    res.json({ student });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteStudent = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const student = await Student.findByIdAndDelete(id);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

const canViewStudentResults = async (req: AuthRequest, student: any): Promise<boolean> => {
  const role = req.user?.role;
  if (['ADMIN', 'DOS', 'DOD'].includes(role || '')) return true;
  if (role === 'STUDENT') {
    const me = await Student.findOne({ userId: req.user!.id });
    return !!me && me._id.toString() === student._id.toString();
  }
  if (role === 'PARENT') {
    if (!student.parentId) return false;
    const parent = await Parent.findOne({ userId: req.user!.id });
    return !!parent && student.parentId.toString() === parent._id.toString();
  }
  if (role === 'TEACHER') {
    const teacher = await Teacher.findOne({ userId: req.user!.id });
    if (!teacher) return false;
    const courseIds = await resolveTeacherCourseIds(req);
    if (!courseIds || courseIds.length === 0) return false;
    const enrollments = await Enrollment.find({ studentId: student._id }).select('courseId');
    return enrollments.some((e) => courseIds.some((c) => c.toString() === e.courseId.toString()));
  }
  return false;
};

export const getStudentResults = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (id === 'undefined' || id === 'null' || id === 'NaN') {
      return res.status(400).json({ message: 'Invalid student ID' });
    }
    const student = await Student.findById(id);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    if (!(await canViewStudentResults(req, student))) {
      return res.status(403).json({ message: 'Not authorized to view this student' });
    }
    const results = await buildStudentResults(id);
    res.json({ results });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentsResults = async (req: AuthRequest, res: Response) => {
  try {
    const students = await Student.find()
      .populate('userId', 'firstName lastName')
      .populate('departmentId', 'name');
    const result = await Promise.all(
      students.map(async (st) => ({
        student: {
          id: st._id.toString(),
          name: `${(st as any).userId?.firstName || ''} ${(st as any).userId?.lastName || ''}`.trim() || st._id.toString(),
          level: (st as any).level || '',
          trade: (st as any).departmentId?.name || '',
        },
        results: await buildStudentResults(st._id.toString()),
      }))
    );
    res.json({ students: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
