/**
 * Appointment Routes
 */
import express from 'express';
import {
    bookAppointment,
    getMyAppointments,
    getDoctorAppointments,
    getPendingAppointments,
    getAppointmentById,
    updateAppointment,
    cancelAppointment,
    completeAppointment,
    getAllAppointments,
    getAppointmentStats
} from '../controllers/appointmentController.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Role check middleware
const requirePatient = asyncHandler(async (req, res, next) => {
    if (req.user.role !== 'patient') {
        res.status(403);
        throw new Error('Access denied. Patients only.');
    }
    next();
});

const requireDoctor = asyncHandler(async (req, res, next) => {
    if (req.user.role !== 'doctor') {
        res.status(403);
        throw new Error('Access denied. Doctors only.');
    }
    next();
});

const requireAdmin = asyncHandler(async (req, res, next) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Access denied. Admins only.');
    }
    next();
});

const requireDoctorOrAdmin = asyncHandler(async (req, res, next) => {
    if (!['doctor', 'admin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Access denied.');
    }
    next();
});

// Patient routes
router.post('/', protect, requirePatient, bookAppointment);
router.get('/my', protect, requirePatient, getMyAppointments);

// Doctor routes
router.get('/doctor', protect, requireDoctor, getDoctorAppointments);
router.get('/pending', protect, requireDoctor, getPendingAppointments);
router.put('/:id', protect, requireDoctor, updateAppointment);
router.put('/:id/complete', protect, requireDoctor, completeAppointment);

// Shared routes (patient or doctor)
router.get('/:id', protect, getAppointmentById);
router.put('/:id/cancel', protect, cancelAppointment);

// Admin routes
router.get('/all', protect, requireAdmin, getAllAppointments);

// Stats (doctor or admin)
router.get('/stats', protect, requireDoctorOrAdmin, getAppointmentStats);

export default router;
