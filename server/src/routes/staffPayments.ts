import { Router } from 'express';
import {
  getStaffPayments, createStaffPayment, updateStaffPayment, deleteStaffPayment, getPaymentSummary,
} from '../controllers/staffPaymentController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/summary', authorize('ADMIN', 'BURSAR'), getPaymentSummary);
router.get('/', authorize('ADMIN', 'BURSAR'), getStaffPayments);
router.post('/', authorize('ADMIN', 'BURSAR'), createStaffPayment);
router.put('/:id', authorize('ADMIN', 'BURSAR'), updateStaffPayment);
router.delete('/:id', authorize('ADMIN', 'BURSAR'), deleteStaffPayment);

export default router;
