import { Router } from 'express';
import { getClasses, getClass, createClass, updateClass, deleteClass } from '../controllers/classController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', getClasses);
router.get('/:id', getClass);
router.post('/', authorize('ADMIN'), createClass);
router.put('/:id', authorize('ADMIN'), updateClass);
router.delete('/:id', authorize('ADMIN'), deleteClass);

export default router;
