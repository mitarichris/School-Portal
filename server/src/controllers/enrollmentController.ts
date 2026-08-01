import { Request, Response } from 'express';
import Enrollment from '../models/Enrollment';

export const getEnrollments = async (_req: Request, res: Response) => {
  try {
    const enrollments = await Enrollment.find()
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate({
        path: 'courseId',
        populate: [
          { path: 'subjectId' },
          {
            path: 'teacherId',
            populate: { path: 'userId', select: 'firstName lastName' },
          },
        ],
      })
      .sort({ enrolledAt: -1 });
    res.json({ enrollments });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createEnrollment = async (req: Request, res: Response) => {
  try {
    const { studentId, courseId } = req.body;
    const enrollment = await Enrollment.create({ studentId, courseId });
    const populated = await Enrollment.findById(enrollment._id)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .populate({ path: 'courseId', populate: { path: 'subjectId' } });
    res.status(201).json({ enrollment: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Student already enrolled in this course' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteEnrollment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const enrollment = await Enrollment.findByIdAndDelete(id);
    if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' });
    res.json({ message: 'Enrollment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentEnrollments = async (req: Request, res: Response) => {
  try {
    const studentId = String(req.params.studentId);
    const enrollments = await Enrollment.find({ studentId })
      .populate({
        path: 'courseId',
        populate: [
          { path: 'subjectId' },
          {
            path: 'teacherId',
            populate: { path: 'userId', select: 'firstName lastName' },
          },
        ],
      });
    res.json({ enrollments });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
