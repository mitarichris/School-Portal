import mongoose, { Schema, Document } from 'mongoose';

export interface IBudget extends Document {
  name: string;
  category: string;
  amount: number;
  spent: number;
  term: string;
  year: number;
  notes?: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const budgetSchema = new Schema<IBudget>(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    spent: { type: Number, required: true, default: 0, min: 0 },
    term: { type: String, required: true },
    year: { type: Number, required: true },
    notes: String,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

budgetSchema.index({ year: 1, term: 1 });

export default mongoose.model<IBudget>('Budget', budgetSchema);
