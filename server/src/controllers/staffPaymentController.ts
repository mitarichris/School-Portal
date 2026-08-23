import { Request, Response } from 'express';
import StaffPayment from '../models/StaffPayment';
import { AuthRequest } from '../middleware/auth';

export const getStaffPayments = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.userId) {
      filter.$or = [{ userId: req.query.userId }, { teacherId: req.query.userId }];
    }
    if (req.query.year) filter.year = Number(req.query.year);
    if (req.query.month) filter.month = Number(req.query.month);
    if (req.query.paid !== undefined) filter.paid = req.query.paid === 'true';
    if (req.query.type) filter.type = req.query.type;
    let payments = await StaffPayment.find(filter)
      .populate('userId', 'firstName lastName email role')
      .populate('budgetId', 'name category term year')
      .populate('recordedBy', 'firstName lastName')
      .sort({ year: -1, month: -1 });

    const userIdsToFetch = new Set<string>();
    for (const p of payments) {
      const anyP = p as any;
      if (!anyP.userId && anyP.teacherId) userIdsToFetch.add(anyP.teacherId.toString());
    }
    let userMap: Record<string, any> = {};
    if (userIdsToFetch.size > 0) {
      const User = (await import('../models/User')).default;
      const users = await User.find({ _id: { $in: Array.from(userIdsToFetch) } }).select('firstName lastName email role');
      for (const u of users) userMap[u._id.toString()] = u;
    }

    payments = payments.map((p) => {
      const anyP = p.toObject() as any;
      if (!anyP.userId && anyP.teacherId && userMap[anyP.teacherId.toString()]) {
        anyP.userId = userMap[anyP.teacherId.toString()];
      }
      return anyP;
    }) as any;

    res.json({ payments });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createStaffPayment = async (req: AuthRequest, res: Response) => {
  try {
    const { userId, amount, type, term, year, month, description, budgetId } = req.body;
    if (!userId || !amount || !type || !term || !year || !month || !description) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    const payment = await StaffPayment.create({
      userId, amount, type, term, year, month, description, budgetId,
      recordedBy: req.user!.id,
    });
    const populated = await StaffPayment.findById(payment._id)
      .populate('userId', 'firstName lastName email role')
      .populate('budgetId', 'name category term year');
    res.status(201).json({ payment: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateStaffPayment = async (req: AuthRequest, res: Response) => {
  try {
    const { amount, type, term, year, month, description, paid, budgetId } = req.body;
    const update: Record<string, any> = {};
    if (amount !== undefined) update.amount = amount;
    if (type !== undefined) update.type = type;
    if (term !== undefined) update.term = term;
    if (year !== undefined) update.year = year;
    if (month !== undefined) update.month = month;
    if (description !== undefined) update.description = description;
    if (budgetId !== undefined) update.budgetId = budgetId || null;
    if (paid !== undefined) {
      update.paid = paid;
      if (paid) update.paidAt = new Date();
    }
    const payment = await StaffPayment.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('userId', 'firstName lastName email role')
      .populate('budgetId', 'name category term year');
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json({ payment });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteStaffPayment = async (req: AuthRequest, res: Response) => {
  try {
    const payment = await StaffPayment.findByIdAndDelete(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json({ message: 'Payment deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getPaymentSummary = async (req: AuthRequest, res: Response) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const payments = await StaffPayment.find({ year });
    const totalPaid = payments.filter((p) => p.paid).reduce((s, p) => s + p.amount, 0);
    const totalPending = payments.filter((p) => !p.paid).reduce((s, p) => s + p.amount, 0);
    const pendingCount = payments.filter((p) => !p.paid).length;
    res.json({ totalPaid, totalPending, pendingCount, totalCount: payments.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
