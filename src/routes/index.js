import { Router } from 'express';
import { protect, requirePasswordChanged } from '../middleware/auth.js';
import { sectionsMeta } from '../config/sections.js';
import { listDepartments } from '../controllers/departments.controller.js';
import authRoutes from './auth.routes.js';
import recordsRoutes from './records.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));

router.use('/auth', authRoutes);

// Form definitions (fields, labels, dropdown options) so the frontend can build forms/tables dynamically.
router.get('/sections', protect, requirePasswordChanged, (_req, res) => res.json({ success: true, data: sectionsMeta() }));

// Departments for dropdowns (researcher form, admin filters).
router.get('/departments', protect, requirePasswordChanged, listDepartments);

router.use('/records', recordsRoutes);
router.use('/admin', adminRoutes);

export default router;
