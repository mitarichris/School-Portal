import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Parent from '../models/Parent';
import Student from '../models/Student';
import Suggestion from '../models/Suggestion';
import Mark from '../models/Mark';
import Attendance from '../models/Attendance';
import Discipline from '../models/Discipline';

export const getParents = async (_req: Request, res: Response) => {
  try {
    const parents = await Parent.find()
      .populate('userId', 'email firstName lastName')
      .sort({ _id: -1 });

    const result = await Promise.all(
      parents.map(async (parent) => {
        const children = await Student.find({ parentId: parent._id })
          .populate('userId', 'firstName lastName')
          .populate('classId');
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
        .populate('classId'),
      Suggestion.find({ parentId: id }),
    ]);

    const childrenWithDetails = await Promise.all(
      children.map(async (child) => {
        const [marks, attendance, discipline] = await Promise.all([
          Mark.find({ studentId: child._id }).populate('subjectId'),
          Attendance.find({ studentId: child._id }),
          Discipline.find({ studentId: child._id }),
        ]);
        return { ...child.toObject(), marks, attendance, discipline };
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
    let { userId, phone, address, firstName, lastName, childrenIds } = req.body;

    if (!childrenIds || !Array.isArray(childrenIds) || childrenIds.length < 1 || childrenIds.length > 2) {
      return res.status(400).json({ message: 'A parent must have 1 or 2 children' });
    }

    if (!userId && firstName && lastName) {
      const email = `parent-${Date.now()}@schoolhub.com`;
      const hashedPassword = await bcrypt.hash('password123', 12);
      const user = await User.create({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role: 'PARENT',
      });
      userId = user._id;
    }

    const parent = await Parent.create({ userId, phone, address });

    await Student.updateMany(
      { _id: { $in: childrenIds } },
      { $set: { parentId: parent._id } }
    );

    const populated = await Parent.findById(parent._id).populate('userId', 'email firstName lastName');
    const children = await Student.find({ parentId: parent._id })
      .populate('userId', 'firstName lastName')
      .populate('classId');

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
      .populate('classId');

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
