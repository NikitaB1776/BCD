/**
 * Availability Model - Doctor's available time slots
 */
import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema({
    startTime: {
        type: String, // Format: "HH:MM" (24-hour)
        required: true
    },
    endTime: {
        type: String,
        required: true
    },
    isBooked: {
        type: Boolean,
        default: false
    },
    bookedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    }
}, { _id: true });

const availabilitySchema = new mongoose.Schema({
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    dayOfWeek: {
        type: Number, // 0 = Sunday, 1 = Monday, etc.
        required: true,
        min: 0,
        max: 6
    },
    slots: [timeSlotSchema],
    isRecurring: {
        type: Boolean,
        default: false // If true, this is a weekly template
    },
    isActive: {
        type: Boolean,
        default: true
    },
    notes: {
        type: String,
        trim: true,
        maxlength: 200
    }
}, {
    timestamps: true
});

// Indexes for efficient querying
availabilitySchema.index({ doctorId: 1, date: 1 });
availabilitySchema.index({ date: 1, isActive: 1 });
availabilitySchema.index({ doctorId: 1, dayOfWeek: 1, isRecurring: 1 });

// Virtual to get available slots count
availabilitySchema.virtual('availableSlots').get(function() {
    return this.slots.filter(slot => !slot.isBooked).length;
});

// Include virtuals in JSON
availabilitySchema.set('toJSON', { virtuals: true });
availabilitySchema.set('toObject', { virtuals: true });

// Static method to get doctor's availability for a date range
availabilitySchema.statics.getAvailabilityForDoctor = function(doctorId, startDate, endDate) {
    return this.find({
        doctorId,
        date: { $gte: startDate, $lte: endDate },
        isActive: true
    }).sort({ date: 1 });
};

// Static method to find available doctors on a date
availabilitySchema.statics.findAvailableDoctors = function(date) {
    return this.find({
        date: {
            $gte: new Date(date.setHours(0, 0, 0, 0)),
            $lt: new Date(date.setHours(23, 59, 59, 999))
        },
        isActive: true,
        'slots.isBooked': false
    }).populate('doctorId', 'name specialization profileImage');
};

const Availability = mongoose.model('Availability', availabilitySchema);

export default Availability;
