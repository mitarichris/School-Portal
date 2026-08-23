import { Router } from 'express';
import { getStudents, getStudent, createStudent, updateStudent, deleteStudent, getStudentResults, getStudentsResults } from '../controllers/studentController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER', 'BURSAR'), getStudents);
router.get('/results', authorize('ADMIN', 'DOS', 'DOD'), getStudentsResults);
router.get('/:id/results', getStudentResults);
router.get('/:id', getStudent);
router.post('/', authorize('ADMIN'), createStudent);
router.put('/:id', authorize('ADMIN', 'DOS'), updateStudent);
router.delete('/:id', authorize('ADMIN'), deleteStudent);

export default router;
