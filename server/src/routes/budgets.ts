import { Router } from 'express';
import {
  getBudgets, createBudget, updateBudget, deleteBudget, getBudgetSummary,
} from '../controllers/budgetController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/summary', authorize('ADMIN', 'BURSAR'), getBudgetSummary);
router.get('/', authorize('ADMIN', 'BURSAR'), getBudgets);
router.post('/', authorize('ADMIN', 'BURSAR'), createBudget);
router.put('/:id', authorize('ADMIN', 'BURSAR'), updateBudget);
router.delete('/:id', authorize('ADMIN', 'BURSAR'), deleteBudget);

export default router;
