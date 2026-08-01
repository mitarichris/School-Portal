import { Router } from 'express';
import { getEnrollments, createEnrollment, deleteEnrollment, getStudentEnrollments } from '../controllers/enrollmentController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN'), getEnrollments);
router.get('/student/:studentId', getStudentEnrollments);
router.post('/', authorize('ADMIN'), createEnrollment);
router.delete('/:id', authorize('ADMIN'), deleteEnrollment);

export default router;
