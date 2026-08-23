import mongoose, { Schema, Document } from 'mongoose';

export interface IExamSubmission extends Document {
  fileUrl?: string;
  content?: string;
  score?: number;
  feedback?: string;
  submittedAt?: Date;
  gradedAt?: Date;
  studentId: mongoose.Types.ObjectId;
  examId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const examSubmissionSchema = new Schema<IExamSubmission>(
  {
    fileUrl: String,
    content: String,
    score: Number,
    feedback: String,
    submittedAt: { type: Date, default: Date.now },
    gradedAt: Date,
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true },
  },
  { timestamps: true }
);

examSubmissionSchema.index({ studentId: 1, examId: 1 }, { unique: true });

export default mongoose.model<IExamSubmission>('ExamSubmission', examSubmissionSchema);
