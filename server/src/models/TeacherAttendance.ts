import mongoose, { Schema, Document } from 'mongoose';

export interface ITeacherAttendance extends Document {
  teacherId: mongoose.Types.ObjectId;
  date: Date;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'LEAVE';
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
    status: { type: String, enum: ['PRESENT', 'ABSENT', 'LATE', 'LEAVE'], required: true },
    term: String,
    remarks: String,
    recordedById: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

teacherAttendanceSchema.index({ teacherId: 1, date: 1 }, { unique: true });

export default mongoose.model<ITeacherAttendance>('TeacherAttendance', teacherAttendanceSchema);
