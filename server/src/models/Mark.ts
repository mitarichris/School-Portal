import mongoose, { Schema, Document } from 'mongoose';

export interface IMark extends Document {
  score: number;
  totalScore?: number;
  grade?: string;
  remarks?: string;
  term?: string;
  academicYear?: string;
  studentId: mongoose.Types.ObjectId;
  subjectId: mongoose.Types.ObjectId;
  examId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const markSchema = new Schema<IMark>(
  {
    score: { type: Number, required: true },
    totalScore: Number,
    grade: String,
    remarks: String,
    term: String,
    academicYear: String,
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    examId: { type: Schema.Types.ObjectId, ref: 'Exam' },
  },
  { timestamps: true }
);

export default mongoose.model<IMark>('Mark', markSchema);
