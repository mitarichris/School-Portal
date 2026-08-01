import { Router } from 'express';
import { getSuggestions, createSuggestion, updateSuggestionStatus, deleteSuggestion } from '../controllers/suggestionController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect);
router.get('/', authorize('ADMIN'), getSuggestions);
router.post('/', authorize('PARENT'), createSuggestion);
router.put('/:id/status', authorize('ADMIN'), updateSuggestionStatus);
router.delete('/:id', authorize('ADMIN'), deleteSuggestion);

export default router;
