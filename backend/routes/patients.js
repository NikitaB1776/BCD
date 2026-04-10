/**
 * Patient Routes
 */
import express from 'express';
import {
    createPatient,
    getPatients,
    getPatientById,
    updatePatient,
    deletePatient,
    getPatientPredictions,
    searchPatients
} from '../controllers/patientController.js';
import { protect } from '../middleware/auth.js';
import { isDoctor } from '../middleware/roleCheck.js';
import { body } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// All routes require authentication and doctor role
router.use(protect);
router.use(isDoctor);

// Validation middleware
const createValidation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Patient name is required')
        .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('age')
        .isInt({ min: 0, max: 150 }).withMessage('Age must be between 0 and 150'),
    body('gender')
        .isIn(['male', 'female', 'other']).withMessage('Invalid gender')
];

// Validation error handler
const validate = asyncHandler(async (req, res, next) => {
    const { validationResult } = await import('express-validator');
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        res.status(400);
        throw new Error(errors.array().map(e => e.msg).join(', '));
    }

    next();
});

// Routes
router.get('/search', searchPatients);
router.get('/', getPatients);
router.post('/', createValidation, validate, createPatient);
router.get('/:id', getPatientById);
router.put('/:id', updatePatient);
router.delete('/:id', deletePatient);
router.get('/:id/predictions', getPatientPredictions);

export default router;
