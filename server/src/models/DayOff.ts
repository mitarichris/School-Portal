import mongoose, { Schema, Document } from 'mongoose';

export interface IDayOff extends Document {
  date: Date;
  reason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const dayOffSchema = new Schema<IDayOff>(
  {
    date: { type: Date, required: true },
    reason: String,
  },
  { timestamps: true }
);

dayOffSchema.index({ date: 1 }, { unique: true });

export default mongoose.model<IDayOff>('DayOff', dayOffSchema);
