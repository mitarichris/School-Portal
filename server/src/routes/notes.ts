import { Router } from 'express';
import { getNotes, getNote, createNote, updateNote, deleteNote, getCourseNotes } from '../controllers/noteController';
import { protect, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(protect);
router.get('/', getNotes);
router.get('/course/:courseId', getCourseNotes);
router.get('/:id', getNote);
router.post('/', authorize('TEACHER', 'ADMIN'), upload.single('file'), createNote);
router.put('/:id', authorize('TEACHER', 'ADMIN'), upload.single('file'), updateNote);
router.delete('/:id', authorize('TEACHER', 'ADMIN'), deleteNote);

export default router;
