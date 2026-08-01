import mongoose, { Schema, Document } from 'mongoose';

export interface IAssignment extends Document {
  title: string;
  description?: string;
  fileUrl?: string;
  dueDate?: Date;
  maxScore?: number;
  totalPoints?: number;
  teacherId: mongoose.Types.ObjectId;
  courseId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const assignmentSchema = new Schema<IAssignment>(
  {
    title: { type: String, required: true },
    description: String,
    fileUrl: String,
    dueDate: Date,
    maxScore: Number,
    totalPoints: Number,
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
  },
  { timestamps: true }
);

export default mongoose.model<IAssignment>('Assignment', assignmentSchema);
