import mongoose, { Schema, Document } from 'mongoose';

export interface ITeacherAttendance extends Document {
  teacherId: mongoose.Types.ObjectId;
  date: Date;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'LEAVE';
  workStatus: 'CLOCKED_IN' | 'ON_BREAK' | 'CLOCKED_OUT';
  clockInAt?: Date;
  breakInAt?: Date;
  breakOutAt?: Date;
  clockOutAt?: Date;
  term?: string;
  remarks?: string;
  recordedById?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const teacherAttendanceSchema = new Schema<ITeacherAttendance>(
  {
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ['PRESENT', 'ABSENT', 'LATE', 'LEAVE'], required: true, default: 'PRESENT' },
    workStatus: { type: String, enum: ['CLOCKED_IN', 'ON_BREAK', 'CLOCKED_OUT'], default: 'CLOCKED_IN' },
    clockInAt: Date,
    breakInAt: Date,
    breakOutAt: Date,
    clockOutAt: Date,
    term: String,
    remarks: String,
    recordedById: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

teacherAttendanceSchema.index({ teacherId: 1, date: 1 }, { unique: true });

export default mongoose.model<ITeacherAttendance>('TeacherAttendance', teacherAttendanceSchema);
