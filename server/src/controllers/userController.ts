import { Request, Response } from 'express';
import User from '../models/User';
import Student from '../models/Student';
import Teacher from '../models/Teacher';
import Parent from '../models/Parent';

export const getUsers = async (_req: Request, res: Response) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getUser = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const user = await User.findById(id)
      .populate({
        path: 'student',
        populate: [{ path: 'class' }, { path: 'parent' }],
      })
      .populate({
        path: 'teacher',
        populate: [{ path: 'department' }, { path: 'courses' }],
      })
      .populate({
        path: 'parent',
        populate: { path: 'children' },
      });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { firstName, lastName, email, role } = req.body;
    const update: any = {};
    if (firstName !== undefined) update.firstName = firstName;
    if (lastName !== undefined) update.lastName = lastName;
    if (email !== undefined) update.email = email;
    if (role !== undefined) update.role = role;
    const user = await User.findByIdAndUpdate(id, update, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.role === 'STUDENT') await Student.findOneAndDelete({ userId: id });
    else if (user.role === 'TEACHER') await Teacher.findOneAndDelete({ userId: id });
    else if (user.role === 'PARENT') await Parent.findOneAndDelete({ userId: id });

    await User.findByIdAndDelete(id);
    res.json({ message: 'User deleted permanently' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getUsersByRole = async (req: Request, res: Response) => {
  try {
    const { role } = req.params;
    const users = await User.find({ role: String(role).toUpperCase() });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
