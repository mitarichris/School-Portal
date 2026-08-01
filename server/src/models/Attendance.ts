import mongoose, { Schema, Document } from 'mongoose';

export interface IAttendance extends Document {
  status: string;
  date: Date;
  remarks?: string;
  studentId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendance>(
  {
    status: { type: String, required: true },
    date: { type: Date, required: true },
    remarks: String,
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IAttendance>('Attendance', attendanceSchema);
