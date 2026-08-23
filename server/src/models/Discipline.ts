import mongoose, { Schema, Document } from 'mongoose';

export interface IDiscipline extends Document {
  incident: string;
  description?: string;
  severity?: string;
  action?: string;
  marksDeducted?: number;
  date?: Date;
  studentId: mongoose.Types.ObjectId;
  recordedById?: string;
  createdAt: Date;
  updatedAt: Date;
}

const disciplineSchema = new Schema<IDiscipline>(
  {
    incident: { type: String, required: true },
    description: String,
    severity: String,
    action: String,
    marksDeducted: Number,
    date: { type: Date, default: Date.now },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    recordedById: String,
  },
  { timestamps: true }
);

export default mongoose.model<IDiscipline>('Discipline', disciplineSchema);
