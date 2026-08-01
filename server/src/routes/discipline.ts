import { Router } from 'express';
import {
  getDisciplineRecords, getDisciplineRecord, createDisciplineRecord,
  updateDisciplineRecord, deleteDisciplineRecord,
} from '../controllers/disciplineController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', getDisciplineRecords);
router.get('/:id', getDisciplineRecord);
router.post('/', authorize('ADMIN', 'TEACHER'), createDisciplineRecord);
router.put('/:id', authorize('ADMIN'), updateDisciplineRecord);
router.delete('/:id', authorize('ADMIN'), deleteDisciplineRecord);

export default router;
