import { Router } from 'express';
import {
  getTeacherAttendance,
  getExpectedTeachers,
  getMyTeacherAttendance,
  getMyTeacherTimesheet,
  getTeacherTimesheet,
  markMyAttendance,
} from '../controllers/teacherAttendanceController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS'), getTeacherAttendance);
router.get('/expected', authorize('ADMIN', 'DOS'), getExpectedTeachers);
router.get('/my', authorize('TEACHER'), getMyTeacherAttendance);
router.get('/my/timesheet', authorize('TEACHER'), getMyTeacherTimesheet);
router.get('/timesheet', authorize('ADMIN', 'DOS'), getTeacherTimesheet);
router.post('/self', authorize('TEACHER'), markMyAttendance);

export default router;
