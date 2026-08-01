import { Request, Response } from 'express';
import Class from '../models/Class';
import Student from '../models/Student';
import Mark from '../models/Mark';
import Attendance from '../models/Attendance';

export const getClasses = async (_req: Request, res: Response) => {
  try {
    const classes = await Class.find().populate('departmentId').sort({ name: 1 });
    const classesWithCount = await Promise.all(
      classes.map(async (cls) => {
        const students = await Student.find({ classId: cls._id })
          .populate('userId', 'firstName lastName');
        return { ...cls.toObject(), _count: { students: students.length }, students };
      })
    );
    res.json({ classes: classesWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getClass = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const cls = await Class.findById(id);

    if (!cls) return res.status(404).json({ message: 'Class not found' });

    const students = await Promise.all(
      (await Student.find({ classId: id })
        .populate('userId', 'email firstName lastName'))
        .map(async (student) => {
          const [marks, attendance] = await Promise.all([
            Mark.find({ studentId: student._id }).populate('subjectId'),
            Attendance.find({ studentId: student._id }),
          ]);
          return { ...student.toObject(), marks, attendance };
        })
    );

    const result = {
      ...cls.toObject(),
      _count: { students: students.length },
      students,
    };

    res.json({ class: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createClass = async (req: Request, res: Response) => {
  try {
    const { name, section, room, capacity, departmentId } = req.body;
    const cls = await Class.create({
      name,
      section,
      room,
      capacity: capacity ? parseInt(capacity) : undefined,
      departmentId: departmentId || undefined,
    });
    res.status(201).json({ class: cls });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateClass = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, section, room, capacity, departmentId } = req.body;
    const cls = await Class.findByIdAndUpdate(
      id,
      { name, section, room, capacity: capacity ? parseInt(capacity) : undefined, departmentId: departmentId || undefined },
      { new: true }
    );
    if (!cls) return res.status(404).json({ message: 'Class not found' });
    res.json({ class: cls });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteClass = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const cls = await Class.findByIdAndDelete(id);
    if (!cls) return res.status(404).json({ message: 'Class not found' });
    res.json({ message: 'Class deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
