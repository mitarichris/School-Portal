import { Request, Response } from 'express';
import Announcement from '../models/Announcement';
import { AuthRequest } from '../middleware/auth';

export const getAnnouncements = async (_req: Request, res: Response) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.json({ announcements });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAnnouncement = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const announcement = await Announcement.findById(id);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });
    res.json({ announcement });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createAnnouncement = async (req: AuthRequest, res: Response) => {
  try {
    const { title, content, target, priority } = req.body;
    const announcement = await Announcement.create({ title, content, target, priority, createdById: req.user!.id });
    res.status(201).json({ announcement });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateAnnouncement = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { title, content, target, priority } = req.body;
    const announcement = await Announcement.findByIdAndUpdate(id, { title, content, target, priority }, { new: true });
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });
    res.json({ announcement });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Announcement.findByIdAndDelete(id);
    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
