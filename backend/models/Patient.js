/**
 * Patient Model - Stores patient information
 */
import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
    patientId: {
        type: String,
        unique: true,
        sparse: true,  // Allow null values for unique index
        trim: true
    },
    name: {
        type: String,
        required: [true, 'Patient name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    age: {
        type: Number,
        required: [true, 'Age is required'],
        min: [0, 'Age cannot be negative'],
        max: [150, 'Age cannot exceed 150']
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other'],
        required: [true, 'Gender is required']
    },
    phone: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true
    },
    address: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: { type: String, default: 'India' }
    },
    medicalHistory: {
        familyHistory: {
            type: Boolean,
            default: false // Family history of breast cancer
        },
        previousDiagnosis: {
            type: String,
            default: null
        },
        allergies: [String],
        medications: [String],
        conditions: [String],
        notes: String
    },
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Generate unique patient ID before saving
patientSchema.pre('save', async function (next) {
    try {
        if (this.isNew) {
            // Get current document count to generate unique ID
            const count = await this.constructor.countDocuments();
            this.patientId = `PAT${String(count + 1).padStart(6, '0')}`;
        }
        next();
    } catch (error) {
        next(error);
    }
});

// Indexes for faster queries
patientSchema.index({ patientId: 1 });
patientSchema.index({ doctorId: 1 });
patientSchema.index({ name: 'text' });

// Virtual for full address
patientSchema.virtual('fullAddress').get(function () {
    const addr = this.address;
    if (!addr) return '';
    return [addr.street, addr.city, addr.state, addr.zipCode, addr.country]
        .filter(Boolean)
        .join(', ');
});

// Include virtuals in JSON
patientSchema.set('toJSON', { virtuals: true });
patientSchema.set('toObject', { virtuals: true });

const Patient = mongoose.model('Patient', patientSchema);

export default Patient;
