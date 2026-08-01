import { Router } from 'express';
import { getSubjects, getSubject, createSubject, updateSubject, deleteSubject } from '../controllers/subjectController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', getSubjects);
router.get('/:id', getSubject);
router.post('/', authorize('ADMIN'), createSubject);
router.put('/:id', authorize('ADMIN'), updateSubject);
router.delete('/:id', authorize('ADMIN'), deleteSubject);

export default router;
