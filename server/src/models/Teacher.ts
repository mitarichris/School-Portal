import mongoose, { Schema, Document } from 'mongoose';

export interface ITeacher extends Document {
  userId: mongoose.Types.ObjectId;
  qualification?: string;
  phone?: string;
  address?: string;
  hireDate?: Date;
  departmentId?: mongoose.Types.ObjectId;
  courseIds?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const teacherSchema = new Schema<ITeacher>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    qualification: String,
    phone: String,
    address: String,
    hireDate: Date,
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
    courseIds: [{ type: Schema.Types.ObjectId, ref: 'Course' }],
  },
  { timestamps: true }
);

export default mongoose.model<ITeacher>('Teacher', teacherSchema);
