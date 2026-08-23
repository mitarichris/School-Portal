import { Router } from 'express';
import {
  getTimetables,
  getMyTimetable,
  getTeacherTimetable,
  getStudentTimetable,
  createTimetableEntry,
  updateTimetableEntry,
  deleteTimetableEntry,
} from '../controllers/timetableController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS', 'TEACHER'), getTimetables);
router.get('/me', authorize('TEACHER'), getMyTimetable);
router.get('/student/me', authorize('STUDENT'), getStudentTimetable);
router.get('/teacher/:teacherId', authorize('ADMIN', 'DOS'), getTeacherTimetable);
router.post('/', authorize('DOS'), createTimetableEntry);
router.put('/:id', authorize('DOS'), updateTimetableEntry);
router.delete('/:id', authorize('DOS'), deleteTimetableEntry);

export default router;
