import { Router } from 'express';
import {
  getDisciplineRecords, getDisciplineRecord, getStudentDiscipline,
  createDisciplineRecord, updateDisciplineRecord, deleteDisciplineRecord,
} from '../controllers/disciplineController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getDisciplineRecords);
router.get('/student/:studentId', getStudentDiscipline);
router.get('/:id', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getDisciplineRecord);
router.post('/', authorize('ADMIN', 'DOD'), createDisciplineRecord);
router.put('/:id', authorize('ADMIN', 'DOD'), updateDisciplineRecord);
router.delete('/:id', authorize('ADMIN', 'DOD'), deleteDisciplineRecord);

export default router;
