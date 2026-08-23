import { Router } from 'express';
import {
  getAttendanceRecords, getCourseAttendance, markAttendance, updateAttendance, deleteAttendance,
  getStudentAttendance, markBulkAttendance,
  createDayOff, getCourseDayOffs, getAllDayOffs, deleteDayOff,
} from '../controllers/attendanceController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getAttendanceRecords);
router.get('/student/:studentId', getStudentAttendance);
router.get('/course/:courseId', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getCourseAttendance);
router.get('/dayoff', getAllDayOffs);
router.get('/dayoff/course/:courseId', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getCourseDayOffs);
router.post('/dayoff', authorize('ADMIN', 'DOS'), createDayOff);
router.delete('/dayoff/:id', authorize('ADMIN', 'DOS'), deleteDayOff);
router.post('/', authorize('TEACHER', 'ADMIN', 'DOD'), markAttendance);
router.post('/bulk', authorize('TEACHER', 'ADMIN', 'DOD'), markBulkAttendance);
router.put('/:id', authorize('TEACHER', 'ADMIN', 'DOD'), updateAttendance);
router.delete('/:id', authorize('ADMIN', 'DOD', 'TEACHER'), deleteAttendance);

export default router;
