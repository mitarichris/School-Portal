import mongoose, { Schema, Document } from 'mongoose';

export interface IExam extends Document {
  title: string;
  description?: string;
  examDate?: Date;
  duration?: number;
  maxScore?: number;
  type?: string;
  teacherId: mongoose.Types.ObjectId;
  courseId?: mongoose.Types.ObjectId;
  subjectId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const examSchema = new Schema<IExam>(
  {
    title: { type: String, required: true },
    description: String,
    examDate: Date,
    duration: Number,
    maxScore: Number,
    type: String,
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject' },
  },
  { timestamps: true }
);

export default mongoose.model<IExam>('Exam', examSchema);
