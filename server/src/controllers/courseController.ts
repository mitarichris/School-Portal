import { Request, Response } from 'express';
import Course from '../models/Course';
import Enrollment from '../models/Enrollment';
import Note from '../models/Note';
import Assignment from '../models/Assignment';
import Exam from '../models/Exam';

const withId = (doc: any) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  return { ...obj, id: obj._id.toString() };
};

export const getCourses = async (_req: Request, res: Response) => {
  try {
    const courses = await Course.find()
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('subjectId')
      .populate('departmentIds')
      .sort({ name: 1 });

    const coursesWithCount = courses.map((course) => ({
      ...withId(course),
      _count: { enrollments: 0, notes: 0, assignments: 0 },
    }));

    res.json({ courses: coursesWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourse = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const course = await Course.findById(id)
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('subjectId')
      .populate('departmentIds');

    if (!course) return res.status(404).json({ message: 'Course not found' });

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

    const assignmentsWithCount = assignments.map((a) => ({
      ...withId(a),
      _count: { submissions: 0 },
    }));

    const result = {
      ...withId(course),
      enrollments,
      notes,
      assignments: assignmentsWithCount,
      exams,
    };

    res.json({ course: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createCourse = async (req: Request, res: Response) => {
  try {
    const { name, code, description, credits, semester, teacherId, subjectId, departmentIds } = req.body;
    const course = await Course.create({
      name,
      code,
      description,
      semester,
      credits: credits ? parseInt(credits) : undefined,
      teacherId: teacherId || undefined,
      subjectId: subjectId || undefined,
      departmentIds: departmentIds || [],
    });
    const populated = await Course.findById(course._id)
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('subjectId')
      .populate('departmentIds');
    res.status(201).json({ course: withId(populated) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateCourse = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, code, description, credits, semester, teacherId, subjectId, departmentIds } = req.body;
    const updates: Record<string, any> = {
      name,
      code,
      description,
      semester,
      credits: credits ? parseInt(credits) : undefined,
      teacherId: teacherId || undefined,
      subjectId: subjectId || undefined,
    };
    if (departmentIds) updates.departmentIds = departmentIds;
    const course = await Course.findByIdAndUpdate(id, updates, { new: true })
      .populate({
        path: 'teacherId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate('subjectId')
      .populate('departmentIds');
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json({ course: withId(course) });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteCourse = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const course = await Course.findByIdAndDelete(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTeacherCourses = async (req: Request, res: Response) => {
  try {
    const teacherId = String(req.params.teacherId);
    const courses = await Course.find({ teacherId })
      .populate('subjectId');
    const coursesWithCount = courses.map((course) => ({
      ...withId(course),
      _count: { enrollments: 0 },
    }));
    res.json({ courses: coursesWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
