import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Student from '../models/Student';
import Teacher from '../models/Teacher';
import Parent from '../models/Parent';
import { AuthRequest } from '../middleware/auth';

const generateToken = (user: { id: string; email: string; role: string }) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'fallback-secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as any
  );
};

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role,
    });

    if (role === 'STUDENT') {
      await Student.create({ userId: user._id });
    } else if (role === 'TEACHER') {
      await Teacher.create({ userId: user._id });
    } else if (role === 'PARENT') {
      await Parent.create({ userId: user._id });
    }

    const token = generateToken({ id: user._id.toString(), email: user.email, role: user.role });

    res.status(201).json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken({ id: user._id.toString(), email: user.email, role: user.role });

    let profile = null;
    if (user.role === 'STUDENT') {
      profile = await Student.findOne({ userId: user._id });
    } else if (user.role === 'TEACHER') {
      profile = await Teacher.findOne({ userId: user._id });
    } else if (user.role === 'PARENT') {
      profile = await Parent.findOne({ userId: user._id });
    }

    res.json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        profile,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const formatProfile = (profile: any) => {
  if (!profile) return null;
  const obj = profile.toObject ? profile.toObject() : profile;
  return { ...obj, id: obj._id.toString() };
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let profile = null;
    if (user.role === 'STUDENT') {
      profile = await Student.findOne({ userId: user._id })
        .populate({ path: 'classId', select: 'name code' })
        .populate({ path: 'parentId', populate: { path: 'userId', select: 'firstName lastName email' } });
    } else if (user.role === 'TEACHER') {
      profile = await Teacher.findOne({ userId: user._id })
        .populate({ path: 'departmentId', select: 'name code' });
    } else if (user.role === 'PARENT') {
      profile = await Parent.findOne({ userId: user._id });
    }

    res.json({
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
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
