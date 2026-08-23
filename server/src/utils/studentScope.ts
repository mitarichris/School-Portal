import { Types } from 'mongoose';
import Student from '../models/Student';
import Course from '../models/Course';
import Enrollment from '../models/Enrollment';
import { AuthRequest } from '../middleware/auth';
import { teacherCanAccessCourse, FULL_ACCESS_ROLES } from './teacherScope';

export async function resolveStudentCourseIds(req: AuthRequest): Promise<Types.ObjectId[] | null> {
  const role = req.user?.role;
  if (FULL_ACCESS_ROLES.includes(role || '')) return null;
  if (role !== 'STUDENT') return null;

  const student = await Student.findOne({ userId: req.user!.id });
  if (!student) return [];

  if (student.level && student.departmentId) {
    const courses = await Course.find({ level: student.level, departmentIds: student.departmentId }).select('_id');
    return courses.map((c) => c._id);
  }

  const enrollments = await Enrollment.find({ studentId: student._id }).select('courseId');
  return enrollments.map((e) => e.courseId);
}

export async function studentCanAccessCourse(
  req: AuthRequest,
  courseId?: string | Types.ObjectId | null
): Promise<boolean> {
  const role = req.user?.role;
  if (FULL_ACCESS_ROLES.includes(role || '')) return true;
  if (role !== 'STUDENT') return true;
  if (!courseId) return false;

  const ids = await resolveStudentCourseIds(req);
  return ids !== null && ids.some((id) => id.toString() === courseId.toString());
}

export async function canAccessCourse(
  req: AuthRequest,
  courseId?: string | Types.ObjectId | null
): Promise<boolean> {
  const role = req.user?.role;
  if (FULL_ACCESS_ROLES.includes(role || '')) return true;
  if (role === 'STUDENT') return studentCanAccessCourse(req, courseId);
  return teacherCanAccessCourse(req, courseId);
}
