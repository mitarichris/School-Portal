import { Types } from 'mongoose';
import Course from '../models/Course';
import Teacher from '../models/Teacher';
import Assignment from '../models/Assignment';
import Exam from '../models/Exam';
import Timetable from '../models/Timetable';
import { AuthRequest } from '../middleware/auth';

export const FULL_ACCESS_ROLES = ['ADMIN', 'DOS', 'DOD'];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export async function resolveTeacherCourseIds(req: AuthRequest): Promise<Types.ObjectId[] | null> {
  const role = req.user?.role;
  if (FULL_ACCESS_ROLES.includes(role || '')) return null;
  if (role !== 'TEACHER') return [];

  const teacher = await Teacher.findOne({ userId: req.user!.id });
  if (!teacher) return [];

  const courses = await Course.find({ teacherId: teacher._id }).select('_id');
  const ids = courses.map((c) => c._id);
  if (teacher.courseIds?.length) ids.push(...teacher.courseIds);

  const [assignmentCourses, examCourses] = await Promise.all([
    Assignment.distinct('courseId', { teacherId: teacher._id }),
    Exam.distinct('courseId', { teacherId: teacher._id }),
  ]);
  ids.push(...assignmentCourses, ...examCourses);

  const unique = new Map<string, Types.ObjectId>();
  for (const id of ids) {
    if (id) unique.set(id.toString(), id);
  }
  return [...unique.values()];
}

export async function teacherCanAccessCourse(
  req: AuthRequest,
  courseId?: string | Types.ObjectId | null
): Promise<boolean> {
  const role = req.user?.role;
  if (FULL_ACCESS_ROLES.includes(role || '')) return true;
  if (role !== 'TEACHER') return false;
  if (!courseId) return false;

  const ids = await resolveTeacherCourseIds(req);
  return ids !== null && ids.some((id) => id.toString() === courseId.toString());
}

export async function teacherHasSessionToday(
  userId: string,
  courseId: string | Types.ObjectId
): Promise<boolean> {
  const teacher = await Teacher.findOne({ userId }).select('_id');
  if (!teacher) return false;
  const day = WEEKDAYS[new Date().getDay()];
  const count = await Timetable.countDocuments({ teacherId: teacher._id, day, courseId });
  return count > 0;
}
