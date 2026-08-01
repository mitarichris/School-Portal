import { Request, Response } from 'express';
import Suggestion from '../models/Suggestion';

export const getSuggestions = async (_req: Request, res: Response) => {
  try {
    const suggestions = await Suggestion.find().populate('parentId').sort({ createdAt: -1 });
    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createSuggestion = async (req: Request, res: Response) => {
  try {
    const { parentId, message, category } = req.body;
    const suggestion = await Suggestion.create({ parentId, message, category });
    const populated = await Suggestion.findById(suggestion._id).populate('parentId');
    res.status(201).json({ suggestion: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateSuggestionStatus = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { status } = req.body;
    const suggestion = await Suggestion.findByIdAndUpdate(id, { status }, { new: true });
    if (!suggestion) return res.status(404).json({ message: 'Suggestion not found' });
    res.json({ suggestion });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteSuggestion = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Suggestion.findByIdAndDelete(id);
    res.json({ message: 'Suggestion deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
