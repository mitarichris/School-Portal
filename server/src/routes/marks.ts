import { Router } from 'express';
import { getMarks, getMark, createMark, updateMark, deleteMark, getStudentMarks } from '../controllers/markController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'TEACHER'), getMarks);
router.get('/student/:studentId', getStudentMarks);
router.get('/:id', getMark);
router.post('/', authorize('TEACHER', 'ADMIN'), createMark);
router.put('/:id', authorize('TEACHER', 'ADMIN'), updateMark);
router.delete('/:id', authorize('ADMIN'), deleteMark);

export default router;
