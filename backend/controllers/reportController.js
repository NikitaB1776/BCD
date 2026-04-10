/**
 * Report Controller - Handles PDF report generation
 */
import Report from '../models/Report.js';
import Prediction from '../models/Prediction.js';
import Patient from '../models/Patient.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * @desc    Generate report for a prediction
 * @route   POST /api/reports/generate
 * @access  Private (Doctor)
 */
export const generateReport = asyncHandler(async (req, res) => {
    const {
        predictionId,
        title = 'Breast Cancer Detection Report',
        summary,
        recommendations = [],
        additionalNotes
    } = req.body;

    if (!predictionId) {
        res.status(400);
        throw new Error('Prediction ID is required');
    }

    // Get prediction with patient info
    const prediction = await Prediction.findById(predictionId)
        .populate('patientId', 'name patientId age gender medicalHistory');

    if (!prediction) {
        res.status(404);
        throw new Error('Prediction not found');
    }

    // Check ownership
    if (prediction.doctorId.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized');
    }

    // Generate summary if not provided
    const reportSummary = summary || generateAutoSummary(prediction);

    // Determine risk level
    const riskLevel = prediction.prediction.toLowerCase() === 'malignant' ? 'High' :
                      prediction.prediction.toLowerCase() === 'benign' ? 'Low' : 'Normal';

    // Create report record
    const report = await Report.create({
        predictionId: prediction._id,
        patientId: prediction.patientId?._id,
        doctorId: req.user._id,
        title,
        summary: reportSummary,
        findings: {
            aiPrediction: prediction.prediction,
            confidence: prediction.confidence,
            riskLevel,
            imageFinding: prediction.imageResult ?
                `Image analysis indicates ${prediction.imageResult.prediction} with ${(prediction.imageResult.confidence * 100).toFixed(1)}% confidence` : null,
            tabularFinding: prediction.tabularResult ?
                `Clinical data analysis indicates ${prediction.tabularResult.prediction === 'B' ? 'Benign' : 'Malignant'} with ${(prediction.tabularResult.confidence * 100).toFixed(1)}% confidence` : null
        },
        recommendations: recommendations.length > 0 ? recommendations : generateAutoRecommendations(prediction),
        additionalNotes,
        status: 'draft'
    });

    res.status(201).json({
        success: true,
        message: 'Report created successfully',
        report
    });
});

/**
 * @desc    Get report by ID
 * @route   GET /api/reports/:id
 * @access  Private (Doctor)
 */
export const getReportById = asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id)
        .populate('predictionId')
        .populate('patientId', 'name patientId age gender')
        .populate('doctorId', 'name email specialization');

    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }

    // Check ownership
    if (report.doctorId._id.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized');
    }

    // Log access
    await report.logAccess(req.user._id, 'view');

    res.status(200).json({
        success: true,
        report
    });
});

/**
 * @desc    Generate and download PDF
 * @route   GET /api/reports/:id/pdf
 * @access  Private (Doctor)
 */
export const downloadPDF = asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id)
        .populate('predictionId')
        .populate('patientId')
        .populate('doctorId', 'name email specialization licenseNumber');

    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }

    // Check ownership
    if (report.doctorId._id.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized');
    }

    // Generate PDF
    const doc = new PDFDocument({ margin: 50 });

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report-${report.reportId}.pdf`);

    // Pipe PDF to response
    doc.pipe(res);

    // Add content to PDF
    generatePDFContent(doc, report);

    // Finalize PDF
    doc.end();

    // Log access
    await report.logAccess(req.user._id, 'download');
});

/**
 * @desc    Get all reports for logged-in doctor
 * @route   GET /api/reports
 * @access  Private (Doctor)
 */
export const getReports = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, patientId, status } = req.query;

    const query = { doctorId: req.user._id };
    if (patientId) query.patientId = patientId;
    if (status) query.status = status;

    const reports = await Report.find(query)
        .populate('patientId', 'name patientId')
        .populate('predictionId', 'prediction confidence')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Report.countDocuments(query);

    res.status(200).json({
        success: true,
        count: reports.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        reports
    });
});

/**
 * @desc    Update report
 * @route   PUT /api/reports/:id
 * @access  Private (Doctor)
 */
export const updateReport = asyncHandler(async (req, res) => {
    const { title, summary, recommendations, additionalNotes, status } = req.body;

    const report = await Report.findById(req.params.id);

    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }

    // Check ownership
    if (report.doctorId.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized');
    }

    // Cannot update signed reports
    if (report.status === 'signed') {
        res.status(400);
        throw new Error('Cannot modify a signed report');
    }

    if (title) report.title = title;
    if (summary) report.summary = summary;
    if (recommendations) report.recommendations = recommendations;
    if (additionalNotes !== undefined) report.additionalNotes = additionalNotes;
    if (status) report.status = status;

    await report.save();

    res.status(200).json({
        success: true,
        message: 'Report updated successfully',
        report
    });
});

/**
 * @desc    Sign report (finalize)
 * @route   POST /api/reports/:id/sign
 * @access  Private (Doctor)
 */
export const signReport = asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id);

    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }

    // Check ownership
    if (report.doctorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Only the creating doctor can sign the report');
    }

    report.status = 'signed';
    report.signedBy = req.user._id;
    report.signedAt = new Date();

    await report.save();

    res.status(200).json({
        success: true,
        message: 'Report signed successfully',
        report
    });
});

/**
 * @desc    Delete report
 * @route   DELETE /api/reports/:id
 * @access  Private (Doctor)
 */
export const deleteReport = asyncHandler(async (req, res) => {
    const report = await Report.findById(req.params.id);

    if (!report) {
        res.status(404);
        throw new Error('Report not found');
    }

    // Check ownership
    if (report.doctorId.toString() !== req.user._id.toString() &&
        !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(403);
        throw new Error('Not authorized');
    }

    // Cannot delete signed reports (unless admin)
    if (report.status === 'signed' && !['admin', 'superadmin'].includes(req.user.role)) {
        res.status(400);
        throw new Error('Cannot delete a signed report');
    }

    await report.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Report deleted successfully'
    });
});

// Helper: Generate auto summary
function generateAutoSummary(prediction) {
    const result = prediction.prediction;
    const confidence = (prediction.confidence * 100).toFixed(1);

    return `This AI-assisted analysis examined the provided data and determined a ${result} classification with ${confidence}% confidence. ` +
           `The analysis was performed using ${prediction.fusionType.replace('_', ' ')} methodology. ` +
           `This report should be reviewed by a qualified medical professional before making clinical decisions.`;
}

// Helper: Generate auto recommendations
function generateAutoRecommendations(prediction) {
    const result = prediction.prediction.toLowerCase();

    if (result === 'malignant' || result === 'm') {
        return [
            'Immediate consultation with an oncologist is recommended',
            'Consider additional imaging studies (MRI, CT scan)',
            'Biopsy may be required for definitive diagnosis',
            'Discuss treatment options with the patient',
            'Schedule follow-up appointment within 1 week'
        ];
    } else if (result === 'benign' || result === 'b') {
        return [
            'Continue regular screening schedule',
            'Self-examination education recommended',
            'Schedule follow-up in 6-12 months',
            'Monitor for any changes in symptoms'
        ];
    } else {
        return [
            'Continue regular screening as per guidelines',
            'Maintain healthy lifestyle',
            'Schedule routine follow-up'
        ];
    }
}

// Helper: Generate PDF content
function generatePDFContent(doc, report) {
    const patient = report.patientId;
    const doctor = report.doctorId;
    const prediction = report.predictionId;

    // Header
    doc.fontSize(20).font('Helvetica-Bold').text('BREAST CANCER DETECTION REPORT', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica').text(`Report ID: ${report.reportId}`, { align: 'center' });
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    // Divider
    doc.strokeColor('#cccccc').lineWidth(1)
       .moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    // Patient Information
    doc.fontSize(14).font('Helvetica-Bold').text('PATIENT INFORMATION');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    if (patient) {
        doc.text(`Name: ${patient.name}`);
        doc.text(`Patient ID: ${patient.patientId}`);
        doc.text(`Age: ${patient.age} years`);
        doc.text(`Gender: ${patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}`);
    } else {
        doc.text('Patient information not available');
    }
    doc.moveDown();

    // Doctor Information
    doc.fontSize(14).font('Helvetica-Bold').text('EXAMINING PHYSICIAN');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Name: Dr. ${doctor.name}`);
    if (doctor.specialization) doc.text(`Specialization: ${doctor.specialization}`);
    if (doctor.licenseNumber) doc.text(`License: ${doctor.licenseNumber}`);
    doc.moveDown();

    // AI Analysis Results
    doc.fontSize(14).font('Helvetica-Bold').text('AI ANALYSIS RESULTS');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');

    // Highlight prediction
    const predColor = report.findings.aiPrediction.toLowerCase() === 'malignant' ? '#dc2626' :
                      report.findings.aiPrediction.toLowerCase() === 'benign' ? '#16a34a' : '#2563eb';

    doc.fillColor(predColor).fontSize(12).font('Helvetica-Bold')
       .text(`Prediction: ${report.findings.aiPrediction.toUpperCase()}`);
    doc.fillColor('#000000').fontSize(10).font('Helvetica');
    doc.text(`Confidence: ${(report.findings.confidence * 100).toFixed(1)}%`);
    doc.text(`Risk Level: ${report.findings.riskLevel}`);

    if (report.findings.imageFinding) {
        doc.moveDown(0.5);
        doc.text(`Image Analysis: ${report.findings.imageFinding}`);
    }
    if (report.findings.tabularFinding) {
        doc.text(`Clinical Data Analysis: ${report.findings.tabularFinding}`);
    }
    doc.moveDown();

    // Summary
    doc.fontSize(14).font('Helvetica-Bold').text('SUMMARY');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica').text(report.summary, { align: 'justify' });
    doc.moveDown();

    // Recommendations
    doc.fontSize(14).font('Helvetica-Bold').text('RECOMMENDATIONS');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    report.recommendations.forEach((rec, index) => {
        doc.text(`${index + 1}. ${rec}`);
    });
    doc.moveDown();

    // Additional Notes
    if (report.additionalNotes) {
        doc.fontSize(14).font('Helvetica-Bold').text('ADDITIONAL NOTES');
        doc.moveDown(0.5);
        doc.fontSize(10).font('Helvetica').text(report.additionalNotes, { align: 'justify' });
        doc.moveDown();
    }

    // Footer
    doc.moveDown(2);
    doc.strokeColor('#cccccc').lineWidth(1)
       .moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    doc.fontSize(8).font('Helvetica-Oblique').fillColor('#666666')
       .text('DISCLAIMER: This report is generated using AI-assisted analysis and is intended to support, not replace, ', { align: 'center' })
       .text('clinical decision-making. All findings should be verified by qualified medical professionals.', { align: 'center' });

    if (report.status === 'signed') {
        doc.moveDown();
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#000000')
           .text(`Digitally signed by Dr. ${doctor.name}`, { align: 'right' });
        doc.fontSize(8).font('Helvetica')
           .text(`Signed on: ${new Date(report.signedAt).toLocaleString()}`, { align: 'right' });
    }
}

export default {
    generateReport,
    getReportById,
    downloadPDF,
    getReports,
    updateReport,
    signReport,
    deleteReport
};
