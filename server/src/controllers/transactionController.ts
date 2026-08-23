import { Request, Response } from 'express';
import Transaction from '../models/Transaction';
import { AuthRequest } from '../middleware/auth';

export const getTransactions = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) (filter.date as any).$gte = new Date(String(req.query.from));
      if (req.query.to) (filter.date as any).$lte = new Date(String(req.query.to));
    }
    const transactions = await Transaction.find(filter)
      .populate('recordedBy', 'firstName lastName')
      .sort({ date: -1 });
    res.json({ transactions });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createTransaction = async (req: AuthRequest, res: Response) => {
  try {
    const { type, amount, category, description, reference, date } = req.body;
    if (!type || !amount || !category || !description) {
      return res.status(400).json({ message: 'Type, amount, category, and description are required' });
    }
    const transaction = await Transaction.create({
      type, amount, category, description, reference,
      date: date ? new Date(date) : new Date(),
      recordedBy: req.user!.id,
    });
    res.status(201).json({ transaction });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateTransaction = async (req: AuthRequest, res: Response) => {
  try {
    const { type, amount, category, description, reference, date } = req.body;
    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { type, amount, category, description, reference, date: date ? new Date(date) : undefined },
      { new: true }
    );
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ transaction });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteTransaction = async (req: AuthRequest, res: Response) => {
  try {
    const transaction = await Transaction.findByIdAndDelete(req.params.id);
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ message: 'Transaction deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTransactionSummary = async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [monthTransactions, yearTransactions] = await Promise.all([
      Transaction.find({ date: { $gte: startOfMonth } }),
      Transaction.find({ date: { $gte: startOfYear } }),
    ]);

    const monthIncome = monthTransactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
    const monthExpense = monthTransactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
    const yearIncome = yearTransactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
    const yearExpense = yearTransactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);

    const recentTransactions = await Transaction.find()
      .populate('recordedBy', 'firstName lastName')
      .sort({ date: -1 })
      .limit(10);

    res.json({
      month: { income: monthIncome, expense: monthExpense, balance: monthIncome - monthExpense },
      year: { income: yearIncome, expense: yearExpense, balance: yearIncome - yearExpense },
      recentTransactions,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
