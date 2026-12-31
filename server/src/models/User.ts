import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  password: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' | 'DOS' | 'DOD' | 'BURSAR';
  firstName: string;
  lastName: string;
  phone?: string;
  salary?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT', 'DOS', 'DOD', 'BURSAR'], required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    phone: { type: String },
    salary: { type: Number, min: 0, default: null },
  },
  { timestamps: true }
);

const stripPassword = (_doc: unknown, ret: any) => {
  delete ret.password;
  return ret;
};

userSchema.set('toJSON', { transform: stripPassword });
userSchema.set('toObject', { transform: stripPassword });

export default mongoose.model<IUser>('User', userSchema);
