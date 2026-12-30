import mongoose, { Schema, Document } from 'mongoose';

export const CALENDAR_EVENT_CATEGORIES = ['EVENT', 'EXAM', 'TERM', 'CEREMONY'] as const;
export type CalendarEventCategory = (typeof CALENDAR_EVENT_CATEGORIES)[number];

export interface ICalendarEvent extends Document {
  title: string;
  description?: string;
  date: Date;
  endDate?: Date;
  category: CalendarEventCategory;
  createdById?: string;
  createdAt: Date;
  updatedAt: Date;
}

const calendarEventSchema = new Schema<ICalendarEvent>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    date: { type: Date, required: true },
    endDate: { type: Date },
    category: { type: String, enum: CALENDAR_EVENT_CATEGORIES, default: 'EVENT' },
    createdById: { type: String },
  },
  { timestamps: true }
);

calendarEventSchema.index({ date: 1 });

export default mongoose.model<ICalendarEvent>('CalendarEvent', calendarEventSchema);
