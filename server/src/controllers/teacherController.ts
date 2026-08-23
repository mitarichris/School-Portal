import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Teacher from '../models/Teacher';
import Course from '../models/Course';
import Note from '../models/Note';
import Assignment from '../models/Assignment';
import Exam from '../models/Exam';
import { AuthRequest } from '../middleware/auth';
import { generateUniquePhone } from '../utils/phone';
import Student from '../models/Student';
import Enrollment from '../models/Enrollment';

export const getTeachers = async (_req: Request, res: Response) => {
  try {
    const teachers = await Teacher.find()
      .populate('userId', 'email firstName lastName role')
      .populate('departmentId')
      .populate({ path: 'courseIds', select: 'name code level departmentIds', populate: { path: 'departmentIds', select: 'name code' } })
      .sort({ _id: -1 });
    res.json({ teachers });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTeacher = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (req.user?.role === 'TEACHER') {
      const teacher = await Teacher.findOne({ userId: req.user.id });
      if (!teacher || teacher._id.toString() !== id) {
        return res.status(403).json({ message: 'Not authorized' });
      }
    }
    const teacher = await Teacher.findById(id)
      .populate('userId', 'email firstName lastName')
      .populate('departmentId')
      .populate('courseIds', 'name');

    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

    const [courses, notes, assignments, exams] = await Promise.all([
      Course.find({ teacherId: id })
        .populate({
          path: 'enrollments',
          populate: {
            path: 'studentId',
            populate: { path: 'userId', select: 'firstName lastName' },
          },
        }),
      Note.find({ teacherId: id })
        .populate('courseId'),
      Assignment.find({ teacherId: id }).populate('courseId'),
      Exam.find({ teacherId: id }).populate('courseId'),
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
    let { userId, email, password, departmentId, qualification, phone, address, hireDate, firstName, lastName, courseIds, newCourse } = req.body;

    const hasNewCourse = !!(newCourse && newCourse.name && newCourse.code);

    if (!hasNewCourse && (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0)) {
      return res.status(400).json({ message: 'At least one course is required' });
    }

    if (!phone) {
      phone = await generateUniquePhone();
    }

    if (!userId && firstName && lastName) {
      const finalEmail = email || `teacher-${Date.now()}@schoolhub.com`;
      const finalPassword = password || 'password123';
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const user = await User.create({
        email: finalEmail,
        password: hashedPassword,
        firstName,
        lastName,
        role: 'TEACHER',
      });
      userId = user._id;
    }

    if (hasNewCourse) {
      const deptIds: string[] = Array.isArray(newCourse.departmentIds)
        ? newCourse.departmentIds
        : newCourse.departmentId
          ? [newCourse.departmentId]
          : [];
      const course = await Course.create({
        name: newCourse.name,
        code: newCourse.code,
        level: newCourse.level || undefined,
        departmentIds: deptIds,
      });
      if (course.level && deptIds.length) {
        const students = await Student.find({ level: course.level, departmentId: { $in: deptIds } }).select('_id');
        if (students.length) {
          await Enrollment.bulkWrite(
            students.map((s) => ({
              updateOne: {
                filter: { studentId: s._id, courseId: course._id },
                update: { $setOnInsert: { studentId: s._id, courseId: course._id } },
                upsert: true,
              },
            }))
          );
        }
      }
      courseIds = [course._id];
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
    for (const courseId of courseIds) {
      await Course.updateOne({ _id: courseId }, { teacherId: teacher._id });
      await Teacher.updateMany({ _id: { $ne: teacher._id }, courseIds: courseId }, { $pull: { courseIds: courseId } });
    }
    if (!departmentId && courseIds.length > 0) {
      const firstCourse = await Course.findById(courseIds[0]).lean();
      const deptId = firstCourse?.departmentIds?.[0];
      if (deptId) {
        await Teacher.findByIdAndUpdate(teacher._id, { departmentId: deptId });
      }
    }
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

      const existing = await Teacher.findById(id);
      const oldCourseIds = (existing?.courseIds || []).map((c) => c.toString());
      const removed = oldCourseIds.filter((c) => !courseIds.includes(c));
      const added = courseIds.filter((c) => !oldCourseIds.includes(c));

      await Course.updateMany({ _id: { $in: removed } }, { $unset: { teacherId: '' } });
      for (const courseId of added) {
        await Course.updateOne({ _id: courseId }, { teacherId: id });
        await Teacher.updateMany({ _id: { $ne: id }, courseIds: courseId }, { $pull: { courseIds: courseId } });
      }

      if (!departmentId && courseIds.length > 0) {
        const firstCourse = await Course.findById(courseIds[0]).lean();
        const deptId = firstCourse?.departmentIds?.[0];
        if (deptId) updateData.departmentId = deptId;
      } else if (courseIds.length === 0) {
        updateData.departmentId = undefined;
      }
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
    if (teacher.courseIds?.length) {
      await Course.updateMany({ _id: { $in: teacher.courseIds } }, { $unset: { teacherId: '' } });
    }
    res.json({ message: 'Teacher deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
