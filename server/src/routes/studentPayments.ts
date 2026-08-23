import { Router } from 'express';
import {
  getStudentPayments, createStudentPayment, updateStudentPayment, deleteStudentPayment, getStudentPaymentSummary,
} from '../controllers/studentPaymentController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/summary', authorize('ADMIN', 'BURSAR'), getStudentPaymentSummary);
router.get('/', authorize('ADMIN', 'BURSAR'), getStudentPayments);
router.post('/', authorize('ADMIN', 'BURSAR'), createStudentPayment);
router.put('/:id', authorize('ADMIN', 'BURSAR'), updateStudentPayment);
router.delete('/:id', authorize('ADMIN', 'BURSAR'), deleteStudentPayment);

export default router;
