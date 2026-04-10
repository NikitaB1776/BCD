/**
 * Appointment Model - Patient-Doctor appointment bookings
 */
import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema({
    appointmentId: {
        type: String,
        unique: true,
        sparse: true
    },
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    availabilityId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Availability',
        required: true
    },
    slotId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true // Reference to the specific time slot
    },
    appointmentDate: {
        type: Date,
        required: true
    },
    startTime: {
        type: String, // "HH:MM"
        required: true
    },
    endTime: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no-show'],
        default: 'pending'
    },
    type: {
        type: String,
        enum: ['consultation', 'follow-up', 'report-review'],
        default: 'consultation'
    },
    reason: {
        type: String,
        trim: true,
        maxlength: 500
    },
    // Meeting details (Zoom/Google Meet)
    meetingLink: {
        type: String,
        trim: true,
        default: null
    },
    meetingPassword: {
        type: String,
        trim: true,
        default: null
    },
    // Doctor notes after appointment
    doctorNotes: {
        type: String,
        trim: true,
        maxlength: 2000
    },
    prescription: {
        type: String,
        trim: true
    },
    // Linked prediction (if reviewing a test result)
    predictionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Prediction',
        default: null
    },
    // Cancellation info
    cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    cancelledAt: {
        type: Date,
        default: null
    },
    cancellationReason: {
        type: String,
        trim: true
    },
    // Reminders
    reminderSent: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Generate unique appointment ID before saving
appointmentSchema.pre('save', async function(next) {
    try {
        if (this.isNew) {
            const count = await this.constructor.countDocuments();
            const timestamp = Date.now().toString(36).toUpperCase();
            this.appointmentId = `APT${timestamp}${String(count + 1).padStart(4, '0')}`;
        }
        next();
    } catch (error) {
        next(error);
    }
});

// Indexes
appointmentSchema.index({ patientId: 1, appointmentDate: -1 });
appointmentSchema.index({ doctorId: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ appointmentDate: 1 });

// Virtual for formatted date
appointmentSchema.virtual('formattedDate').get(function() {
    return this.appointmentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
});

// Include virtuals in JSON
appointmentSchema.set('toJSON', { virtuals: true });
appointmentSchema.set('toObject', { virtuals: true });

// Static: Get upcoming appointments for a user
appointmentSchema.statics.getUpcoming = function(userId, role) {
    const query = role === 'doctor' 
        ? { doctorId: userId } 
        : { patientId: userId };
    
    return this.find({
        ...query,
        appointmentDate: { $gte: new Date() },
        status: { $in: ['pending', 'confirmed'] }
    })
    .populate('patientId', 'name email profileImage')
    .populate('doctorId', 'name specialization profileImage')
    .sort({ appointmentDate: 1 });
};

// Static: Get past appointments for a user
appointmentSchema.statics.getPast = function(userId, role) {
    const query = role === 'doctor' 
        ? { doctorId: userId } 
        : { patientId: userId };
    
    return this.find({
        ...query,
        $or: [
            { appointmentDate: { $lt: new Date() } },
            { status: { $in: ['completed', 'cancelled', 'no-show'] } }
        ]
    })
    .populate('patientId', 'name email profileImage')
    .populate('doctorId', 'name specialization profileImage')
    .sort({ appointmentDate: -1 });
};

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;
