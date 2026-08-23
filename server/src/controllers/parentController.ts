import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Parent from '../models/Parent';
import Student from '../models/Student';
import Suggestion from '../models/Suggestion';
import Mark from '../models/Mark';
import Attendance from '../models/Attendance';
import Discipline from '../models/Discipline';
import { buildStudentResults } from '../utils/results';
import { syncStudentEnrollments } from './studentController';

export const getParents = async (_req: Request, res: Response) => {
  try {
    const parents = await Parent.find()
      .populate('userId', 'email firstName lastName')
      .sort({ _id: -1 });

    const result = await Promise.all(
      parents.map(async (parent) => {
        const children = await Student.find({ parentId: parent._id })
          .populate('userId', 'firstName lastName')
          .populate('departmentId', 'code name');
        return { ...parent.toObject(), children };
      })
    );

    res.json({ parents: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getParent = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parent = await Parent.findById(id).populate('userId', 'email firstName lastName');

    if (!parent) return res.status(404).json({ message: 'Parent not found' });

    const [children, suggestions] = await Promise.all([
      Student.find({ parentId: id })
        .populate('userId', 'firstName lastName')
        .populate('departmentId', 'code name'),
      Suggestion.find({ parentId: id }),
    ]);

    const childrenWithDetails = await Promise.all(
      children.map(async (child) => {
        const [marks, attendance, discipline, results] = await Promise.all([
          Mark.find({ studentId: child._id }).populate('courseId'),
          Attendance.find({ studentId: child._id }),
          Discipline.find({ studentId: child._id }),
          buildStudentResults(child._id.toString()),
        ]);
        return { ...child.toObject(), marks, attendance, discipline, results };
      })
    );

    const result = {
      ...parent.toObject(),
      children: childrenWithDetails,
      suggestions,
    };

    res.json({ parent: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createParent = async (req: Request, res: Response) => {
  try {
    let { userId, email, password, phone, address, firstName, lastName, childrenIds, newStudent } = req.body;

    const hasChildrenIds = childrenIds && Array.isArray(childrenIds) && childrenIds.length > 0;

    if (!hasChildrenIds && !newStudent) {
      return res.status(400).json({ message: 'A parent must have 1 or 2 children' });
    }
    if (hasChildrenIds && (childrenIds.length < 1 || childrenIds.length > 2)) {
      return res.status(400).json({ message: 'A parent must have 1 or 2 children' });
    }

    let studentData: Record<string, any> | null = null;
    if (newStudent) {
      const sd: Record<string, any> = newStudent;
      studentData = sd;
      if (!sd.firstName || !sd.lastName || !sd.level || !sd.departmentId) {
        return res.status(400).json({ message: 'Student first name, last name, level and trade are required' });
      }
      if (sd.email) {
        const existingStudentEmail = await User.findOne({ email: sd.email });
        if (existingStudentEmail) {
          return res.status(400).json({ message: 'Student email already in use' });
        }
      }
    }

    if (!userId && firstName && lastName) {
      const finalEmail = email || `parent-${Date.now()}@schoolhub.com`;
      const finalPassword = password || 'password123';
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const user = await User.create({
        email: finalEmail,
        password: hashedPassword,
        firstName,
        lastName,
        role: 'PARENT',
      });
      userId = user._id;
    }

    const parent = await Parent.create({ userId, phone, address });

    if (hasChildrenIds) {
      await Student.updateMany(
        { _id: { $in: childrenIds } },
        { $set: { parentId: parent._id } }
      );
    } else if (studentData) {
      const sd = studentData;
      const finalEmail = sd.email || `student-${Date.now()}@schoolhub.com`;
      const finalPassword = sd.password || 'password123';
      const hashedPassword = await bcrypt.hash(finalPassword, 12);
      const studentUser = await User.create({
        email: finalEmail,
        password: hashedPassword,
        firstName: sd.firstName,
        lastName: sd.lastName,
        role: 'STUDENT',
      });
      const student = await Student.create({
        userId: studentUser._id,
        parentId: parent._id,
        level: sd.level,
        departmentId: sd.departmentId,
        gender: sd.gender || undefined,
        dateOfBirth: sd.dateOfBirth ? new Date(sd.dateOfBirth) : undefined,
        address: sd.address || undefined,
      });
      await syncStudentEnrollments(student._id.toString(), sd.level, sd.departmentId);
    }

    const populated = await Parent.findById(parent._id).populate('userId', 'email firstName lastName');
    const children = await Student.find({ parentId: parent._id })
      .populate('userId', 'firstName lastName')
      .populate('departmentId', 'code name');

    res.status(201).json({ parent: { ...populated!.toObject(), children } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateParent = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { phone, address, firstName, lastName, childrenIds } = req.body;

    if (firstName || lastName) {
      const parent = await Parent.findById(id).populate('userId');
      if (parent && parent.userId) {
        const userUpdates: Record<string, string> = {};
        if (firstName) userUpdates.firstName = firstName;
        if (lastName) userUpdates.lastName = lastName;
        await User.findByIdAndUpdate(parent.userId, userUpdates);
      }
    }

    if (childrenIds && Array.isArray(childrenIds)) {
      if (childrenIds.length < 1 || childrenIds.length > 2) {
        return res.status(400).json({ message: 'A parent must have 1 or 2 children' });
      }
      await Student.updateMany(
        { parentId: id },
        { $unset: { parentId: '' } }
      );
      await Student.updateMany(
        { _id: { $in: childrenIds } },
        { $set: { parentId: id } }
      );
    }

    const parent = await Parent.findByIdAndUpdate(
      id,
      { phone, address },
      { new: true }
    ).populate('userId', 'email firstName lastName');

    if (!parent) return res.status(404).json({ message: 'Parent not found' });

    const children = await Student.find({ parentId: id })
      .populate('userId', 'firstName lastName')
      .populate('departmentId', 'code name');

    res.json({ parent: { ...parent.toObject(), children } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteParent = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Student.updateMany(
      { parentId: id },
      { $unset: { parentId: '' } }
    );
    const parent = await Parent.findByIdAndDelete(id);
    if (!parent) return res.status(404).json({ message: 'Parent not found' });
    res.json({ message: 'Parent deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
