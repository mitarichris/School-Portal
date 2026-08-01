import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Teacher from '../models/Teacher';
import Course from '../models/Course';
import Note from '../models/Note';
import Assignment from '../models/Assignment';
import Exam from '../models/Exam';

export const getTeachers = async (_req: Request, res: Response) => {
  try {
    const teachers = await Teacher.find()
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('courseIds', 'name')
      .sort({ _id: -1 });
    res.json({ teachers });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTeacher = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const teacher = await Teacher.findById(id)
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('courseIds', 'name');

    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

    const [courses, notes, assignments, exams] = await Promise.all([
      Course.find({ teacherId: id })
        .populate('subjectId')
        .populate({
          path: 'enrollments',
          populate: {
            path: 'studentId',
            populate: { path: 'userId', select: 'firstName lastName' },
          },
        }),
      Note.find({ teacherId: id })
        .populate('courseId')
        .populate('subjectId'),
      Assignment.find({ teacherId: id }).populate('courseId'),
      Exam.find({ teacherId: id }).populate('courseId').populate('subjectId'),
    ]);

    const assignmentsWithCount = assignments.map((a) => ({
      ...a.toObject(),
      _count: { submissions: 0 },
    }));

    const result = {
      ...teacher.toObject(),
      courses,
      notes,
      assignments: assignmentsWithCount,
      exams,
    };

    res.json({ teacher: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createTeacher = async (req: Request, res: Response) => {
  try {
    let { userId, departmentId, qualification, phone, address, hireDate, firstName, lastName, courseIds } = req.body;

    if (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
      return res.status(400).json({ message: 'At least one course is required' });
    }

    if (!userId && firstName && lastName) {
      const email = `teacher-${Date.now()}@schoolhub.com`;
      const hashedPassword = await bcrypt.hash('password123', 12);
      const user = await User.create({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role: 'TEACHER',
      });
      userId = user._id;
    }

    const teacher = await Teacher.create({
      userId,
      departmentId: departmentId || undefined,
      qualification,
      phone,
      address,
      hireDate: hireDate ? new Date(hireDate) : undefined,
      courseIds,
    });
    const populated = await Teacher.findById(teacher._id)
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('courseIds', 'name');
    res.status(201).json({ teacher: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateTeacher = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { departmentId, qualification, phone, address, hireDate, firstName, lastName, courseIds } = req.body;

    if (firstName || lastName) {
      const teacher = await Teacher.findById(id).populate('userId');
      if (teacher && teacher.userId) {
        const userUpdates: Record<string, string> = {};
        if (firstName) userUpdates.firstName = firstName;
        if (lastName) userUpdates.lastName = lastName;
        await User.findByIdAndUpdate(teacher.userId, userUpdates);
      }
    }

    const updateData: Record<string, any> = {
      departmentId: departmentId || undefined,
      qualification,
      phone,
      address,
      hireDate: hireDate ? new Date(hireDate) : undefined,
    };
    if (courseIds && Array.isArray(courseIds)) {
      updateData.courseIds = courseIds;
    }

    const teacher = await Teacher.findByIdAndUpdate(id, updateData, { new: true })
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('courseIds', 'name');
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
    res.json({ teacher });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteTeacher = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const teacher = await Teacher.findByIdAndDelete(id);
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
    res.json({ message: 'Teacher deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
