import { Router } from 'express';
import {
  calendar,
  create,
  exportCsv,
  getOne,
  importCsv,
  list,
  remove,
  update,
} from '../controllers/applicationController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  applicationQuerySchema,
  createApplicationSchema,
  importCsvSchema,
  updateApplicationSchema,
} from '../validators/applicationValidators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

// Every application route requires a logged-in user.
router.use(authMiddleware);

// Static paths must be registered before "/:id".
router.get('/export', asyncHandler(exportCsv));
router.post('/import', validate(importCsvSchema), asyncHandler(importCsv));

router
  .route('/')
  .get(validate(applicationQuerySchema, 'query'), asyncHandler(list))
  .post(validate(createApplicationSchema), asyncHandler(create));

router.get('/:id/calendar', asyncHandler(calendar));

router
  .route('/:id')
  .get(asyncHandler(getOne))
  .patch(validate(updateApplicationSchema), asyncHandler(update))
  .delete(asyncHandler(remove));

export default router;
