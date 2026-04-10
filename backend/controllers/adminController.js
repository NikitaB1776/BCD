/**
 * Admin Controller
 */
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Prediction from '../models/Prediction.js';
import Appointment from '../models/Appointment.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Get all users
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
export const getUsers = asyncHandler(async (req, res) => {
    const {
        page = 1,
        limit = 10,
        role,
        search,
        isActive,
        isApproved
    } = req.query;

    const query = {};

    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (isApproved !== undefined) query.isApproved = isApproved === 'true';
    if (search) {
        query.$or = [
            { name: new RegExp(search, 'i') },
            { email: new RegExp(search, 'i') }
        ];
    }

    const users = await User.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
        success: true,
        count: users.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        users
    });
});

/**
 * @desc    Get user by ID
 * @route   GET /api/admin/users/:id
 * @access  Private (Admin)
 */
export const getUserById = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }

    // Get user's statistics
    let stats = {};
    if (user.role === 'doctor') {
        const predictionCount = await Prediction.countDocuments({ doctorId: user._id });
        const patientCount = await Patient.countDocuments({ doctorId: user._id });

        stats = {
            predictions: predictionCount,
            patients: patientCount
        };
    }

    res.status(200).json({
        success: true,
        user,
        stats
    });
});

/**
 * @desc    Update user (by admin)
 * @route   PUT /api/admin/users/:id
 * @access  Private (Admin)
 */
export const updateUser = asyncHandler(async (req, res) => {
    const { name, role, isActive, specialization, licenseNumber } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }

    // Prevent changing superadmin role (unless you're superadmin)
    if (user.role === 'superadmin' && req.user.role !== 'superadmin') {
        res.status(403);
        throw new Error('Cannot modify superadmin');
    }

    const updateFields = {};
    if (name) updateFields.name = name;
    if (role && req.user.role === 'superadmin') updateFields.role = role;
    if (isActive !== undefined) updateFields.isActive = isActive;
    if (specialization !== undefined) updateFields.specialization = specialization;
    if (licenseNumber !== undefined) updateFields.licenseNumber = licenseNumber;

    const updatedUser = await User.findByIdAndUpdate(
        req.params.id,
        updateFields,
        { new: true, runValidators: true }
    );

    res.status(200).json({
        success: true,
        message: 'User updated successfully',
        user: updatedUser
    });
});

/**
 * @desc    Delete user
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin)
 */
export const deleteUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }

    // Prevent deleting superadmin
    if (user.role === 'superadmin') {
        res.status(403);
        throw new Error('Cannot delete superadmin');
    }

    // Prevent self-deletion
    if (user._id.toString() === req.user._id.toString()) {
        res.status(400);
        throw new Error('Cannot delete your own account');
    }

    // Soft delete
    user.isActive = false;
    await user.save();

    res.status(200).json({
        success: true,
        message: 'User deleted successfully'
    });
});

/**
 * @desc    Create new user (by admin)
 * @route   POST /api/admin/users
 * @access  Private (Admin)
 */
export const createUser = asyncHandler(async (req, res) => {
    const { name, email, password, role = 'patient' } = req.body;

    // Check if user exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
        res.status(400);
        throw new Error('User with this email already exists');
    }

    const user = await User.create({
        name,
        email,
        password,
        role,
        isApproved: true // Admin-created users are auto-approved
    });

    res.status(201).json({
        success: true,
        message: 'User created successfully',
        user
    });
});

/**
 * @desc    Get pending doctor approvals
 * @route   GET /api/admin/doctors/pending
 * @access  Private (Admin)
 */
export const getPendingDoctors = asyncHandler(async (req, res) => {
    const doctors = await User.find({
        role: 'doctor',
        isApproved: false,
        isActive: true
    }).sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: doctors.length,
        doctors
    });
});

/**
 * @desc    Approve doctor registration
 * @route   PUT /api/admin/doctors/:id/approve
 * @access  Private (Admin)
 */
export const approveDoctor = asyncHandler(async (req, res) => {
    const doctor = await User.findById(req.params.id);

    if (!doctor) {
        res.status(404);
        throw new Error('Doctor not found');
    }

    if (doctor.role !== 'doctor') {
        res.status(400);
        throw new Error('User is not a doctor');
    }

    if (doctor.isApproved) {
        res.status(400);
        throw new Error('Doctor is already approved');
    }

    doctor.isApproved = true;
    doctor.approvedBy = req.user._id;
    doctor.approvedAt = new Date();
    await doctor.save();

    res.status(200).json({
        success: true,
        message: 'Doctor approved successfully',
        doctor
    });
});

/**
 * @desc    Reject doctor registration
 * @route   PUT /api/admin/doctors/:id/reject
 * @access  Private (Admin)
 */
export const rejectDoctor = asyncHandler(async (req, res) => {
    const { reason } = req.body;
    const doctor = await User.findById(req.params.id);

    if (!doctor) {
        res.status(404);
        throw new Error('Doctor not found');
    }

    if (doctor.role !== 'doctor') {
        res.status(400);
        throw new Error('User is not a doctor');
    }

    // Deactivate the account
    doctor.isActive = false;
    await doctor.save();

    res.status(200).json({
        success: true,
        message: 'Doctor registration rejected',
        reason
    });
});

/**
 * @desc    Get system analytics
 * @route   GET /api/admin/analytics
 * @access  Private (Admin)
 */
export const getAnalytics = asyncHandler(async (req, res) => {
    // User stats
    const userStats = await User.aggregate([
        {
            $group: {
                _id: '$role',
                count: { $sum: 1 }
            }
        }
    ]);

    // Prediction stats - simplified
    const totalPredictions = await Prediction.countDocuments();

    // Patient stats
    const patientCount = await Patient.countDocuments({ isActive: true });

    // Top doctors by predictions
    const topDoctors = await Prediction.aggregate([
        {
            $group: {
                _id: '$doctorId',
                predictionCount: { $sum: 1 }
            }
        },
        { $sort: { predictionCount: -1 } },
        { $limit: 5 },
        {
            $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'doctor'
            }
        },
        { $unwind: '$doctor' },
        {
            $project: {
                _id: 1,
                predictionCount: 1,
                doctorName: '$doctor.name',
                doctorEmail: '$doctor.email'
            }
        }
    ]);

    res.status(200).json({
        success: true,
        analytics: {
            users: {
                byRole: userStats.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
                total: userStats.reduce((sum, s) => sum + s.count, 0)
            },
            predictions: {
                total: totalPredictions
            },
            patients: patientCount,
            topDoctors
        }
    });
});

/**
 * @desc    Get system health
 * @route   GET /api/admin/health
 * @access  Private (Admin)
 */
export const getSystemHealth = asyncHandler(async (req, res) => {
    // Check AI service
    let aiServiceStatus = 'unknown';
    try {
        const aiResponse = await fetch(`${process.env.AI_SERVICE_URL}/health`);
        if (aiResponse.ok) {
            aiServiceStatus = 'healthy';
        } else {
            aiServiceStatus = 'unhealthy';
        }
    } catch (error) {
        aiServiceStatus = 'unavailable';
    }

    // Check database
    const dbStatus = require('mongoose').connection.readyState === 1 ? 'connected' : 'disconnected';

    res.status(200).json({
        success: true,
        health: {
            api: 'healthy',
            database: dbStatus,
            aiService: aiServiceStatus,
            timestamp: new Date().toISOString()
        }
    });
});

export default {
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    createUser,
    getPendingDoctors,
    approveDoctor,
    rejectDoctor,
    getSystemHealth
};
