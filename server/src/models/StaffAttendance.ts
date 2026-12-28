import mongoose, { Schema, Document } from 'mongoose';

export interface IStaffAttendance extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'LEAVE';
  workStatus: 'CLOCKED_IN' | 'ON_BREAK' | 'CLOCKED_OUT';
  clockInAt?: Date;
  breakInAt?: Date;
  breakOutAt?: Date;
  clockOutAt?: Date;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const staffAttendanceSchema = new Schema<IStaffAttendance>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ['PRESENT', 'ABSENT', 'LATE', 'LEAVE'], required: true, default: 'PRESENT' },
    workStatus: { type: String, enum: ['CLOCKED_IN', 'ON_BREAK', 'CLOCKED_OUT'], default: 'CLOCKED_IN' },
    clockInAt: Date,
    breakInAt: Date,
    breakOutAt: Date,
    clockOutAt: Date,
    remarks: String,
  },
  { timestamps: true }
);

staffAttendanceSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model<IStaffAttendance>('StaffAttendance', staffAttendanceSchema);
