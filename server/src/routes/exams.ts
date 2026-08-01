import { Router } from 'express';
import { getExams, getExam, createExam, updateExam, deleteExam } from '../controllers/examController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', getExams);
router.get('/:id', getExam);
router.post('/', authorize('TEACHER', 'ADMIN'), createExam);
router.put('/:id', authorize('TEACHER', 'ADMIN'), updateExam);
router.delete('/:id', authorize('TEACHER', 'ADMIN'), deleteExam);

export default router;
