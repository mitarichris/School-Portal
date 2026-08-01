import { Request, Response } from 'express';
import Discipline from '../models/Discipline';

export const getDisciplineRecords = async (_req: Request, res: Response) => {
  try {
    const records = await Discipline.find().populate('studentId').sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getDisciplineRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const record = await Discipline.findById(id).populate('studentId');
    if (!record) return res.status(404).json({ message: 'Discipline record not found' });
    res.json({ record });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createDisciplineRecord = async (req: Request, res: Response) => {
  try {
    const { studentId, incident, description, severity, action, recordedById } = req.body;
    const record = await Discipline.create({ studentId, incident, description, severity, action, recordedById: recordedById || undefined });
    const populated = await Discipline.findById(record._id).populate('studentId');
    res.status(201).json({ record: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateDisciplineRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { incident, description, severity, action } = req.body;
    const record = await Discipline.findByIdAndUpdate(id, { incident, description, severity, action }, { new: true });
    if (!record) return res.status(404).json({ message: 'Discipline record not found' });
    res.json({ record });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteDisciplineRecord = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Discipline.findByIdAndDelete(id);
    res.json({ message: 'Discipline record deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
