import { Request, Response } from 'express';
import LeaveRequest from '../models/LeaveRequest';
import User from '../models/User';
import { AuthRequest } from '../middleware/auth';
import { LEAVE_TYPES, LEAVE_STATUSES, parseDateOnly, countLeaveDays } from '../utils/leave';

export const getMyLeaveRequests = async (req: AuthRequest, res: Response) => {
  try {
    const leaveRequests = await LeaveRequest.find({ userId: req.user!.id }).sort({ createdAt: -1 });
    res.json({ leaveRequests });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getLeaveRequests = async (req: Request, res: Response) => {
  try {
    const status = String(req.query.status || '').trim().toUpperCase();
    const filter: Record<string, any> = {};
    if (LEAVE_STATUSES.includes(status as any)) filter.status = status;
    const leaveRequests = await LeaveRequest.find(filter).sort({ createdAt: -1 });
    res.json({ leaveRequests });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const previewLeaveRequest = async (req: Request, res: Response) => {
  try {
    const startDate = parseDateOnly(req.query.startDate);
    const endDate = parseDateOnly(req.query.endDate);
    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Dates must be YYYY-MM-DD' });
    }
    if (endDate < startDate) {
      return res.status(400).json({ message: 'Last day must be on or after first day' });
    }
    const daySpan = Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1;
    if (daySpan > 366) {
      return res.status(400).json({ message: 'Leave range cannot exceed 366 days' });
    }
    const daysCount = await countLeaveDays(startDate, endDate);
    res.json({ daysCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createLeaveRequest = async (req: AuthRequest, res: Response) => {
  try {
    const type = String(req.body.type || '').trim();
    if (!LEAVE_TYPES.includes(type as any)) {
      return res.status(400).json({ message: 'Invalid leave type' });
    }
    const startDate = parseDateOnly(req.body.startDate);
    const endDate = parseDateOnly(req.body.endDate);
    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Dates must be YYYY-MM-DD' });
    }
    if (endDate < startDate) {
      return res.status(400).json({ message: 'Last day must be on or after first day' });
    }
    const daySpan = Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1;
    if (daySpan > 366) {
      return res.status(400).json({ message: 'Leave range cannot exceed 366 days' });
    }
    const daysCount = await countLeaveDays(startDate, endDate);
    if (daysCount < 1) {
      return res.status(400).json({ message: 'Sundays and public holidays are not counted; choose at least one working day' });
    }
    const clientRequestId = req.body.clientRequestId ? String(req.body.clientRequestId).trim().slice(0, 100) : undefined;
    if (clientRequestId) {
      const existing = await LeaveRequest.findOne({ userId: req.user!.id, clientRequestId });
      if (existing) return res.json({ leaveRequest: existing });
    }
    const overlapping = await LeaveRequest.findOne({
      userId: req.user!.id,
      status: 'PENDING',
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    });
    if (overlapping) {
      return res.status(409).json({ message: 'You already have a pending leave request covering these dates.' });
    }
    const user = await User.findById(req.user!.id).select('firstName lastName role');
    const reason = req.body.reason ? String(req.body.reason).trim().slice(0, 1000) : undefined;
    try {
      const leaveRequest = await LeaveRequest.create({
        userId: req.user!.id,
        clientRequestId,
        userName: user ? `${user.firstName} ${user.lastName}` : req.user!.email,
        userRole: user?.role || req.user!.role,
        type,
        startDate,
        endDate,
        reason,
        daysCount,
        status: 'PENDING',
      });
      res.status(201).json({ leaveRequest });
    } catch (createError: any) {
      if (createError?.code === 11000 && clientRequestId) {
        const existing = await LeaveRequest.findOne({ userId: req.user!.id, clientRequestId });
        if (existing) return res.json({ leaveRequest: existing });
      }
      throw createError;
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const reviewLeaveRequest = async (req: AuthRequest, res: Response) => {
  try {
    const status = String(req.body.status || '').trim().toUpperCase();
    if (status !== 'APPROVED' && status !== 'REJECTED') {
      return res.status(400).json({ message: 'Status must be APPROVED or REJECTED' });
    }
    const leaveRequest = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      {
        status,
        reviewedBy: req.user!.id,
        reviewedAt: new Date(),
        reviewNote: req.body.reviewNote ? String(req.body.reviewNote).trim().slice(0, 1000) : undefined,
      },
      { new: true }
    );
    if (!leaveRequest) return res.status(404).json({ message: 'Leave request not found' });
    res.json({ leaveRequest });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteLeaveRequest = async (req: AuthRequest, res: Response) => {
  try {
    const leaveRequest = await LeaveRequest.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!leaveRequest) return res.status(404).json({ message: 'Leave request not found' });
    if (leaveRequest.status !== 'PENDING') {
      return res.status(400).json({ message: 'Only pending requests can be withdrawn' });
    }
    await leaveRequest.deleteOne();
    res.json({ message: 'Leave request withdrawn' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
