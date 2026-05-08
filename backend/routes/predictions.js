/**
 * Prediction Routes
 */
import express from 'express';
import {
    predictImage,
    predictTabular,
    predictMultimodal,
    getHistory,
    getPredictionById,
    verifyPrediction,
    getStats,
    deletePrediction,
    addNotes,
    downloadPredictionReport
} from '../controllers/predictionController.js';
import { protect } from '../middleware/auth.js';
import { isDoctor, isPatientOrDoctor } from '../middleware/roleCheck.js';
import { uploadImageBuffer, handleUploadError } from '../middleware/upload.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Prediction endpoints (patients and doctors can run predictions)
router.post('/image',
    isPatientOrDoctor,
    uploadImageBuffer.single('image'),
    handleUploadError,
    predictImage
);

router.post('/tabular', isPatientOrDoctor, predictTabular);

router.post('/multimodal',
    isPatientOrDoctor,
    uploadImageBuffer.single('image'),
    handleUploadError,
    predictMultimodal
);

// History (patients see their own, doctors see their patients')
router.get('/history', isPatientOrDoctor, getHistory);

// Stats (doctors only)
router.get('/stats', isDoctor, getStats);

// Prediction report download
router.get('/:id/report', isPatientOrDoctor, downloadPredictionReport);

// Individual prediction
router.get('/:id', isPatientOrDoctor, getPredictionById);

// Doctor-only actions
router.put('/:id/verify', isDoctor, verifyPrediction);
router.put('/:id/notes', isDoctor, addNotes);
router.delete('/:id', deletePrediction);

export default router;
