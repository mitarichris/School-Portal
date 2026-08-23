import { Router } from 'express';
import {
  getAssignments, getAssignment, getAssignmentSubmissions, getAssignmentStudents, createAssignment, updateAssignment, deleteAssignment,
  getCourseAssignments, submitAssignment, gradeSubmission,
} from '../controllers/assignmentController';
import { protect, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(protect);
router.get('/', getAssignments);
router.get('/course/:courseId', getCourseAssignments);
router.get('/:id/students', authorize('TEACHER', 'ADMIN'), getAssignmentStudents);
router.get('/:id/submissions', getAssignmentSubmissions);
router.get('/:id', getAssignment);
router.post('/', authorize('TEACHER', 'ADMIN'), upload.single('file'), createAssignment);
router.put('/:id', authorize('TEACHER', 'ADMIN'), upload.single('file'), updateAssignment);
router.delete('/:id', authorize('TEACHER', 'ADMIN'), deleteAssignment);
router.post('/:assignmentId/submit', authorize('STUDENT'), upload.single('file'), submitAssignment);
router.put('/submission/:id/grade', authorize('TEACHER', 'ADMIN'), gradeSubmission);

export default router;
