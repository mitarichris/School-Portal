import { Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Course from '../models/Course';
import Enrollment from '../models/Enrollment';
import Note from '../models/Note';
import Assignment from '../models/Assignment';
import Exam from '../models/Exam';
import Submission from '../models/Submission';
import Teacher from '../models/Teacher';
import Student from '../models/Student';
import { AuthRequest } from '../middleware/auth';
import { resolveTeacherCourseIds, teacherHasSessionToday } from '../utils/teacherScope';
import { resolveStudentCourseIds, canAccessCourse } from '../utils/studentScope';
import { getCourseStudents } from '../utils/courseStudents';

const withId = (doc: any) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  return { ...obj, id: obj._id.toString() };
};

const normalizeTerm = (term?: string): string | undefined => {
  if (!term) return undefined;
  const t = String(term).trim().toLowerCase().replace('term', '').trim();
  if (['1', '2', '3'].includes(t)) return `Term ${t}`;
  return undefined;
};

const addCounts = async (course: any) => {
  const [enrollments, notes, assignments, exams] = await Promise.all([
    Enrollment.countDocuments({ courseId: course._id }),
    Note.countDocuments({ courseId: course._id }),
    Assignment.countDocuments({ courseId: course._id }),
    Exam.countDocuments({ courseId: course._id }),
  ]);
  return { ...withId(course), _count: { enrollments, notes, assignments, exams } };
};

export const getCourses = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.user?.role === 'STUDENT') {
      filter._id = { $in: await resolveStudentCourseIds(req) };
    } else {
      const courseIds = await resolveTeacherCourseIds(req);
      if (courseIds) filter._id = { $in: courseIds };
    }
    const courses = await Course.find(filter)
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('departmentIds')
      .sort({ name: 1 });

    const coursesWithCount = await Promise.all(courses.map(addCounts));

    res.json({ courses: coursesWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourse = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const course = await Course.findById(id)
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('departmentIds');

    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (!(await canAccessCourse(req, course._id.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this course' });
    }

    const [enrollments, notes, assignments, exams] = await Promise.all([
      Enrollment.find({ courseId: id }).populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'firstName lastName' },
      }),
      Note.find({ courseId: id }).populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      }),
      Assignment.find({ courseId: id }),
      Exam.find({ courseId: id }),
    ]);

    const assignmentsWithCount = await Promise.all(
      assignments.map(async (a) => {
        const count = await Submission.countDocuments({ assignmentId: a._id });
        return { ...withId(a), _count: { submissions: count } };
      })
    );

    const result = {
      ...withId(course),
      enrollments,
      notes,
      assignments: assignmentsWithCount,
      exams,
      _count: {
        enrollments: enrollments.length,
        notes: notes.length,
        assignments: assignments.length,
        exams: exams.length,
      },
    };

    res.json({ course: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createCourse = async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, description, credits, term, level, teacherId, departmentIds, newTeacher } = req.body;
    let finalTeacherId = teacherId || undefined;
    let finalDepartmentIds = departmentIds || [];
    if (req.user?.role === 'TEACHER') {
      const teacher = await Teacher.findOne({ userId: req.user.id });
      if (!teacher) return res.status(403).json({ message: 'Not authorized' });
      finalTeacherId = teacher._id;
      if (!finalDepartmentIds || finalDepartmentIds.length === 0) {
        finalDepartmentIds = teacher.departmentId ? [teacher.departmentId] : [];
      }
    } else if (!finalTeacherId && newTeacher && newTeacher.firstName && newTeacher.lastName) {
      const finalEmail = newTeacher.email || `teacher-${Date.now()}@schoolhub.com`;
      const finalPassword = newTeacher.password || 'password123';
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const user = await User.create({
        email: finalEmail,
        password: hashedPassword,
        firstName: newTeacher.firstName,
        lastName: newTeacher.lastName,
        role: 'TEACHER',
      });
      const teacher = await Teacher.create({
        userId: user._id,
        qualification: newTeacher.qualification,
        departmentId: Array.isArray(finalDepartmentIds) ? finalDepartmentIds[0] : undefined,
      });
      finalTeacherId = teacher._id;
    }
    const course = await Course.create({
      name,
      code,
      description,
      term: normalizeTerm(term),
      level,
      credits: credits ? parseInt(credits) : undefined,
      teacherId: finalTeacherId || undefined,
      departmentIds: finalDepartmentIds,
    });
    if (finalTeacherId) {
      await Teacher.updateOne({ _id: finalTeacherId }, { $addToSet: { courseIds: course._id } });
    }
    if (course.level && finalDepartmentIds?.length) {
      const students = await Student.find({ level: course.level, departmentId: { $in: finalDepartmentIds } }).select('_id');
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
    const populated = await Course.findById(course._id)
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('departmentIds');
    res.status(201).json({ course: withId(populated) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateCourse = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, code, description, credits, term, level, teacherId, departmentIds, newTeacher } = req.body;
    const existing = await Course.findById(id);
    if (!existing) return res.status(404).json({ message: 'Course not found' });
    if (!(await canAccessCourse(req, existing._id.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this course' });
    }
    let finalTeacherId = teacherId || undefined;
    if (req.user?.role === 'TEACHER') {
      const teacher = await Teacher.findOne({ userId: req.user.id });
      if (!teacher) return res.status(403).json({ message: 'Not authorized' });
      finalTeacherId = teacher._id;
    } else if (!finalTeacherId && newTeacher && newTeacher.firstName && newTeacher.lastName) {
      const finalEmail = newTeacher.email || `teacher-${Date.now()}@schoolhub.com`;
      const finalPassword = newTeacher.password || 'password123';
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const user = await User.create({
        email: finalEmail,
        password: hashedPassword,
        firstName: newTeacher.firstName,
        lastName: newTeacher.lastName,
        role: 'TEACHER',
      });
      const teacher = await Teacher.create({
        userId: user._id,
        qualification: newTeacher.qualification,
        departmentId: Array.isArray(existing.departmentIds) && existing.departmentIds[0] ? existing.departmentIds[0] : undefined,
      });
      finalTeacherId = teacher._id;
    }
    const updates: Record<string, any> = {
      name,
      code,
      description,
      term: normalizeTerm(term),
      level,
      credits: credits ? parseInt(credits) : undefined,
      teacherId: finalTeacherId || undefined,
    };
    if (departmentIds) updates.departmentIds = departmentIds;
    const oldTeacherId = existing.teacherId?.toString();
    const newTeacherId = (updates.teacherId ?? existing.teacherId)?.toString();
    const course = await Course.findByIdAndUpdate(id, updates, { new: true, omitUndefined: true })
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('departmentIds');
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (newTeacherId !== oldTeacherId) {
      if (oldTeacherId) await Teacher.updateOne({ _id: oldTeacherId }, { $pull: { courseIds: id } });
      if (newTeacherId) await Teacher.updateOne({ _id: newTeacherId }, { $addToSet: { courseIds: id } });
    }
    const newLevel = course.level;
    const newDeptIds = (course.departmentIds || []).map((d: any) => (d._id || d).toString());
    if (newLevel && newDeptIds.length) {
      const prevDeptIds = (existing.departmentIds || []).map((d: any) => d.toString());
      if (newLevel !== existing.level || JSON.stringify(newDeptIds.sort()) !== JSON.stringify(prevDeptIds.sort())) {
        const eligibleStudents = await Student.find({ level: newLevel, departmentId: { $in: newDeptIds } }).select('_id');
        const eligibleIds = eligibleStudents.map((s) => s._id);
        const courseObjectId = course._id;
        await Enrollment.deleteMany({ courseId: courseObjectId, studentId: { $nin: eligibleIds } });
        if (eligibleStudents.length) {
          await Enrollment.bulkWrite(
            eligibleStudents.map((s) => ({
              updateOne: {
                filter: { studentId: s._id, courseId: courseObjectId },
                update: { $setOnInsert: { studentId: s._id, courseId: courseObjectId } },
                upsert: true,
              },
            }))
          );
        }
      }
    }
    res.json({ course: withId(course) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteCourse = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (!(await canAccessCourse(req, course._id.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this course' });
    }
    await Course.findByIdAndDelete(id);
    if (course.teacherId) {
      await Teacher.updateOne({ _id: course.teacherId }, { $pull: { courseIds: id } });
    }
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseRoster = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const allowed =
      (await canAccessCourse(req, course._id.toString())) ||
      (req.user?.role === 'TEACHER' ? await teacherHasSessionToday(req.user.id, course._id) : false);
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized for this course' });
    }
    const students = await getCourseStudents(course._id);
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTeacherCourses = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.user?.role === 'TEACHER') {
      const courseIds = await resolveTeacherCourseIds(req);
      if (courseIds && courseIds.length) filter._id = { $in: courseIds };
    } else {
      const teacherId = String(req.params.teacherId);
      filter.teacherId = teacherId;
    }
    const courses = await Course.find(filter).populate('departmentIds');
    const coursesWithCount = await Promise.all(courses.map(addCounts));
    res.json({ courses: coursesWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
