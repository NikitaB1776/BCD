/**
 * Patient Controller
 */
import Patient from '../models/Patient.js';
import Prediction from '../models/Prediction.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * @desc    Create new patient
 * @route   POST /api/patients
 * @access  Private (Doctor)
 */
export const createPatient = asyncHandler(async (req, res) => {
    const {
        name,
        age,
        gender,
        phone,
        email,
        address,
        medicalHistory
    } = req.body;

    const patient = await Patient.create({
        name,
        age,
        gender,
        phone,
        email,
        address,
        medicalHistory,
        doctorId: req.user._id,
        createdBy: req.user._id
    });

    res.status(201).json({
        success: true,
        message: 'Patient created successfully',
        patient
    });
});

/**
 * @desc    Get all patients for logged-in doctor
 * @route   GET /api/patients
 * @access  Private (Doctor)
 */
export const getPatients = asyncHandler(async (req, res) => {
    const {
        page = 1,
        limit = 10,
        search,
        gender,
        sortBy = 'createdAt',
        sortOrder = 'desc'
    } = req.query;

    const query = { doctorId: req.user._id, isActive: true };

    // Search by name or patient ID
    if (search) {
        query.$or = [
            { name: new RegExp(search, 'i') },
            { patientId: new RegExp(search, 'i') }
        ];
    }

    if (gender) {
        query.gender = gender;
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const patients = await Patient.find(query)
        .sort(sortOptions)
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Patient.countDocuments(query);

    res.status(200).json({
        success: true,
        count: patients.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        patients
    });
});

/**
 * @desc    Get patient by ID
 * @route   GET /api/patients/:id
 * @access  Private (Doctor)
 */
export const getPatientById = asyncHandler(async (req, res) => {
    const patient = await Patient.findById(req.params.id)
        .populate('doctorId', 'name email');

    if (!patient) {
        res.status(404);
        throw new Error('Patient not found');
    }

    // Check ownership (unless admin)
    if (patient.doctorId._id.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized to view this patient');
    }

    // Get patient's prediction history
    const predictions = await Prediction.find({ patientId: patient._id })
        .sort({ createdAt: -1 })
        .limit(10);

    res.status(200).json({
        success: true,
        patient,
        recentPredictions: predictions
    });
});

/**
 * @desc    Update patient
 * @route   PUT /api/patients/:id
 * @access  Private (Doctor)
 */
export const updatePatient = asyncHandler(async (req, res) => {
    const {
        name,
        age,
        gender,
        phone,
        email,
        address,
        medicalHistory
    } = req.body;

    let patient = await Patient.findById(req.params.id);

    if (!patient) {
        res.status(404);
        throw new Error('Patient not found');
    }

    // Check ownership (unless admin)
    if (patient.doctorId.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized to update this patient');
    }

    const updateFields = {};
    if (name) updateFields.name = name;
    if (age) updateFields.age = age;
    if (gender) updateFields.gender = gender;
    if (phone !== undefined) updateFields.phone = phone;
    if (email !== undefined) updateFields.email = email;
    if (address) updateFields.address = { ...patient.address, ...address };
    if (medicalHistory) updateFields.medicalHistory = { ...patient.medicalHistory, ...medicalHistory };

    patient = await Patient.findByIdAndUpdate(
        req.params.id,
        updateFields,
        { new: true, runValidators: true }
    );

    res.status(200).json({
        success: true,
        message: 'Patient updated successfully',
        patient
    });
});

/**
 * @desc    Delete patient (soft delete)
 * @route   DELETE /api/patients/:id
 * @access  Private (Doctor)
 */
export const deletePatient = asyncHandler(async (req, res) => {
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
        res.status(404);
        throw new Error('Patient not found');
    }

    // Check ownership (unless admin)
    if (patient.doctorId.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized to delete this patient');
    }

    // Soft delete
    patient.isActive = false;
    await patient.save();

    res.status(200).json({
        success: true,
        message: 'Patient deleted successfully'
    });
});

/**
 * @desc    Get patient prediction history
 * @route   GET /api/patients/:id/predictions
 * @access  Private (Doctor)
 */
export const getPatientPredictions = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;

    const patient = await Patient.findById(req.params.id);

    if (!patient) {
        res.status(404);
        throw new Error('Patient not found');
    }

    // Check ownership
    if (patient.doctorId.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized');
    }

    const predictions = await Prediction.find({ patientId: patient._id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Prediction.countDocuments({ patientId: patient._id });

    res.status(200).json({
        success: true,
        count: predictions.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        predictions
    });
});

/**
 * @desc    Search patients
 * @route   GET /api/patients/search
 * @access  Private (Doctor)
 */
export const searchPatients = asyncHandler(async (req, res) => {
    const { q, limit = 10 } = req.query;

    // Build query filter
    const query = {
        doctorId: req.user._id,
        isActive: true
    };

    // If search query provided, add text search conditions
    if (q && q.trim()) {
        query.$or = [
            { name: new RegExp(q.trim(), 'i') },
            { patientId: new RegExp(q.trim(), 'i') },
            { email: new RegExp(q.trim(), 'i') }
        ];
    }

    const patients = await Patient.find(query)
        .select('name patientId age gender')
        .limit(parseInt(limit));

    res.status(200).json({
        success: true,
        patients
    });
});

export default {
    createPatient,
    getPatients,
    getPatientById,
    updatePatient,
    deletePatient,
    getPatientPredictions,
    searchPatients
};
