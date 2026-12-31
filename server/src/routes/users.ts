import { Router } from 'express';
import { getUsers, getUser, createUser, updateUser, deleteUser, getUsersByRole, getStaffUsers, updateStaffSalary, getSchoolContacts } from '../controllers/userController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN'), getUsers);
router.post('/', authorize('ADMIN'), createUser);
router.get('/role/:role', authorize('ADMIN'), getUsersByRole);
router.get('/staff', authorize('ADMIN', 'BURSAR'), getStaffUsers);
router.put('/staff/:id/salary', authorize('ADMIN', 'BURSAR'), updateStaffSalary);
router.get('/school-contacts', getSchoolContacts);
router.get('/:id', getUser);
router.put('/:id', authorize('ADMIN'), updateUser);
router.delete('/:id', authorize('ADMIN'), deleteUser);

export default router;
