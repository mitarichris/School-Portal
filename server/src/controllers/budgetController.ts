import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Budget from '../models/Budget';
import StaffPayment from '../models/StaffPayment';
import { AuthRequest } from '../middleware/auth';

const calcSpentForBudgets = async (budgetIds: mongoose.Types.ObjectId[]) => {
  if (!budgetIds.length) return new Map<string, number>();
  const result = await StaffPayment.aggregate([
    { $match: { budgetId: { $in: budgetIds }, paid: true } },
    { $group: { _id: '$budgetId', total: { $sum: '$amount' } } },
  ]);
  const map = new Map<string, number>();
  for (const r of result) map.set(r._id.toString(), r.total);
  return map;
};

export const getBudgets = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.year) filter.year = Number(req.query.year);
    if (req.query.term) filter.term = req.query.term;
    const budgets = await Budget.find(filter)
      .populate('createdBy', 'firstName lastName')
      .sort({ year: -1, term: 1 });

    const spentMap = await calcSpentForBudgets(budgets.map((b) => b._id));
    const result = budgets.map((b) => ({
      ...b.toObject(),
      spent: spentMap.get(b._id.toString()) || 0,
    }));

    res.json({ budgets: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createBudget = async (req: AuthRequest, res: Response) => {
  try {
    const { name, category, amount, term, year, notes } = req.body;
    if (!name || !category || !amount || !term || !year) {
      return res.status(400).json({ message: 'Name, category, amount, term, and year are required' });
    }
    const budget = await Budget.create({
      name, category, amount, term, year, notes,
      createdBy: req.user!.id,
    });
    res.status(201).json({ budget });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateBudget = async (req: AuthRequest, res: Response) => {
  try {
    const { name, category, amount, term, year, notes } = req.body;
    const update: Record<string, any> = {};
    if (name !== undefined) update.name = name;
    if (category !== undefined) update.category = category;
    if (amount !== undefined) update.amount = amount;
    if (term !== undefined) update.term = term;
    if (year !== undefined) update.year = year;
    if (notes !== undefined) update.notes = notes;
    const budget = await Budget.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true }
    );
    if (!budget) return res.status(404).json({ message: 'Budget not found' });
    res.json({ budget });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteBudget = async (req: AuthRequest, res: Response) => {
  try {
    const budget = await Budget.findByIdAndDelete(req.params.id);
    if (!budget) return res.status(404).json({ message: 'Budget not found' });
    res.json({ message: 'Budget deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getBudgetSummary = async (req: AuthRequest, res: Response) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const budgets = await Budget.find({ year });
    const total = budgets.reduce((s, b) => s + b.amount, 0);
    const spentMap = await calcSpentForBudgets(budgets.map((b) => b._id));
    const spent = budgets.reduce((s, b) => s + (spentMap.get(b._id.toString()) || 0), 0);
    res.json({ total, spent, remaining: total - spent, count: budgets.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
