/**
 * Report Routes
 */
import express from 'express';
import {
    generateReport,
    getReportById,
    downloadPDF,
    getReports,
    updateReport,
    signReport,
    deleteReport
} from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';
import { isDoctor } from '../middleware/roleCheck.js';

const router = express.Router();

// All routes require authentication and doctor role
router.use(protect);
router.use(isDoctor);

// Report routes
router.post('/generate', generateReport);
router.get('/', getReports);
router.get('/:id', getReportById);
router.get('/:id/pdf', downloadPDF);
router.put('/:id', updateReport);
router.post('/:id/sign', signReport);
router.delete('/:id', deleteReport);

export default router;
