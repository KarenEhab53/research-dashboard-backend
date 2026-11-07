import { Router } from 'express';
import { protect, requirePasswordChanged, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loadSection } from '../utils/records.js';
import { createDepartment, departmentsWithStats, updateDepartment } from '../controllers/departments.controller.js';
import { createDepartmentSchema, updateDepartmentSchema } from '../validators/department.schemas.js';
import { exportSection, getOverview, listSectionByUser } from '../controllers/admin.controller.js';
import {
  createResearcher,
  getResearcher,
  listResearchers,
  resetResearcherPassword,
  setResearcherStatus,
  updateResearcher,
} from '../controllers/researchers.controller.js';
import { adminSectionQuerySchema, overviewQuerySchema } from '../validators/record.schemas.js';
import {
  createResearcherSchema,
  researchersQuerySchema,
  statusSchema,
  updateResearcherSchema,
} from '../validators/researcher.schemas.js';

const router = Router();

router.use(protect, requirePasswordChanged, restrictTo('admin'));

router.get('/overview', validate(overviewQuerySchema, 'query'), getOverview);

// departments management
router.get('/departments', departmentsWithStats);
router.post('/departments', validate(createDepartmentSchema), createDepartment);
router.put('/departments/:id', validate(updateDepartmentSchema), updateDepartment);

// researchers management
router.get('/researchers', validate(researchersQuerySchema, 'query'), listResearchers);
router.post('/researchers', validate(createResearcherSchema), createResearcher);
router.get('/researchers/:id', getResearcher);
router.put('/researchers/:id', validate(updateResearcherSchema), updateResearcher);
router.patch('/researchers/:id/status', validate(statusSchema), setResearcherStatus);
router.post('/researchers/:id/reset-password', resetResearcherPassword);

// per-section view + export
router.get('/sections/:section', loadSection, validate(adminSectionQuerySchema, 'query'), listSectionByUser);
router.get('/sections/:section/export', loadSection, validate(adminSectionQuerySchema, 'query'), exportSection);

export default router;
