/**
 * Prediction Controller - Handles AI predictions
 */
import Prediction from '../models/Prediction.js';
import Patient from '../models/Patient.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import fetch from 'node-fetch';
import FormData from 'form-data';
import PDFDocument from 'pdfkit';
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
        .populate('doctorId', 'name email')
        .populate('createdBy', 'name email role');

    if (!prediction) {
        res.status(404);
        throw new Error('Prediction not found');
    }

    // Check ownership (unless admin)
    const isAdmin = ['admin', 'superadmin'].includes(req.user.role);
    const isDoctorOwner = prediction.doctorId &&
        prediction.doctorId._id.toString() === req.user._id.toString();
    const isPatientOwner = prediction.createdBy &&
        prediction.createdBy._id.toString() === req.user._id.toString();

    if (!isAdmin && !isDoctorOwner && !isPatientOwner) {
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

/**
 * @desc    Download prediction report (PDF)
 * @route   GET /api/predictions/:id/report
 * @access  Private (Patient or Doctor)
 */
export const downloadPredictionReport = asyncHandler(async (req, res) => {
    const prediction = await Prediction.findById(req.params.id)
        .populate('patientId', 'name patientId age gender')
        .populate('doctorId', 'name email specialization licenseNumber');

    if (!prediction) {
        res.status(404);
        throw new Error('Prediction not found');
    }

    const isPatientOwner = prediction.createdBy?.toString() === req.user._id.toString();
    const isDoctorOwner = prediction.doctorId?.toString() === req.user._id.toString();
    const isAdmin = ['admin', 'superadmin'].includes(req.user.role);

    if (!isPatientOwner && !isDoctorOwner && !isAdmin) {
        res.status(403);
        throw new Error('Not authorized to download this report');
    }

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
        'Content-Disposition',
        `attachment; filename=prediction-${prediction.predictionId || prediction._id}.pdf`
    );

    doc.pipe(res);

    const patientInfo = buildPatientInfo(prediction, req.user);
    const doctorInfo = buildDoctorInfo(prediction);

    generatePredictionPDFContent(doc, prediction, patientInfo, doctorInfo);
    doc.end();
});

function buildPatientInfo(prediction, user) {
    if (prediction.patientId) {
        return {
            name: prediction.patientId.name,
            patientId: prediction.patientId.patientId,
            age: prediction.patientId.age,
            gender: prediction.patientId.gender
        };
    }

    return {
        name: user?.name || 'N/A',
        patientId: 'N/A',
        age: 'N/A',
        gender: 'N/A',
        email: user?.email || 'N/A'
    };
}

function buildDoctorInfo(prediction) {
    if (!prediction.doctorId) {
        return null;
    }

    return {
        name: prediction.doctorId.name,
        specialization: prediction.doctorId.specialization,
        licenseNumber: prediction.doctorId.licenseNumber,
        email: prediction.doctorId.email
    };
}

function getRiskLevel(predictionValue) {
    const pred = String(predictionValue || '').toLowerCase();
    if (pred === 'malignant' || pred === 'm') return 'High';
    if (pred === 'benign' || pred === 'b') return 'Low';
    return 'Normal';
}

function generatePredictionPDFContent(doc, prediction, patientInfo, doctorInfo) {
    const confidence = (prediction.confidence * 100).toFixed(1);
    const riskLevel = getRiskLevel(prediction.prediction);
    const summary = buildPredictionSummary(prediction, confidence);
    const recommendations = buildPredictionRecommendations(prediction.prediction);

    doc.fontSize(20).font('Helvetica-Bold').text('BREAST CANCER DETECTION REPORT', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica').text(
        `Report ID: ${prediction.predictionId || prediction._id}`,
        { align: 'center' }
    );
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    doc.strokeColor('#cccccc').lineWidth(1)
        .moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('PATIENT INFORMATION');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Name: ${patientInfo.name}`);
    doc.text(`Patient ID: ${patientInfo.patientId}`);
    doc.text(`Age: ${patientInfo.age} years`);
    doc.text(`Gender: ${patientInfo.gender}`);
    if (patientInfo.email) {
        doc.text(`Email: ${patientInfo.email}`);
    }
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('EXAMINING PHYSICIAN');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    if (doctorInfo) {
        doc.text(`Name: Dr. ${doctorInfo.name}`);
        if (doctorInfo.specialization) doc.text(`Specialization: ${doctorInfo.specialization}`);
        if (doctorInfo.licenseNumber) doc.text(`License: ${doctorInfo.licenseNumber}`);
        if (doctorInfo.email) doc.text(`Email: ${doctorInfo.email}`);
    } else {
        doc.text('Doctor information not available');
    }
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('AI ANALYSIS RESULTS');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');

    const predColor = String(prediction.prediction).toLowerCase() === 'malignant' ? '#dc2626'
        : String(prediction.prediction).toLowerCase() === 'benign' ? '#16a34a' : '#2563eb';

    doc.fillColor(predColor).fontSize(12).font('Helvetica-Bold')
        .text(`Prediction: ${String(prediction.prediction).toUpperCase()}`);
    doc.fillColor('#000000').fontSize(10).font('Helvetica');
    doc.text(`Confidence: ${confidence}%`);
    doc.text(`Risk Level: ${riskLevel}`);
    doc.text(`Method: ${prediction.fusionType?.replace(/_/g, ' ') || 'N/A'}`);
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('SUMMARY');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica').text(summary, { align: 'justify' });
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('RECOMMENDATIONS');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    recommendations.forEach((rec, index) => {
        doc.text(`${index + 1}. ${rec}`);
    });
    doc.moveDown();

    doc.fontSize(9).font('Helvetica').fillColor('#666666')
        .text(
            'DISCLAIMER: This report is generated using AI-assisted analysis and is intended to support, not replace, clinical decision-making.',
            { align: 'center' }
        );
}

function buildPredictionSummary(prediction, confidence) {
    const method = prediction.fusionType?.replace(/_/g, ' ') || 'AI analysis';
    return `This AI-assisted analysis determined a ${prediction.prediction} classification with ${confidence}% confidence. ` +
        `The analysis used ${method}. This report should be reviewed by a qualified medical professional before making clinical decisions.`;
}

function buildPredictionRecommendations(predictionValue) {
    const pred = String(predictionValue || '').toLowerCase();
    if (pred === 'malignant' || pred === 'm') {
        return [
            'Immediate consultation with an oncologist is recommended',
            'Consider additional imaging studies (MRI, CT scan)',
            'Biopsy may be required for definitive diagnosis',
            'Discuss treatment options with the patient',
            'Schedule follow-up appointment within 1 week'
        ];
    }

    if (pred === 'benign' || pred === 'b') {
        return [
            'Continue regular screening schedule',
            'Self-examination education recommended',
            'Schedule follow-up in 6-12 months',
            'Monitor for any changes in symptoms'
        ];
    }

    return [
        'Continue regular screening as per guidelines',
        'Maintain healthy lifestyle',
        'Schedule routine follow-up'
    ];
}

export default {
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
};
