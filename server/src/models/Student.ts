import mongoose, { Schema, Document } from 'mongoose';

export interface IStudent extends Document {
  userId: mongoose.Types.ObjectId;
  level?: string;
  passedLevel?: boolean;
  gender?: string;
  dateOfBirth?: Date;
  phone?: string;
  address?: string;
  departmentId?: mongoose.Types.ObjectId;
  parentId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const studentSchema = new Schema<IStudent>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    level: String,
    passedLevel: { type: Boolean, default: false },
    gender: String,
    dateOfBirth: Date,
    phone: String,
    address: String,
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
    parentId: { type: Schema.Types.ObjectId, ref: 'Parent' },
  },
  { timestamps: true }
);

export default mongoose.model<IStudent>('Student', studentSchema);
