import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import DayOff from '../models/DayOff';
import CalendarEvent, { CALENDAR_EVENT_CATEGORIES } from '../models/CalendarEvent';
import { RWANDA_HOLIDAYS } from '../utils/holidays';

export const getCalendar = async (req: AuthRequest, res: Response) => {
  try {
    const yearParam = Number(req.query.year);
    const year = Number.isInteger(yearParam) && yearParam >= 2000 && yearParam <= 2100
      ? yearParam
      : new Date().getFullYear();

    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59, 999);

    const [dayOffs, events] = await Promise.all([
      DayOff.find({ date: { $gte: start, $lte: end } }).sort({ date: 1 }),
      CalendarEvent.find({
        date: { $lte: end },
        $or: [{ endDate: { $gte: start } }, { endDate: null }, { endDate: { $exists: false } }],
      }).sort({ date: 1 }),
    ]);

    res.json({
      year,
      holidays: RWANDA_HOLIDAYS.filter((h) => h.date.startsWith(`${year}-`)),
      dayOffs,
      events,
    });
  } catch (error) {
    console.error('Get calendar error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const parseEventBody = (body: any) => {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const category = CALENDAR_EVENT_CATEGORIES.includes(body.category) ? body.category : 'EVENT';
  const date = new Date(body.date);
  const endDate = body.endDate ? new Date(body.endDate) : undefined;

  if (!title) return { error: 'Event title is required' };
  if (Number.isNaN(date.getTime())) return { error: 'A valid start date is required' };
  if (endDate && Number.isNaN(endDate.getTime())) return { error: 'A valid end date is required' };
  if (endDate && endDate < date) return { error: 'End date cannot be before the start date' };

  return {
    data: {
      title,
      description: typeof body.description === 'string' ? body.description.trim() : undefined,
      date,
      endDate,
      category,
    },
  };
};

export const createCalendarEvent = async (req: AuthRequest, res: Response) => {
  try {
    const parsed = parseEventBody(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const event = await CalendarEvent.create({ ...parsed.data, createdById: req.user?.id });
    res.status(201).json({ event });
  } catch (error) {
    console.error('Create calendar event error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateCalendarEvent = async (req: AuthRequest, res: Response) => {
  try {
    const parsed = parseEventBody(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const event = await CalendarEvent.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true });
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json({ event });
  } catch (error) {
    console.error('Update calendar event error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteCalendarEvent = async (req: AuthRequest, res: Response) => {
  try {
    const event = await CalendarEvent.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json({ message: 'Event deleted' });
  } catch (error) {
    console.error('Delete calendar event error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
