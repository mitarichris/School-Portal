import mongoose, { Schema, Document } from 'mongoose';

export interface ISubmission extends Document {
  fileUrl?: string;
  content?: string;
  score?: number;
  feedback?: string;
  submittedAt?: Date;
  gradedAt?: Date;
  studentId: mongoose.Types.ObjectId;
  assignmentId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const submissionSchema = new Schema<ISubmission>(
  {
    fileUrl: String,
    content: String,
    score: Number,
    feedback: String,
    submittedAt: { type: Date, default: Date.now },
    gradedAt: Date,
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    assignmentId: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
  },
  { timestamps: true }
);

submissionSchema.index({ studentId: 1, assignmentId: 1 }, { unique: true });

export default mongoose.model<ISubmission>('Submission', submissionSchema);
