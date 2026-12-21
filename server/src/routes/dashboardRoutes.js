import { Router } from 'express';
import { followUpCount, summary } from '../controllers/dashboardController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/summary', authMiddleware, asyncHandler(summary));
router.get('/follow-up-count', authMiddleware, asyncHandler(followUpCount));

export default router;
