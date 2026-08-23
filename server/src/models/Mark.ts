import mongoose, { Schema, Document } from 'mongoose';

export interface IMark extends Document {
  score: number;
  totalScore?: number;
  assignmentScore?: number;
  examScore?: number;
  grade?: string;
  remarks?: string;
  term?: string;
  academicYear?: string;
  studentId: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  examId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const markSchema = new Schema<IMark>(
  {
    score: { type: Number, required: true },
    totalScore: Number,
    assignmentScore: Number,
    examScore: Number,
    grade: String,
    remarks: String,
    term: String,
    academicYear: String,
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    examId: { type: Schema.Types.ObjectId, ref: 'Exam' },
  },
  { timestamps: true }
);

markSchema.index({ studentId: 1, courseId: 1, term: 1 }, { unique: true });

export default mongoose.model<IMark>('Mark', markSchema);
