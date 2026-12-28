import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Student from '../models/Student';
import Teacher from '../models/Teacher';
import Parent from '../models/Parent';
import { AuthRequest } from '../middleware/auth';

const getParentProfile = async (userId: string) => {
  const parent = await Parent.findOne({ userId });
  if (!parent) return null;
  const children = await Student.find({ parentId: parent._id })
    .populate('userId', 'firstName lastName')
    .populate('departmentId', 'name');
  const obj = parent.toObject();
  const normalized = children.map((child: any) => {
    const c = child.toObject();
    const userId = c.userId ? { ...c.userId, id: c.userId._id?.toString() } : c.userId;
    const departmentId = c.departmentId ? { ...c.departmentId, id: c.departmentId._id?.toString() } : c.departmentId;
    return { ...c, id: c._id.toString(), userId, departmentId, department: departmentId, level: c.level };
  });
  return { ...obj, children: normalized };
};

const generateToken = (user: { id: string; email: string; role: string }) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'fallback-secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as any
  );
};

const formatProfile = (profile: any) => {
  if (!profile) return null;
  const obj = profile.toObject ? profile.toObject() : profile;
  return { ...obj, id: obj._id.toString() };
};

const getProfileForRole = async (user: any) => {
  const role = user.role;
  if (role === 'STUDENT') {
    return Student.findOne({ userId: user._id }).populate('departmentId', 'name');
  }
  if (role === 'TEACHER') {
    return Teacher.findOne({ userId: user._id }).populate('departmentId', 'name');
  }
  if (role === 'PARENT') {
    return getParentProfile(user._id.toString());
  }
  return null;
};

export const login = async (req: Request, res: Response) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim() : req.body.email;
    const password = typeof req.body.password === 'string' ? req.body.password.trim() : req.body.password;

    const escaped = typeof email === 'string' ? email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : email;
    const user = await User.findOne({ email: { $regex: `^${escaped}$`, $options: 'i' } });
    if (!user) {
      console.warn('Login failed: no user for email', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.warn('Login failed: wrong password for email', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken({ id: user._id.toString(), email: user.email, role: user.role });

    const profile = await getProfileForRole(user);

    res.json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
        profile: formatProfile(profile),
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const profile = await getProfileForRole(user);

    res.json({
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
        profile: formatProfile(profile),
      },
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
