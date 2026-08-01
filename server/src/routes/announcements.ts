import { Router } from 'express';
import {
  getAnnouncements, getAnnouncement, createAnnouncement,
  updateAnnouncement, deleteAnnouncement,
} from '../controllers/announcementController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', getAnnouncements);
router.get('/:id', getAnnouncement);
router.post('/', authorize('ADMIN', 'TEACHER'), createAnnouncement);
router.put('/:id', authorize('ADMIN', 'TEACHER'), updateAnnouncement);
router.delete('/:id', authorize('ADMIN'), deleteAnnouncement);

export default router;
