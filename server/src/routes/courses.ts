import { Router } from 'express';
import { getCourses, getCourse, getCourseRoster, createCourse, updateCourse, deleteCourse, getTeacherCourses } from '../controllers/courseController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', getCourses);
router.get('/teacher/:teacherId', getTeacherCourses);
router.get('/:id/students', getCourseRoster);
router.get('/:id', getCourse);
router.post('/', authorize('ADMIN', 'TEACHER'), createCourse);
router.put('/:id', authorize('ADMIN', 'TEACHER'), updateCourse);
router.delete('/:id', authorize('ADMIN', 'TEACHER'), deleteCourse);

export default router;
