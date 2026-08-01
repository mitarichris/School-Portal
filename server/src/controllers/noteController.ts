import { Request, Response } from 'express';
import Note from '../models/Note';

export const getNotes = async (_req: Request, res: Response) => {
  try {
    const notes = await Note.find().populate('teacherId').populate('courseId').populate('subjectId').sort({ createdAt: -1 });
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getNote = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const note = await Note.findById(id).populate('teacherId').populate('courseId').populate('subjectId');
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json({ note });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createNote = async (req: Request, res: Response) => {
  try {
    const { title, description, fileType, fileSize, teacherId, courseId, subjectId } = req.body;
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl;
    const note = await Note.create({
      title, description, fileUrl, fileType,
      fileSize: req.file ? req.file.size : (fileSize ? parseInt(fileSize) : undefined),
      teacherId, courseId: courseId || undefined, subjectId: subjectId || undefined,
    });
    const populated = await Note.findById(note._id).populate('teacherId').populate('courseId');
    res.status(201).json({ note: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateNote = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, description, fileType, fileSize, courseId, subjectId } = req.body;
    const update: Record<string, any> = { title, description, courseId: courseId || undefined, subjectId: subjectId || undefined };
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

export const deleteNote = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Note.findByIdAndDelete(id);
    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseNotes = async (req: Request, res: Response) => {
  try {
    const courseId = String(req.params.courseId);
    const notes = await Note.find({ courseId }).populate('teacherId').sort({ createdAt: -1 });
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
