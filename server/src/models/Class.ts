import mongoose, { Schema, Document } from 'mongoose';

export interface IClass extends Document {
  name: string;
  section?: string;
  room?: string;
  capacity?: number;
  departmentId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const classSchema = new Schema<IClass>(
  {
    name: { type: String, required: true, unique: true },
    section: String,
    room: String,
    capacity: Number,
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
  },
  { timestamps: true }
);

export default mongoose.model<IClass>('Class', classSchema);
