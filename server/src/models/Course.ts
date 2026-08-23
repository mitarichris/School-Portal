import mongoose, { Schema, Document } from 'mongoose';

export interface ICourse extends Document {
  name: string;
  code: string;
  description?: string;
  credits?: number;
  term?: string;
  level?: string;
  teacherId?: mongoose.Types.ObjectId;
  departmentIds?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    description: String,
    credits: Number,
    term: String,
    level: String,
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher' },
    departmentIds: [{ type: Schema.Types.ObjectId, ref: 'Department' }],
  },
  { timestamps: true }
);

export default mongoose.model<ICourse>('Course', courseSchema);
