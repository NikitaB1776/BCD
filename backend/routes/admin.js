/**
 * Admin Routes
 */
import express from 'express';
import {
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    createUser,
    getPendingDoctors,
    approveDoctor,
    rejectDoctor,
    getSystemHealth
} from '../controllers/adminController.js';
import { protect } from '../middleware/auth.js';
import { isAdmin } from '../middleware/roleCheck.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(isAdmin);

// User management
router.get('/users', getUsers);
router.post('/users', createUser);
router.get('/users/:id', getUserById);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Doctor approval
router.get('/doctors/pending', getPendingDoctors);
router.put('/doctors/:id/approve', approveDoctor);
router.put('/doctors/:id/reject', rejectDoctor);

// Analytics & Health
router.get('/health', getSystemHealth);

export default router;
