import { Router } from 'express';
import { create, list, remove, update } from '../controllers/resourceController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { createResourceSchema, updateResourceSchema } from '../validators/resourceValidators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

// Every resource route requires a logged-in user and is scoped to that user.
router.use(authMiddleware);

router
  .route('/')
  .get(asyncHandler(list))
  .post(validate(createResourceSchema), asyncHandler(create));

router
  .route('/:id')
  .patch(validate(updateResourceSchema), asyncHandler(update))
  .delete(asyncHandler(remove));

export default router;
