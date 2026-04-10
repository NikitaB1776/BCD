/**
 * Report Model - Stores generated medical reports
 */
import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
    reportId: {
        type: String,
        required: true,
        unique: true
    },
    predictionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Prediction',
        required: true
    },
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Report content
    title: {
        type: String,
        required: true,
        default: 'Breast Cancer Detection Report'
    },
    summary: {
        type: String,
        required: true
    },
    findings: {
        aiPrediction: String,
        confidence: Number,
        riskLevel: String,
        imageFinding: String,
        tabularFinding: String
    },
    recommendations: [String],
    additionalNotes: String,
    // PDF storage
    pdfPath: {
        type: String,
        default: null
    },
    pdfGeneratedAt: {
        type: Date,
        default: null
    },
    // Report status
    status: {
        type: String,
        enum: ['draft', 'final', 'signed', 'archived'],
        default: 'draft'
    },
    signedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    signedAt: {
        type: Date,
        default: null
    },
    // Access tracking
    accessLog: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        accessedAt: { type: Date, default: Date.now },
        action: { type: String, enum: ['view', 'download', 'print'] }
    }]
}, {
    timestamps: true
});

// Generate unique report ID before saving
reportSchema.pre('save', async function (next) {
    if (this.isNew) {
        const count = await this.constructor.countDocuments();
        const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        this.reportId = `RPT${date}${String(count + 1).padStart(4, '0')}`;
    }
    next();
});

// Indexes
reportSchema.index({ reportId: 1 });
reportSchema.index({ predictionId: 1 });
reportSchema.index({ patientId: 1 });
reportSchema.index({ doctorId: 1 });
reportSchema.index({ createdAt: -1 });

// Log access
reportSchema.methods.logAccess = function (userId, action) {
    this.accessLog.push({ userId, action, accessedAt: new Date() });
    return this.save();
};

const Report = mongoose.model('Report', reportSchema);

export default Report;
