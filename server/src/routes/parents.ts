import { Router } from 'express';
import { getParents, getParent, createParent, updateParent, deleteParent } from '../controllers/parentController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN'), getParents);
router.get('/:id', getParent);
router.post('/', authorize('ADMIN'), createParent);
router.put('/:id', authorize('ADMIN'), updateParent);
router.delete('/:id', authorize('ADMIN'), deleteParent);

export default router;
