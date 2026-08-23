import mongoose, { Schema, Document } from 'mongoose';

export interface ITimetable extends Document {
  departmentId: mongoose.Types.ObjectId;
  level: string;
  day: string;
  startTime: string;
  endTime: string;
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const timetableSchema = new Schema<ITimetable>(
  {
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    level: { type: String, required: true },
    day: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
  },
  { timestamps: true }
);

timetableSchema.index({ departmentId: 1, level: 1, day: 1, startTime: 1 }, { unique: true });

export default mongoose.model<ITimetable>('Timetable', timetableSchema);
