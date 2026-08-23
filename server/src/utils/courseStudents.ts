import { Types } from 'mongoose';
import Enrollment from '../models/Enrollment';
import Student from '../models/Student';
import Course from '../models/Course';

export interface CourseStudent {
  id: string;
  name: string;
  level: string;
  trade: string;
}

export async function getCourseStudents(courseId: string | Types.ObjectId): Promise<CourseStudent[]> {
  const course = await Course.findById(courseId).select('level');
  const courseLevel = course?.level || '';
  const enrollments = await Enrollment.find({ courseId }).populate({
    path: 'studentId',
    populate: [
      { path: 'userId', select: 'firstName lastName email' },
      { path: 'departmentId', select: 'name code' },
    ],
  });

  const students = enrollments.map((e) => e.studentId).filter(Boolean) as unknown as Array<
    InstanceType<typeof Student> & {
      userId?: { firstName?: string; lastName?: string };
      level?: string;
      departmentId?: { name?: string };
    }
  >;

  return students.map((st) => ({
    id: st._id.toString(),
    name: `${st.userId?.firstName || ''} ${st.userId?.lastName || ''}`.trim() || st._id.toString(),
    level: st.level || courseLevel,
    trade: st.departmentId?.name || '',
  }));
}
