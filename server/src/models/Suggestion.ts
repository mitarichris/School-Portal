import mongoose, { Schema, Document } from 'mongoose';

export interface ISuggestion extends Document {
  message: string;
  category?: string;
  status?: string;
  parentId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const suggestionSchema = new Schema<ISuggestion>(
  {
    message: { type: String, required: true },
    category: String,
    status: { type: String, default: 'pending' },
    parentId: { type: Schema.Types.ObjectId, ref: 'Parent', required: true },
  },
  { timestamps: true }
);

export default mongoose.model<ISuggestion>('Suggestion', suggestionSchema);
