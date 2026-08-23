import { Router } from 'express';
import {
  getStaffAttendance,
  getExpectedStaff,
  getMyStaffAttendance,
  markStaffAttendance,
  deleteStaffAttendance,
} from '../controllers/staffAttendanceController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS'), getStaffAttendance);
router.get('/expected', authorize('ADMIN', 'DOS'), getExpectedStaff);
router.get('/my', authorize('DOS', 'DOD', 'BURSAR'), getMyStaffAttendance);
router.post('/self', authorize('DOS', 'DOD', 'BURSAR'), markStaffAttendance);
router.delete('/:id', authorize('ADMIN'), deleteStaffAttendance);

export default router;
