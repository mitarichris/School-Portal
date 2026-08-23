import mongoose, { Schema, Document } from 'mongoose';

export interface IStudentPayment extends Document {
  studentId: mongoose.Types.ObjectId;
  amount: number;
  amountPaid: number;
  type: 'SCHOOL_FEE' | 'LUNCH';
  term: string;
  year: number;
  description: string;
  paidAt?: Date;
  recordedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const studentPaymentSchema = new Schema<IStudentPayment>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    amount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, required: true, min: 0, default: 0 },
    type: { type: String, enum: ['SCHOOL_FEE', 'LUNCH'], required: true },
    term: { type: String, required: true },
    year: { type: Number, required: true },
    description: { type: String, default: '' },
    paidAt: Date,
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

studentPaymentSchema.index({ studentId: 1, type: 1, term: 1, year: 1 });
studentPaymentSchema.index({ paidAt: 1 });

export default mongoose.model<IStudentPayment>('StudentPayment', studentPaymentSchema);
