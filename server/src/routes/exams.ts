import { Router } from 'express';
import {
  getExams, getExam, getCourseExams, createExam, updateExam, deleteExam,
  getExamSubmissions, getExamStudents, submitExam, gradeExamSubmission,
} from '../controllers/examController';
import { protect, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(protect);
router.get('/', getExams);
router.get('/course/:courseId', getCourseExams);
router.get('/:id/students', authorize('TEACHER', 'ADMIN'), getExamStudents);
router.get('/:id/submissions', getExamSubmissions);
router.get('/:id', getExam);
router.post('/', authorize('TEACHER', 'ADMIN'), upload.single('file'), createExam);
router.put('/:id', authorize('TEACHER', 'ADMIN'), upload.single('file'), updateExam);
router.delete('/:id', authorize('TEACHER', 'ADMIN'), deleteExam);
router.post('/:examId/submit', authorize('STUDENT'), upload.single('file'), submitExam);
router.put('/submission/:id/grade', authorize('TEACHER', 'ADMIN'), gradeExamSubmission);

export default router;
