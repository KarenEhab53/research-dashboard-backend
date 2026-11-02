import { Router } from 'express';
import { protect, requirePasswordChanged, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loadSection } from '../utils/records.js';
import {
  createRecord,
  deleteRecord,
  getRecord,
  getSummary,
  listRecords,
  updateRecord,
} from '../controllers/records.controller.js';
import { listQuerySchema, recordBodySchema, summaryQuerySchema } from '../validators/record.schemas.js';

const router = Router();

router.use(protect, requirePasswordChanged, restrictTo('researcher'));

// must be declared before "/:section"
router.get('/summary', validate(summaryQuerySchema, 'query'), getSummary);

router.get('/:section', loadSection, validate(listQuerySchema, 'query'), listRecords);
router.post('/:section', loadSection, validate(recordBodySchema), createRecord);
router.get('/:section/:id', loadSection, getRecord);
router.put('/:section/:id', loadSection, validate(recordBodySchema), updateRecord);
router.delete('/:section/:id', loadSection, deleteRecord);

export default router;
