import { Router } from 'express';
import {
  getMyLeaveRequests,
  getLeaveRequests,
  previewLeaveRequest,
  createLeaveRequest,
  reviewLeaveRequest,
  deleteLeaveRequest,
} from '../controllers/leaveRequestController';
import { protect, authorize } from '../middleware/auth';

const STAFF_ROLES = ['DOS', 'DOD', 'BURSAR', 'TEACHER'];

const router = Router();

router.use(protect);
router.get('/my', authorize(...STAFF_ROLES), getMyLeaveRequests);
router.get('/preview', authorize(...STAFF_ROLES), previewLeaveRequest);
router.get('/', authorize('ADMIN'), getLeaveRequests);
router.post('/', authorize(...STAFF_ROLES), createLeaveRequest);
router.put('/:id/status', authorize('ADMIN'), reviewLeaveRequest);
router.delete('/:id', authorize(...STAFF_ROLES), deleteLeaveRequest);

export default router;
