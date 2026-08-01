import { Router } from 'express';
import { getUsers, getUser, updateUser, deleteUser, getUsersByRole } from '../controllers/userController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN'), getUsers);
router.get('/role/:role', authorize('ADMIN'), getUsersByRole);
router.get('/:id', getUser);
router.put('/:id', updateUser);
router.delete('/:id', authorize('ADMIN'), deleteUser);

export default router;
