import { Router } from 'express';
import { getMarks, getMark, createMark, updateMark, deleteMark, getStudentMarks, getCourseMarks, getMarkSuggestion } from '../controllers/markController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getMarks);
router.get('/student/:studentId', getStudentMarks);
router.get('/course/:courseId', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getCourseMarks);
router.get('/suggest/:studentId/:courseId', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), getMarkSuggestion);
router.get('/:id', getMark);
router.post('/', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), createMark);
router.put('/:id', authorize('ADMIN', 'DOS', 'DOD', 'TEACHER'), updateMark);
router.delete('/:id', authorize('ADMIN', 'DOS', 'DOD'), deleteMark);

export default router;
