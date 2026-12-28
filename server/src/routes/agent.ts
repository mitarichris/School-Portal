import { Router } from 'express';
import { chat } from '../controllers/agentController';
import { protect } from '../middleware/auth';

const router = Router();

router.post('/chat', protect, chat);

export default router;
