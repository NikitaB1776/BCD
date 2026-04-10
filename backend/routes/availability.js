/**
 * Availability Routes
 */
import express from 'express';
import {
    getMyAvailability,
    getDoctorAvailability,
    getAvailableDoctors,
    addAvailability,
    updateAvailability,
    deleteAvailability,
    generateRecurring
} from '../controllers/availabilityController.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Role check middleware
const requireDoctor = asyncHandler(async (req, res, next) => {
    if (req.user.role !== 'doctor') {
        res.status(403);
        throw new Error('Access denied. Doctors only.');
    }
    next();
});

const requirePatient = asyncHandler(async (req, res, next) => {
    if (req.user.role !== 'patient') {
        res.status(403);
        throw new Error('Access denied. Patients only.');
    }
    next();
});

const requirePatientOrDoctor = asyncHandler(async (req, res, next) => {
    if (!['patient', 'doctor', 'admin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Access denied.');
    }
    next();
});

// Doctor routes
router.get('/me', protect, requireDoctor, getMyAvailability);
router.post('/', protect, requireDoctor, addAvailability);
router.post('/recurring', protect, requireDoctor, generateRecurring);
router.put('/:id', protect, requireDoctor, updateAvailability);
router.delete('/:id', protect, requireDoctor, deleteAvailability);

// Patient routes (viewing doctors)
router.get('/doctors', protect, requirePatientOrDoctor, getAvailableDoctors);
router.get('/doctor/:doctorId', protect, requirePatientOrDoctor, getDoctorAvailability);

export default router;
