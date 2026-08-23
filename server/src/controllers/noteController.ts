import { Response } from 'express';
import Note from '../models/Note';
import { AuthRequest } from '../middleware/auth';
import { resolveTeacherCourseIds } from '../utils/teacherScope';
import { resolveStudentCourseIds, canAccessCourse } from '../utils/studentScope';

export const getNotes = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.user?.role === 'STUDENT') {
      filter.courseId = { $in: await resolveStudentCourseIds(req) };
    } else {
      const courseIds = await resolveTeacherCourseIds(req);
      if (courseIds) filter.courseId = { $in: courseIds };
    }
    const notes = await Note.find(filter).populate('teacherId').populate('courseId').sort({ createdAt: -1 });
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getNote = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const note = await Note.findById(id).populate('teacherId').populate('courseId');
    if (!note) return res.status(404).json({ message: 'Note not found' });
    if (!(await canAccessCourse(req, note.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this note' });
    }
    res.json({ note });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createNote = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, fileType, fileSize, teacherId, courseId } = req.body;
    if (!(await canAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized to create notes for this course' });
    }
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl;
    const note = await Note.create({
      title, description, fileUrl, fileType,
      fileSize: req.file ? req.file.size : (fileSize ? parseInt(fileSize) : undefined),
      teacherId, courseId: courseId || undefined,
    });
    const populated = await Note.findById(note._id).populate('teacherId').populate('courseId');
    res.status(201).json({ note: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateNote = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, description, fileType, fileSize, courseId } = req.body;
    const existing = await Note.findById(id);
    if (!existing) return res.status(404).json({ message: 'Note not found' });
    if (!(await canAccessCourse(req, existing.courseId?.toString())) || !(await canAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized for this note' });
    }
    const update: Record<string, any> = { title, description, courseId: courseId || undefined };
    if (req.file) {
      update.fileUrl = `/uploads/${req.file.filename}`;
      update.fileSize = req.file.size;
    } else if (req.body.fileUrl) {
      update.fileUrl = req.body.fileUrl;
    }
    update.fileType = fileType;
    if (fileSize && !req.file) update.fileSize = parseInt(fileSize);
    const note = await Note.findByIdAndUpdate(id, update, { new: true });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    const populated = await Note.findById(note._id).populate('teacherId').populate('courseId');
    res.json({ note: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteNote = async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await Note.findById(id);
    if (!existing) return res.status(404).json({ message: 'Note not found' });
    if (!(await canAccessCourse(req, existing.courseId?.toString()))) {
      return res.status(403).json({ message: 'Not authorized for this note' });
    }
    await Note.findByIdAndDelete(id);
    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseNotes = async (req: AuthRequest, res: Response) => {
  try {
    const courseId = String(req.params.courseId);
    if (!(await canAccessCourse(req, courseId))) {
      return res.status(403).json({ message: 'Not authorized for this course' });
    }
    const notes = await Note.find({ courseId }).populate('teacherId').sort({ createdAt: -1 });
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
