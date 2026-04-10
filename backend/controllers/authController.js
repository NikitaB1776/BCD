/**
 * Authentication Controller
 */
import User from '../models/User.js';
import { sendTokenResponse } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Register new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
    const { name, email, password, role = 'patient', specialization, licenseNumber, bio, experience } = req.body;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
        res.status(400);
        throw new Error('User with this email already exists');
    }

    // Only allow patient/doctor registration publicly
    const allowedRoles = ['patient', 'doctor'];
    const userRole = allowedRoles.includes(role) ? role : 'patient';

    // Prepare user data
    const userData = {
        name,
        email,
        password,
        role: userRole,
        isApproved: userRole === 'patient' // Patients auto-approved, doctors need approval
    };

    // Add doctor-specific fields
    if (userRole === 'doctor') {
        if (specialization) userData.specialization = specialization;
        if (licenseNumber) userData.licenseNumber = licenseNumber;
        if (bio) userData.bio = bio;
        if (experience) userData.experience = experience;
    }

    // Create user
    const user = await User.create(userData);

    // Different response based on role
    if (userRole === 'doctor') {
        res.status(201).json({
            success: true,
            message: 'Registration successful. Your account is pending admin approval.',
            user: user.toJSON(),
            pendingApproval: true
        });
    } else {
        sendTokenResponse(user, 201, res, 'Registration successful');
    }
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
        res.status(400);
        throw new Error('Please provide email and password');
    }

    // Get user with password
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
        res.status(401);
        throw new Error('Invalid credentials');
    }

    // Check if account is active
    if (!user.isActive) {
        res.status(401);
        throw new Error('Your account has been deactivated. Please contact support.');
    }

    // Check if doctor is approved
    if (user.role === 'doctor' && !user.isApproved) {
        res.status(401);
        throw new Error('Your doctor account is pending approval. Please wait for admin approval.');
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
        res.status(401);
        throw new Error('Invalid credentials');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    sendTokenResponse(user, 200, res, 'Login successful');
});

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = asyncHandler(async (req, res) => {
    // Clear cookie
    res.cookie('token', 'none', {
        expires: new Date(Date.now() + 10 * 1000), // 10 seconds
        httpOnly: true
    });

    res.status(200).json({
        success: true,
        message: 'Logged out successfully'
    });
});

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    res.status(200).json({
        success: true,
        user
    });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = asyncHandler(async (req, res) => {
    const { name, specialization, licenseNumber, bio, experience, consultationFee } = req.body;

    const updateFields = {};
    if (name) updateFields.name = name;
    
    // Doctor-specific fields
    if (req.user.role === 'doctor') {
        if (specialization !== undefined) updateFields.specialization = specialization;
        if (licenseNumber !== undefined) updateFields.licenseNumber = licenseNumber;
        if (bio !== undefined) updateFields.bio = bio;
        if (experience !== undefined) updateFields.experience = experience;
        if (consultationFee !== undefined) updateFields.consultationFee = consultationFee;
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        updateFields,
        { new: true, runValidators: true }
    );

    res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user
    });
});

/**
 * @desc    Update password
 * @route   PUT /api/auth/password
 * @access  Private
 */
export const updatePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        res.status(400);
        throw new Error('Please provide current and new password');
    }

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
        res.status(401);
        throw new Error('Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    await user.save();

    sendTokenResponse(user, 200, res, 'Password updated successfully');
});

/**
 * @desc    Refresh token
 * @route   POST /api/auth/refresh
 * @access  Private
 */
export const refreshToken = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user || !user.isActive) {
        res.status(401);
        throw new Error('Unable to refresh token');
    }

    sendTokenResponse(user, 200, res, 'Token refreshed');
});

export default {
    register,
    login,
    logout,
    getMe,
    updateProfile,
    updatePassword,
    refreshToken
};
