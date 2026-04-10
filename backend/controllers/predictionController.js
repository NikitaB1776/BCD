/**
 * Prediction Controller - Handles AI predictions
 */
import Prediction from '../models/Prediction.js';
import Patient from '../models/Patient.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import fetch from 'node-fetch';
import FormData from 'form-data';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/**
 * @desc    Make image-only prediction
 * @route   POST /api/predictions/image
 * @access  Private (Patient or Doctor)
 */
export const predictImage = asyncHandler(async (req, res) => {
    if (!req.file) {
        res.status(400);
        throw new Error('Please upload an image file');
    }

    const { patientId, includeGradcam = 'true' } = req.body;

    // Validate patient exists if provided (only doctors can associate with patients)
    let patient = null;
    if (patientId && req.user.role === 'doctor') {
        patient = await Patient.findById(patientId);
        if (!patient) {
            res.status(404);
            throw new Error('Patient not found');
        }
    }

    // Send image to AI service
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
        filename: req.file.originalname,
        contentType: req.file.mimetype
    });
    formData.append('include_gradcam', includeGradcam);

    const aiResponse = await fetch(`${AI_SERVICE_URL}/predict/image`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders()
    });

    if (!aiResponse.ok) {
        const errorData = await aiResponse.json().catch(() => ({}));
        res.status(aiResponse.status);
        throw new Error(errorData.detail || 'AI service error');
    }

    const result = await aiResponse.json();

    // Save image to disk
    const imageName = `ultrasound-${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(req.file.originalname)}`;
    const imagePath = path.join(__dirname, '..', 'uploads', 'images', imageName);
    fs.writeFileSync(imagePath, req.file.buffer);

    // Create prediction record
    const prediction = await Prediction.create({
        patientId: patient?._id,
        doctorId: req.user.role === 'doctor' ? req.user._id : null,
        createdBy: req.user._id,
        imagePath: `/uploads/images/${imageName}`,
        imageOriginalName: req.file.originalname,
        prediction: result.prediction,
        confidence: result.confidence,
        imageResult: {
            prediction: result.prediction,
            confidence: result.confidence,
            classProbabilities: result.class_probabilities
        },
        fusionType: 'image_only',
        gradcamBase64: result.gradcam?.visualization || null,
        explanation: result.gradcam?.explanation ? { image: result.gradcam.explanation } : null
    });

    res.status(201).json({
        success: true,
        prediction: prediction.toJSON(),
        aiResult: result
    });
});

/**
 * @desc    Make tabular-only prediction
 * @route   POST /api/predictions/tabular
 * @access  Private (Patient or Doctor)
 */
export const predictTabular = asyncHandler(async (req, res) => {
    const { patientId, data, modelType = 'ensemble', includeExplanation = true } = req.body;

    if (!data) {
        res.status(400);
        throw new Error('Please provide tabular data');
    }

    // Validate patient exists if provided (only doctors can associate)
    let patient = null;
    if (patientId && req.user.role === 'doctor') {
        patient = await Patient.findById(patientId);
        if (!patient) {
            res.status(404);
            throw new Error('Patient not found');
        }
    }

    // Send to AI service
    const aiResponse = await fetch(
        `${AI_SERVICE_URL}/predict/tabular?model_type=${modelType}&include_explanation=${includeExplanation}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }
    );

    if (!aiResponse.ok) {
        const errorData = await aiResponse.json().catch(() => ({}));
        res.status(aiResponse.status);
        throw new Error(errorData.detail || 'AI service error');
    }

    const result = await aiResponse.json();

    // Create prediction record
    const prediction = await Prediction.create({
        patientId: patient?._id,
        doctorId: req.user.role === 'doctor' ? req.user._id : null,
        createdBy: req.user._id,
        tabularData: data,
        prediction: result.prediction,
        confidence: result.confidence,
        tabularResult: {
            prediction: result.prediction_code,
            confidence: result.confidence,
            classProbabilities: result.class_probabilities,
            modelUsed: result.model_used
        },
        fusionType: 'tabular_only',
        featureImportance: result.explanation?.feature_importance || null,
        explanation: result.explanation ? { tabular: result.explanation } : null
    });

    res.status(201).json({
        success: true,
        prediction: prediction.toJSON(),
        aiResult: result
    });
});

/**
 * @desc    Make multimodal prediction (image + tabular)
 * @route   POST /api/predictions/multimodal
 * @access  Private (Patient or Doctor)
 */
export const predictMultimodal = asyncHandler(async (req, res) => {
    const { patientId, tabularData, fusionType = 'late', includeExplanation = true } = req.body;

    // Parse tabular data if it's a string
    let parsedTabularData = tabularData;
    if (typeof tabularData === 'string') {
        try {
            parsedTabularData = JSON.parse(tabularData);
        } catch (e) {
            res.status(400);
            throw new Error('Invalid tabular data format');
        }
    }

    // Validate patient exists if provided (only doctors can associate)
    let patient = null;
    if (patientId && req.user.role === 'doctor') {
        patient = await Patient.findById(patientId);
        if (!patient) {
            res.status(404);
            throw new Error('Patient not found');
        }
    }

    // Prepare form data for AI service
    const formData = new FormData();

    if (req.file) {
        formData.append('file', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype
        });
    }

    if (parsedTabularData) {
        formData.append('tabular_data', JSON.stringify(parsedTabularData));
    }

    formData.append('fusion_type', fusionType);
    formData.append('include_explanation', String(includeExplanation));

    // Call AI service
    const aiResponse = await fetch(`${AI_SERVICE_URL}/predict`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders()
    });

    if (!aiResponse.ok) {
        const errorData = await aiResponse.json().catch(() => ({}));
        res.status(aiResponse.status);
        throw new Error(errorData.detail || 'AI service error');
    }

    const result = await aiResponse.json();

    // Save image if provided
    let imagePath = null;
    if (req.file) {
        const imageName = `ultrasound-${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(req.file.originalname)}`;
        imagePath = `/uploads/images/${imageName}`;
        fs.writeFileSync(
            path.join(__dirname, '..', 'uploads', 'images', imageName),
            req.file.buffer
        );
    }

    // Create prediction record
    const prediction = await Prediction.create({
        patientId: patient?._id,
        doctorId: req.user.role === 'doctor' ? req.user._id : null,
        createdBy: req.user._id,
        imagePath,
        imageOriginalName: req.file?.originalname || null,
        tabularData: parsedTabularData || null,
        prediction: result.final_prediction || result.prediction,
        confidence: result.final_confidence || result.confidence,
        imageResult: result.image_result || null,
        tabularResult: result.tabular_result || null,
        fusionType: result.fusion_type || fusionType,
        gradcamBase64: result.explanations?.image?.gradcam || null,
        featureImportance: result.explanations?.tabular?.feature_importance || null,
        explanation: result.explanations || null
    });

    res.status(201).json({
        success: true,
        prediction: prediction.toJSON(),
        aiResult: result
    });
});

/**
 * @desc    Get prediction history
 * @route   GET /api/predictions/history
 * @access  Private (Patient or Doctor)
 */
export const getHistory = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, patientId, prediction: predFilter, startDate, endDate } = req.query;

    // Different query based on role
    let query = {};
    if (req.user.role === 'doctor') {
        query.doctorId = req.user._id;
        if (patientId) query.patientId = patientId;
    } else if (req.user.role === 'patient') {
        query.createdBy = req.user._id;
    } else if (req.user.role === 'admin') {
        // Admin can see all, optionally filter
        if (patientId) query.patientId = patientId;
    }

    if (predFilter) query.prediction = new RegExp(predFilter, 'i');
    if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const predictions = await Prediction.find(query)
        .populate('patientId', 'name patientId age gender')
        .populate('doctorId', 'name specialization')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Prediction.countDocuments(query);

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
 * @desc    Get prediction by ID
 * @route   GET /api/predictions/:id
 * @access  Private (Doctor)
 */
export const getPredictionById = asyncHandler(async (req, res) => {
    const prediction = await Prediction.findById(req.params.id)
        .populate('patientId', 'name patientId age gender medicalHistory')
        .populate('doctorId', 'name email');

    if (!prediction) {
        res.status(404);
        throw new Error('Prediction not found');
    }

    // Check ownership (unless admin)
    if (prediction.doctorId._id.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized to view this prediction');
    }

    res.status(200).json({
        success: true,
        prediction
    });
});

/**
 * @desc    Add doctor verification to prediction
 * @route   PUT /api/predictions/:id/verify
 * @access  Private (Doctor)
 */
export const verifyPrediction = asyncHandler(async (req, res) => {
    const { doctorDiagnosis, notes, agreement } = req.body;

    const prediction = await Prediction.findById(req.params.id);

    if (!prediction) {
        res.status(404);
        throw new Error('Prediction not found');
    }

    prediction.doctorVerification = {
        verified: true,
        verifiedAt: new Date(),
        verifiedBy: req.user._id,
        doctorDiagnosis,
        notes,
        agreement
    };
    prediction.status = 'reviewed';

    await prediction.save();

    res.status(200).json({
        success: true,
        message: 'Prediction verified',
        prediction
    });
});

/**
 * @desc    Get prediction statistics
 * @route   GET /api/predictions/stats
 * @access  Private (Doctor)
 */
export const getStats = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const matchQuery = { doctorId: req.user._id };

    if (startDate || endDate) {
        matchQuery.createdAt = {};
        if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
        if (endDate) matchQuery.createdAt.$lte = new Date(endDate);
    }

    const stats = await Prediction.aggregate([
        { $match: matchQuery },
        {
            $group: {
                _id: null,
                total: { $sum: 1 },
                avgConfidence: { $avg: '$confidence' },
                benign: {
                    $sum: { $cond: [{ $in: ['$prediction', ['benign', 'Benign', 'B']] }, 1, 0] }
                },
                malignant: {
                    $sum: { $cond: [{ $in: ['$prediction', ['malignant', 'Malignant', 'M']] }, 1, 0] }
                },
                normal: {
                    $sum: { $cond: [{ $in: ['$prediction', ['normal', 'Normal']] }, 1, 0] }
                },
                verified: {
                    $sum: { $cond: ['$doctorVerification.verified', 1, 0] }
                }
            }
        }
    ]);

    // Recent predictions by day
    const dailyStats = await Prediction.aggregate([
        { $match: matchQuery },
        {
            $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: -1 } },
        { $limit: 30 }
    ]);

    res.status(200).json({
        success: true,
        stats: stats[0] || {
            total: 0,
            avgConfidence: 0,
            benign: 0,
            malignant: 0,
            normal: 0,
            verified: 0
        },
        dailyStats
    });
});

/**
 * @desc    Delete prediction
 * @route   DELETE /api/predictions/:id
 * @access  Private (Doctor/Admin)
 */
export const deletePrediction = asyncHandler(async (req, res) => {
    const prediction = await Prediction.findById(req.params.id);

    if (!prediction) {
        res.status(404);
        throw new Error('Prediction not found');
    }

    // Check ownership (unless admin)
    if (prediction.doctorId?.toString() !== req.user._id.toString() &&
        !['admin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized to delete this prediction');
    }

    // Delete associated image file
    if (prediction.imagePath) {
        const fullPath = path.join(__dirname, '..', prediction.imagePath);
        if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
        }
    }

    await prediction.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Prediction deleted'
    });
});

/**
 * @desc    Add doctor notes to prediction
 * @route   PUT /api/predictions/:id/notes
 * @access  Private (Doctor)
 */
export const addNotes = asyncHandler(async (req, res) => {
    const { notes } = req.body;

    const prediction = await Prediction.findById(req.params.id);

    if (!prediction) {
        res.status(404);
        throw new Error('Prediction not found');
    }

    // Only doctors can add notes
    if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Only doctors can add notes');
    }

    prediction.doctorNotes = notes;
    prediction.notesAddedBy = req.user._id;
    prediction.notesAddedAt = new Date();

    await prediction.save();

    res.status(200).json({
        success: true,
        message: 'Notes added successfully',
        prediction
    });
});

export default {
    predictImage,
    predictTabular,
    predictMultimodal,
    getHistory,
    getPredictionById,
    verifyPrediction,
    getStats,
    deletePrediction,
    addNotes
};
