import { Router } from 'express';
import {
  getTeacherAttendance,
  getExpectedTeachers,
  getMyTeacherAttendance,
  markMyAttendance,
} from '../controllers/teacherAttendanceController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS'), getTeacherAttendance);
router.get('/expected', authorize('ADMIN', 'DOS'), getExpectedTeachers);
router.get('/my', authorize('TEACHER'), getMyTeacherAttendance);
router.post('/self', authorize('TEACHER'), markMyAttendance);

export default router;
