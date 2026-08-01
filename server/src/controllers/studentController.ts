import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Student from '../models/Student';
import Enrollment from '../models/Enrollment';
import Mark from '../models/Mark';
import Attendance from '../models/Attendance';
import Discipline from '../models/Discipline';
import Submission from '../models/Submission';

export const getStudents = async (_req: Request, res: Response) => {
  try {
    const students = await Student.find()
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('classId')
      .populate({ path: 'parentId', populate: { path: 'userId', select: 'firstName lastName' } })
      .sort({ _id: -1 });
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudent = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const student = await Student.findById(id)
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('classId')
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'firstName lastName' },
      });

    if (!student) return res.status(404).json({ message: 'Student not found' });

    const [enrollments, marks, attendance, discipline, submissions] = await Promise.all([
      Enrollment.find({ studentId: id }).populate({
        path: 'courseId',
        populate: {
          path: 'teacherId',
          populate: { path: 'userId', select: 'firstName lastName' },
        },
      }),
      Mark.find({ studentId: id }).populate('subjectId').populate('examId'),
      Attendance.find({ studentId: id }),
      Discipline.find({ studentId: id }),
      Submission.find({ studentId: id }).populate('assignmentId'),
    ]);

    const result = {
      ...student.toObject(),
      enrollments,
      marks,
      attendance,
      discipline,
      submissions,
    };

    res.json({ student: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createStudent = async (req: Request, res: Response) => {
  try {
    let { userId, departmentId, classId, parentId, gender, dateOfBirth, phone, address, firstName, lastName } = req.body;

    if (!userId && firstName && lastName) {
      const email = `student-${Date.now()}@schoolhub.com`;
      const hashedPassword = await bcrypt.hash('password123', 12);
      const user = await User.create({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role: 'STUDENT',
      });
      userId = user._id;
    }

    if (!departmentId || !classId || !parentId) {
      return res.status(400).json({ message: 'Trade, class, and parent are required' });
    }

    const student = await Student.create({
      userId,
      departmentId,
      classId,
      parentId,
      gender,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      phone,
      address,
    });
    const populated = await Student.findById(student._id)
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('classId')
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'firstName lastName' },
      });
    res.status(201).json({ student: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateStudent = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { departmentId, classId, parentId, gender, dateOfBirth, phone, address, firstName, lastName } = req.body;

    if (firstName || lastName) {
      const student = await Student.findById(id).populate('userId');
      if (student && student.userId) {
        const userUpdates: Record<string, string> = {};
        if (firstName) userUpdates.firstName = firstName;
        if (lastName) userUpdates.lastName = lastName;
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
    if (classId) updates.classId = classId;
    if (parentId) updates.parentId = parentId;

    const student = await Student.findByIdAndUpdate(id, updates, { new: true })
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('classId')
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'firstName lastName' },
      });
    if (!student) return res.status(404).json({ message: 'Student not found' });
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
