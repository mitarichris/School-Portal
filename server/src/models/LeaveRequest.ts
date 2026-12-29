import mongoose, { Schema, Document } from 'mongoose';
import { LEAVE_TYPES, LEAVE_STATUSES, LeaveType, LeaveStatus } from '../utils/leave';

export interface ILeaveRequest extends Document {
  userId: mongoose.Types.ObjectId;
  userName?: string;
  userRole?: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  reason?: string;
  daysCount: number;
  status: LeaveStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  reviewNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const leaveRequestSchema = new Schema<ILeaveRequest>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: String,
    userRole: String,
    type: { type: String, required: true, enum: LEAVE_TYPES },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    reason: String,
    daysCount: { type: Number, required: true },
    status: { type: String, required: true, enum: LEAVE_STATUSES, default: 'PENDING' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewNote: String,
  },
  { timestamps: true }
);

export default mongoose.model<ILeaveRequest>('LeaveRequest', leaveRequestSchema);
