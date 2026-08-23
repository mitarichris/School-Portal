import { Request, Response } from 'express';
import StudentPayment from '../models/StudentPayment';
import Student from '../models/Student';
import { AuthRequest } from '../middleware/auth';

export const FEE_TOTALS: Record<string, number> = {
  SCHOOL_FEE: 200000,
  LUNCH: 25000,
};

export const getStudentPayments = async (req: AuthRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.studentId) filter.studentId = req.query.studentId;
    if (req.query.year) filter.year = Number(req.query.year);
    if (req.query.term) filter.term = req.query.term;
    if (req.query.type) filter.type = req.query.type;
    const payments = await StudentPayment.find(filter)
      .populate({ path: 'studentId', populate: [{ path: 'userId', select: 'firstName lastName' }, { path: 'departmentId', select: 'name code' }, { path: 'parentId', populate: { path: 'userId', select: 'firstName lastName' } }] })
      .populate('recordedBy', 'firstName lastName')
      .sort({ createdAt: -1 });
    res.json({ payments });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createStudentPayment = async (req: AuthRequest, res: Response) => {
  try {
    const { studentId, type, term, year, amountPaid, description } = req.body;
    if (!studentId || !type || !term || !year) {
      return res.status(400).json({ message: 'studentId, type, term, and year are required' });
    }
    if (!['SCHOOL_FEE', 'LUNCH'].includes(type)) {
      return res.status(400).json({ message: 'type must be SCHOOL_FEE or LUNCH' });
    }
    const paidAmount = Number(amountPaid) || 0;
    if (paidAmount < 0) {
      return res.status(400).json({ message: 'amountPaid must be >= 0' });
    }
    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const totalFee = FEE_TOTALS[type];
    const cappedPaid = Math.min(paidAmount, totalFee);

    const existing = await StudentPayment.findOne({ studentId, type, term, year });
    if (existing) {
      existing.amountPaid = Math.min(existing.amountPaid + cappedPaid, totalFee);
      if (existing.amountPaid >= totalFee) existing.paidAt = new Date();
      await existing.save();
      const populated = await StudentPayment.findById(existing._id)
        .populate({ path: 'studentId', populate: [{ path: 'userId', select: 'firstName lastName' }, { path: 'departmentId', select: 'name code' }, { path: 'parentId', populate: { path: 'userId', select: 'firstName lastName' } }] });
      return res.json({ payment: populated });
    }

    const payment = await StudentPayment.create({
      studentId, amount: totalFee, amountPaid: cappedPaid, type, term, year,
      description: description || `${type === 'SCHOOL_FEE' ? 'School Fee' : 'Lunch Money'} - ${term} ${year}`,
      paidAt: cappedPaid >= totalFee ? new Date() : undefined,
      recordedBy: req.user!.id,
    });
    const populated = await StudentPayment.findById(payment._id)
      .populate({ path: 'studentId', populate: [{ path: 'userId', select: 'firstName lastName' }, { path: 'departmentId', select: 'name code' }, { path: 'parentId', populate: { path: 'userId', select: 'firstName lastName' } }] });
    res.status(201).json({ payment: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateStudentPayment = async (req: AuthRequest, res: Response) => {
  try {
    const { amountPaid } = req.body;
    const update: Record<string, any> = {};
    if (amountPaid !== undefined) {
      const existing = await StudentPayment.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: 'Payment not found' });
      const totalFee = FEE_TOTALS[existing.type] || existing.amount;
      update.amountPaid = Math.min(Number(amountPaid), totalFee);
      if (update.amountPaid >= totalFee) update.paidAt = new Date();
      else update.paidAt = null;
    }
    const payment = await StudentPayment.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate({ path: 'studentId', populate: [{ path: 'userId', select: 'firstName lastName' }, { path: 'departmentId', select: 'name code' }, { path: 'parentId', populate: { path: 'userId', select: 'firstName lastName' } }] });
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json({ payment });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteStudentPayment = async (req: AuthRequest, res: Response) => {
  try {
    const payment = await StudentPayment.findByIdAndDelete(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json({ message: 'Payment deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentPaymentSummary = async (req: AuthRequest, res: Response) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const term = req.query.term as string | undefined;
    const filter: Record<string, any> = { year };
    if (term) filter.term = term;
    const [payments, students] = await Promise.all([
      StudentPayment.find(filter),
      Student.find({}),
    ]);

    const paidByStudentType = new Map<string, Record<string, number>>();
    for (const p of payments) {
      const sid = String(p.studentId);
      const byType = paidByStudentType.get(sid) || {};
      byType[p.type] = (byType[p.type] || 0) + p.amountPaid;
      paidByStudentType.set(sid, byType);
    }

    const feeTypes = Object.keys(FEE_TOTALS);
    const grandTotalPerStudent = feeTypes.reduce((s, t) => s + FEE_TOTALS[t], 0);

    let totalPaid = 0;
    let fullyPaidCount = 0;
    let partialCount = 0;
    let unpaidCount = 0;

    for (const student of students) {
      const sid = String(student._id);
      const byType = paidByStudentType.get(sid) || {};
      let studentPaid = 0;
      let studentRemaining = 0;
      for (const t of feeTypes) {
        const paid = Math.min(byType[t] || 0, FEE_TOTALS[t]);
        studentPaid += paid;
        studentRemaining += Math.max(FEE_TOTALS[t] - paid, 0);
      }
      totalPaid += studentPaid;
      if (studentRemaining === 0) fullyPaidCount++;
      else if (studentPaid > 0) partialCount++;
      else unpaidCount++;
    }

    const totalDue = students.length * grandTotalPerStudent;
    const totalPending = totalDue - totalPaid;
    res.json({ totalPaid, totalPending, totalDue, fullyPaidCount, partialCount, unpaidCount, totalCount: students.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
