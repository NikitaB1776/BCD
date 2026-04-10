/**
 * Prediction Model - Stores AI prediction results
 */
import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema({
    predictionId: {
        type: String,
        unique: true,
        sparse: true // Allow null initially, generated in pre-save hook
    },
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: false // Allow predictions without patient association
    },
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false // Now optional - patients can self-test
    },
    // Who created this prediction (patient or doctor)
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Input data
    imagePath: {
        type: String,
        default: null // Path to uploaded ultrasound image
    },
    imageOriginalName: {
        type: String,
        default: null
    },
    tabularData: {
        type: Object, // Clinical measurements
        default: null
    },
    // Prediction results
    prediction: {
        type: String,
        enum: ['benign', 'malignant', 'normal', 'Benign', 'Malignant', 'Normal'],
        required: true
    },
    confidence: {
        type: Number,
        required: true,
        min: 0,
        max: 1
    },
    // Individual model results
    imageResult: {
        prediction: String,
        confidence: Number,
        classProbabilities: Object
    },
    tabularResult: {
        prediction: String,
        confidence: Number,
        classProbabilities: Object,
        modelUsed: String
    },
    // Fusion method used
    fusionType: {
        type: String,
        enum: ['image_only', 'tabular_only', 'late_fusion', 'ensemble', 'both'],
        default: 'late_fusion'
    },
    // Explainability
    gradcamPath: {
        type: String,
        default: null // Path to Grad-CAM visualization
    },
    gradcamBase64: {
        type: String,
        default: null // Base64 encoded Grad-CAM image
    },
    featureImportance: {
        type: Object,
        default: null
    },
    explanation: {
        type: Object,
        default: null
    },
    // Doctor's assessment
    doctorVerification: {
        verified: { type: Boolean, default: false },
        verifiedAt: Date,
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        doctorDiagnosis: String,
        notes: String,
        agreement: {
            type: String,
            enum: ['agree', 'disagree', 'partial', null],
            default: null
        }
    },
    // Doctor notes (separate from verification)
    doctorNotes: {
        type: String,
        default: null
    },
    notesAddedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    notesAddedAt: {
        type: Date
    },
    // Status
    status: {
        type: String,
        enum: ['pending', 'completed', 'reviewed', 'archived'],
        default: 'completed'
    }
}, {
    timestamps: true
});

// Generate unique prediction ID before saving
predictionSchema.pre('save', async function (next) {
    try {
        if (this.isNew) {
            const count = await this.constructor.countDocuments();
            const timestamp = Date.now().toString(36).toUpperCase();
            this.predictionId = `PRED${timestamp}${String(count + 1).padStart(4, '0')}`;
        }
        next();
    } catch (error) {
        next(error);
    }
});

// Indexes
predictionSchema.index({ patientId: 1 });
predictionSchema.index({ doctorId: 1 });
predictionSchema.index({ prediction: 1 });
predictionSchema.index({ createdAt: -1 });

// Virtual for risk level
predictionSchema.virtual('riskLevel').get(function () {
    const pred = this.prediction.toLowerCase();
    if (pred === 'malignant') return 'high';
    if (pred === 'benign') return 'low';
    return 'normal';
});

// Include virtuals in JSON
predictionSchema.set('toJSON', { virtuals: true });
predictionSchema.set('toObject', { virtuals: true });

const Prediction = mongoose.model('Prediction', predictionSchema);

export default Prediction;
