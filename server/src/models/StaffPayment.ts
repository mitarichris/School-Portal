import mongoose, { Schema, Document } from 'mongoose';

export interface IStaffPayment extends Document {
  userId: mongoose.Types.ObjectId;
  budgetId?: mongoose.Types.ObjectId;
  amount: number;
  type: 'SALARY' | 'BONUS' | 'ALLOWANCE' | 'DEDUCTION' | 'OTHER';
  term: string;
  year: number;
  month: number;
  description: string;
  paid: boolean;
  paidAt?: Date;
  recordedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const staffPaymentSchema = new Schema<IStaffPayment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    budgetId: { type: Schema.Types.ObjectId, ref: 'Budget' },
    amount: { type: Number, required: true, min: 0 },
    type: { type: String, enum: ['SALARY', 'BONUS', 'ALLOWANCE', 'DEDUCTION', 'OTHER'], required: true },
    term: { type: String, required: true },
    year: { type: Number, required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    description: { type: String, required: true },
    paid: { type: Boolean, default: false },
    paidAt: Date,
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

staffPaymentSchema.index({ userId: 1, year: 1, month: 1 });
staffPaymentSchema.index({ paid: 1 });

export default mongoose.model<IStaffPayment>('StaffPayment', staffPaymentSchema);
