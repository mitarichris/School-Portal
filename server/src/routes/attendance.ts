import { Router } from 'express';
import {
  getAttendanceRecords, markAttendance, updateAttendance, deleteAttendance,
  getStudentAttendance, markBulkAttendance,
} from '../controllers/attendanceController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'TEACHER'), getAttendanceRecords);
router.get('/student/:studentId', getStudentAttendance);
router.post('/', authorize('TEACHER', 'ADMIN'), markAttendance);
router.post('/bulk', authorize('TEACHER', 'ADMIN'), markBulkAttendance);
router.put('/:id', authorize('TEACHER', 'ADMIN'), updateAttendance);
router.delete('/:id', authorize('ADMIN', 'TEACHER'), deleteAttendance);

export default router;
