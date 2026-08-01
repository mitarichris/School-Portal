import mongoose, { Schema, Document } from 'mongoose';

export interface IParent extends Document {
  userId: mongoose.Types.ObjectId;
  phone?: string;
  address?: string;
  occupation?: string;
  createdAt: Date;
  updatedAt: Date;
}

const parentSchema = new Schema<IParent>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    phone: String,
    address: String,
    occupation: String,
  },
  { timestamps: true }
);

export default mongoose.model<IParent>('Parent', parentSchema);
