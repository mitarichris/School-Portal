import { Router } from 'express';
import { getTeachers, getTeacher, createTeacher, updateTeacher, deleteTeacher } from '../controllers/teacherController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS', 'BURSAR'), getTeachers);
router.get('/:id', authorize('ADMIN', 'DOS', 'BURSAR'), getTeacher);
router.post('/', authorize('ADMIN'), createTeacher);
router.put('/:id', authorize('ADMIN'), updateTeacher);
router.delete('/:id', authorize('ADMIN'), deleteTeacher);

export default router;
