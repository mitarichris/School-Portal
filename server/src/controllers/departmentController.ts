import { Request, Response } from 'express';
import Department from '../models/Department';
import Teacher from '../models/Teacher';
import Course from '../models/Course';

export const getDepartments = async (_req: Request, res: Response) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    const deptsWithRelations = await Promise.all(
      departments.map(async (dept) => {
        const [teachers, courses] = await Promise.all([
          Teacher.find({ departmentId: dept._id })
            .populate('userId', 'firstName lastName'),
          Course.find({ departmentIds: dept._id }),
        ]);
        return {
          ...dept.toObject(),
          _count: { teachers: teachers.length, courses: courses.length },
          teachers,
        };
      })
    );
    res.json({ departments: deptsWithRelations });
  } catch (error) {
    console.error('getDepartments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getDepartment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const dept = await Department.findById(id);

    if (!dept) return res.status(404).json({ message: 'Department not found' });

    const [teachers, courses] = await Promise.all([
      Teacher.find({ departmentId: id }).populate('userId', 'firstName lastName'),
      Course.find({ departmentIds: id }),
    ]);

    const result = { ...dept.toObject(), teachers, courses };

    res.json({ department: result });
  } catch (error) {
    console.error('getDepartment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const createDepartment = async (req: Request, res: Response) => {
  try {
    const { name, code, level, description } = req.body;
    const dept = await Department.create({ name, code, level, description });
    res.status(201).json({ department: dept });
  } catch (error) {
    console.error('createDepartment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateDepartment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, code, level, description } = req.body;
    const dept = await Department.findByIdAndUpdate(
      id,
      { name, code, level, description },
      { new: true }
    );
    if (!dept) return res.status(404).json({ message: 'Department not found' });
    res.json({ department: dept });
  } catch (error) {
    console.error('updateDepartment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteDepartment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const dept = await Department.findByIdAndDelete(id);
    if (!dept) return res.status(404).json({ message: 'Department not found' });
    res.json({ message: 'Department deleted successfully' });
  } catch (error) {
    console.error('deleteDepartment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
