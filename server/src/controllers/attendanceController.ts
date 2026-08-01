import { Request, Response } from 'express';
import Attendance from '../models/Attendance';

export const getAttendanceRecords = async (_req: Request, res: Response) => {
  try {
    const records = await Attendance.find().populate({ path: 'studentId', populate: { path: 'userId', select: 'firstName lastName' } }).sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const markAttendance = async (req: Request, res: Response) => {
  try {
    const { studentId, status, date, remarks } = req.body;
    const record = await Attendance.create({ studentId, status, date: new Date(date), remarks });
    const populated = await Attendance.findById(record._id).populate({ path: 'studentId', populate: { path: 'userId', select: 'firstName lastName' } });
    res.status(201).json({ record: populated });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Attendance already marked for this student on this date' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateAttendance = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { status, remarks } = req.body;
    const record = await Attendance.findByIdAndUpdate(id, { status, remarks }, { new: true });
    if (!record) return res.status(404).json({ message: 'Attendance record not found' });
    res.json({ record });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteAttendance = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await Attendance.findByIdAndDelete(id);
    res.json({ message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getStudentAttendance = async (req: Request, res: Response) => {
  try {
    const studentId = String(req.params.studentId);
    const records = await Attendance.find({ studentId }).sort({ date: -1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const markBulkAttendance = async (req: Request, res: Response) => {
  try {
    const { records } = req.body;
    const created = [];
    for (const r of records) {
      try {
        const record = await Attendance.create({
          studentId: r.studentId,
          status: r.status,
          date: new Date(r.date),
          remarks: r.remarks,
        });
        created.push(record);
      } catch (e: any) {
        if (e.code === 11000) continue;
      }
    }
    res.status(201).json({ records: created, count: created.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
