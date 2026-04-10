/**
 * Authentication Routes
 */
import express from 'express';
import {
    register,
    login,
    logout,
    getMe,
    updateProfile,
    updatePassword,
    refreshToken
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { body } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Validation middleware
const registerValidation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('email')
        .trim()
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role')
        .optional()
        .isIn(['patient', 'doctor']).withMessage('Invalid role'),
    // Doctor-specific fields (optional)
    body('specialization')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Specialization cannot exceed 100 characters'),
    body('licenseNumber')
        .optional()
        .trim(),
    body('bio')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
    body('experience')
        .optional()
        .isInt({ min: 0 }).withMessage('Experience must be a positive number')
];

const loginValidation = [
    body('email')
        .trim()
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .notEmpty().withMessage('Password is required')
];

const passwordValidation = [
    body('currentPassword')
        .notEmpty().withMessage('Current password is required'),
    body('newPassword')
        .isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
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

// Public routes
router.post('/register', registerValidation, validate, register);
router.post('/login', loginValidation, validate, login);

// Protected routes
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, passwordValidation, validate, updatePassword);
router.post('/refresh', protect, refreshToken);

export default router;
