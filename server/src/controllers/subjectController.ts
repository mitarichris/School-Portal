import { Request, Response } from 'express';
import Subject from '../models/Subject';
import Course from '../models/Course';

export const getSubjects = async (_req: Request, res: Response) => {
  try {
    const subjects = await Subject.find().populate('departmentId').sort({ name: 1 });

    const subjectsWithCount = subjects.map((subject) => {
      const obj = subject.toObject();
      return {
        ...obj,
        _count: { courses: 0, notes: 0, exams: 0, marks: 0 },
      };
    });

    res.json({ subjects: subjectsWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSubject = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const subject = await Subject.findById(id).populate('departmentId');

    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    const courses = await Course.find({ subjectId: id }).populate({
      path: 'teacherId',
      populate: { path: 'userId', select: 'firstName lastName' },
    });

    const result = { ...subject.toObject(), courses };

    res.json({ subject: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createSubject = async (req: Request, res: Response) => {
  try {
    const { name, code, description, credits, departmentId } = req.body;
    const subject = await Subject.create({
      name,
      code,
      description,
      credits: credits ? parseInt(credits) : undefined,
      departmentId: departmentId || undefined,
    });
    res.status(201).json({ subject });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateSubject = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, code, description, credits, departmentId } = req.body;
    const subject = await Subject.findByIdAndUpdate(
      id,
      {
        name,
        code,
        description,
        credits: credits ? parseInt(credits) : undefined,
        departmentId: departmentId || undefined,
      },
      { new: true }
    );
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    res.json({ subject });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteSubject = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const subject = await Subject.findByIdAndDelete(id);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
