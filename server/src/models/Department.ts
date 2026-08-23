import mongoose, { Schema, Document } from 'mongoose';

export interface IDepartment extends Document {
  name: string;
  code: string;
  level?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const departmentSchema = new Schema<IDepartment>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true },
    level: String,
    description: String,
  },
  { timestamps: true }
);

departmentSchema.index({ code: 1, level: 1 }, { unique: true, sparse: true });

export default mongoose.model<IDepartment>('Department', departmentSchema);
