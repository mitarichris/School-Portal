import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Student from '../models/Student';
import Teacher from '../models/Teacher';
import Parent from '../models/Parent';
import { AuthRequest } from '../middleware/auth';

const VALID_ROLES = ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT', 'DOS', 'DOD', 'BURSAR'];

const SINGLE_INSTANCE_ROLES: Record<string, string> = {
  BURSAR: 'bursar',
};

const assertSingleInstanceAvailable = async (role: string, excludeUserId?: string) => {
  const label = SINGLE_INSTANCE_ROLES[role];
  if (!label) return null;
  const query: Record<string, unknown> = { role };
  if (excludeUserId) query._id = { $ne: excludeUserId };
  const existing = await User.findOne(query);
  if (!existing) return null;
  return `A school can only have one ${label}`;
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, password, role } = req.body;
    if (!firstName || !lastName || !email || !password || !role) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const conflict = await assertSingleInstanceAvailable(role);
    if (conflict) return res.status(400).json({ message: conflict });
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already in use' });
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ firstName, lastName, email, password: hashedPassword, role });
    res.status(201).json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getUsers = async (_req: Request, res: Response) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });

    const [parents, students, teachers] = await Promise.all([
      Parent.find().lean(),
      Student.find().select('userId parentId level departmentId').populate('userId', 'firstName lastName').populate('departmentId', 'code name').lean(),
      Teacher.find().select('userId qualification phone address hireDate courseIds departmentId').populate('courseIds', 'code name level departmentIds').populate('departmentId', 'code name').lean(),
    ]);

    const childrenByParent = new Map<string, any[]>();
    const studentByUserId = new Map<string, any>();
    const teacherByUserId = new Map<string, any>();
    const parentById = new Map<string, any>();
    const userById = new Map<string, any>();
    for (const u of users) {
      userById.set(String(u._id), u);
    }
    for (const s of students) {
      const userIdKey = String(typeof s.userId === 'object' && s.userId !== null ? (s.userId as any)._id : s.userId);
      studentByUserId.set(userIdKey, s);
      const key = String(s.parentId);
      const arr = childrenByParent.get(key) || [];
      arr.push(s);
      childrenByParent.set(key, arr);
    }
    for (const t of teachers) {
      const userIdKey = String(typeof t.userId === 'object' && t.userId !== null ? (t.userId as any)._id : t.userId);
      teacherByUserId.set(userIdKey, t);
    }

    const parentByUserId = new Map<string, any>();
    for (const p of parents) {
      parentById.set(String(p._id), p);
      const parent = {
        ...p,
        id: String(p._id),
        children: (childrenByParent.get(String(p._id)) || []).map((c) => ({ ...c, id: String(c._id) })),
      };
      if (p.userId) parentByUserId.set(String(p.userId), parent);
    }

    for (const s of students) {
      if (s.parentId) {
        const parentDoc = parentById.get(String(s.parentId));
        if (parentDoc?.userId) {
          const parentUser = userById.get(String(parentDoc.userId));
          if (parentUser) {
            (s as any).parentId = { _id: parentDoc._id, userId: { firstName: parentUser.firstName, lastName: parentUser.lastName } };
          }
        }
      }
    }

    const result = users.map((u) => {
      const obj = u.toObject();
      if (u.role === 'PARENT') {
        const parent = parentByUserId.get(String(u._id));
        if (parent) return { ...obj, parent };
      } else if (u.role === 'STUDENT') {
        const student = studentByUserId.get(String(u._id));
        if (student) return { ...obj, student: { ...student, id: String(student._id) } };
      } else if (u.role === 'TEACHER') {
        const teacher = teacherByUserId.get(String(u._id));
        if (teacher) return { ...obj, teacher: { ...teacher, id: String(teacher._id) } };
      }
      return obj;
    });

    res.json({ users: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getUser = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const canSeeSalary = req.user?.role === 'ADMIN' || req.user?.role === 'BURSAR' || req.user?.id === id;
    res.json({ user: canSeeSalary ? user : { ...user.toObject(), salary: undefined } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { firstName, lastName, email, role } = req.body;
    if (role !== undefined && !VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (role !== undefined && role !== user.role) {
      const conflict = await assertSingleInstanceAvailable(role, id);
      if (conflict) return res.status(400).json({ message: conflict });
    }
    const update: any = {};
    if (firstName !== undefined) update.firstName = firstName;
    if (lastName !== undefined) update.lastName = lastName;
    if (email !== undefined) update.email = email;
    if (role !== undefined) update.role = role;
    const updated = await User.findByIdAndUpdate(id, update, { new: true });
    res.json({ user: updated });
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

export const getStaffUsers = async (_req: Request, res: Response) => {
  try {
    const users = await User.find({ role: { $in: ['TEACHER', 'DOS', 'DOD', 'BURSAR'] } })
      .select('firstName lastName email role salary')
      .sort({ role: 1, firstName: 1 });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateStaffSalary = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { salary } = req.body;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!['TEACHER', 'DOS', 'DOD', 'BURSAR'].includes(user.role)) {
      return res.status(400).json({ message: 'Salary can only be set for staff and teachers' });
    }
    const nextSalary = salary === null || salary === '' ? null : Number(salary);
    if (nextSalary !== null && (!Number.isFinite(nextSalary) || nextSalary < 0)) {
      return res.status(400).json({ message: 'Invalid salary amount' });
    }
    const updated = await User.findByIdAndUpdate(id, { salary: nextSalary }, { new: true })
      .select('firstName lastName email role salary');
    res.json({ user: updated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSchoolContacts = async (_req: Request, res: Response) => {
  try {
    const contacts = await User.find({ role: { $in: ['ADMIN', 'DOS', 'DOD', 'BURSAR'] } })
      .select('firstName lastName email role phone')
      .sort({ role: 1, firstName: 1 });
    res.json({ contacts });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
