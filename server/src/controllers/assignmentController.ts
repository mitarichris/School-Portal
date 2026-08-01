import { Request, Response } from 'express';
import Assignment from '../models/Assignment';
import Submission from '../models/Submission';

export const getAssignments = async (_req: Request, res: Response) => {
  try {
    const assignments = await Assignment.find().populate('teacherId').populate('courseId').sort({ createdAt: -1 });
    res.json({ assignments });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAssignment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const assignment = await Assignment.findById(id).populate('teacherId').populate('courseId').populate({ path: 'submissions', populate: 'studentId' });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    res.json({ assignment });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createAssignment = async (req: Request, res: Response) => {
  try {
    const { title, description, fileUrl, dueDate, maxScore, totalPoints, teacherId, courseId } = req.body;
    const finalFileUrl = req.file ? `/uploads/${req.file.filename}` : fileUrl;
    const assignment = await Assignment.create({
      title, description, fileUrl: finalFileUrl,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      totalPoints: totalPoints ? parseInt(totalPoints) : undefined,
      teacherId, courseId: courseId || undefined,
    });
    const populated = await Assignment.findById(assignment._id).populate('teacherId').populate('courseId');
    res.status(201).json({ assignment: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateAssignment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, description, fileUrl, dueDate, maxScore, totalPoints, courseId } = req.body;
    const update: Record<string, any> = {
      title, description,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      maxScore: maxScore ? parseInt(maxScore) : undefined,
      totalPoints: totalPoints ? parseInt(totalPoints) : undefined,
      courseId: courseId || undefined,
    };
    if (req.file) {
      update.fileUrl = `/uploads/${req.file.filename}`;
    } else if (fileUrl) {
      update.fileUrl = fileUrl;
    }
    const assignment = await Assignment.findByIdAndUpdate(id, update, { new: true });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    const populated = await Assignment.findById(assignment._id).populate('teacherId').populate('courseId');
    res.json({ assignment: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteAssignment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Assignment.findByIdAndDelete(id);
    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getCourseAssignments = async (req: Request, res: Response) => {
  try {
    const courseId = String(req.params.courseId);
    const assignments = await Assignment.find({ courseId }).populate('submissions').sort({ createdAt: -1 });
    res.json({ assignments });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const submitAssignment = async (req: Request, res: Response) => {
  try {
    const assignmentId = String(req.params.assignmentId);
    const { studentId, fileUrl, content } = req.body;
    const finalFileUrl = req.file ? `/uploads/${req.file.filename}` : fileUrl;
    const submission = await Submission.create({ studentId, assignmentId, fileUrl: finalFileUrl, content });
    const populated = await Submission.findById(submission._id).populate('studentId');
    res.status(201).json({ submission: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Already submitted this assignment' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const gradeSubmission = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { score, feedback } = req.body;
    const submission = await Submission.findByIdAndUpdate(id, { score, feedback, gradedAt: new Date() }, { new: true }).populate('studentId');
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    res.json({ submission });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
