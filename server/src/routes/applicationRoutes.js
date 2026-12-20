import { Router } from 'express';
import { create, getOne, list, remove, update } from '../controllers/applicationController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  applicationQuerySchema,
  createApplicationSchema,
  updateApplicationSchema,
} from '../validators/applicationValidators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

// Every application route requires a logged-in user.
router.use(authMiddleware);

router
  .route('/')
  .get(validate(applicationQuerySchema, 'query'), asyncHandler(list))
  .post(validate(createApplicationSchema), asyncHandler(create));

router
  .route('/:id')
  .get(asyncHandler(getOne))
  .patch(validate(updateApplicationSchema), asyncHandler(update))
  .delete(asyncHandler(remove));

export default router;
