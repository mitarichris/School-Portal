import { Router } from 'express';
import {
  getTransactions, createTransaction, updateTransaction, deleteTransaction, getTransactionSummary,
} from '../controllers/transactionController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/summary', authorize('ADMIN', 'BURSAR'), getTransactionSummary);
router.get('/', authorize('ADMIN', 'BURSAR'), getTransactions);
router.post('/', authorize('ADMIN', 'BURSAR'), createTransaction);
router.put('/:id', authorize('ADMIN', 'BURSAR'), updateTransaction);
router.delete('/:id', authorize('ADMIN', 'BURSAR'), deleteTransaction);

export default router;
