import { Router } from 'express';
import {
  getCalendar, createCalendarEvent, updateCalendarEvent, deleteCalendarEvent,
} from '../controllers/calendarController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', getCalendar);
router.post('/events', authorize('ADMIN'), createCalendarEvent);
router.put('/events/:id', authorize('ADMIN'), updateCalendarEvent);
router.delete('/events/:id', authorize('ADMIN'), deleteCalendarEvent);

export default router;
