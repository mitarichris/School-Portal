import mongoose, { Schema, Document } from 'mongoose';

export interface ITransaction extends Document {
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  category: string;
  description: string;
  reference?: string;
  date: Date;
  recordedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    type: { type: String, enum: ['INCOME', 'EXPENSE'], required: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, required: true },
    description: { type: String, required: true },
    reference: String,
    date: { type: Date, required: true, default: Date.now },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

transactionSchema.index({ date: -1 });
transactionSchema.index({ type: 1 });

export default mongoose.model<ITransaction>('Transaction', transactionSchema);
