/**
 * Availability Controller - Doctor schedule management
 */
import Availability from '../models/Availability.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import mongoose from 'mongoose';

/**
 * @desc    Get doctor's own availability
 * @route   GET /api/availability/me
 * @access  Private (Doctor)
 */
export const getMyAvailability = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const query = { doctorId: req.user._id, isActive: true };

    if (startDate || endDate) {
        query.date = {};
        if (startDate) query.date.$gte = new Date(startDate);
        if (endDate) query.date.$lte = new Date(endDate);
    }

    const availability = await Availability.find(query).sort({ date: 1 });

    res.status(200).json({
        success: true,
        count: availability.length,
        availability
    });
});

/**
 * @desc    Get availability for a specific doctor (for patients)
 * @route   GET /api/availability/doctor/:doctorId
 * @access  Private (Patient)
 */
export const getDoctorAvailability = asyncHandler(async (req, res) => {
    const { doctorId } = req.params;
    const { startDate, endDate } = req.query;

    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
        res.status(400);
        throw new Error('Invalid doctor ID');
    }

    // Verify doctor exists and is approved
    const doctor = await User.findOne({ 
        _id: doctorId, 
        role: 'doctor', 
        isApproved: true, 
        isActive: true 
    });

    if (!doctor) {
        res.status(404);
        throw new Error('Doctor not found');
    }

    // Get future availability only
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const query = {
        doctorId,
        isActive: true,
        date: { $gte: now }
    };

    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);

    const availability = await Availability.find(query)
        .select('-__v')
        .sort({ date: 1 });

    res.status(200).json({
        success: true,
        doctor: {
            _id: doctor._id,
            name: doctor.name,
            specialization: doctor.specialization,
            bio: doctor.bio,
            consultationFee: doctor.consultationFee
        },
        availability
    });
});

/**
 * @desc    Get all available doctors
 * @route   GET /api/availability/doctors
 * @access  Private (Patient)
 */
export const getAvailableDoctors = asyncHandler(async (req, res) => {
    const { date, specialization, page = 1, limit = 10 } = req.query;

    // Get approved doctors
    const doctorQuery = { 
        role: 'doctor', 
        isApproved: true, 
        isActive: true 
    };

    if (specialization) {
        doctorQuery.specialization = new RegExp(specialization, 'i');
    }

    const doctors = await User.find(doctorQuery)
        .select('name email specialization bio experience consultationFee profileImage')
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await User.countDocuments(doctorQuery);

    // If date is specified, get availability for that date
    let doctorsWithAvailability = doctors;
    if (date) {
        const targetDate = new Date(date);
        targetDate.setHours(0, 0, 0, 0);
        const nextDay = new Date(targetDate);
        nextDay.setDate(nextDay.getDate() + 1);

        const availabilityList = await Availability.find({
            doctorId: { $in: doctors.map(d => d._id) },
            date: { $gte: targetDate, $lt: nextDay },
            isActive: true,
            'slots.isBooked': false
        });

        const availabilityMap = {};
        availabilityList.forEach(av => {
            availabilityMap[av.doctorId.toString()] = av;
        });

        doctorsWithAvailability = doctors.map(doc => ({
            ...doc.toJSON(),
            hasAvailability: !!availabilityMap[doc._id.toString()],
            availableSlots: availabilityMap[doc._id.toString()]?.slots.filter(s => !s.isBooked).length || 0
        }));
    }

    res.status(200).json({
        success: true,
        count: doctors.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        doctors: doctorsWithAvailability
    });
});

/**
 * @desc    Add availability slot
 * @route   POST /api/availability
 * @access  Private (Doctor)
 */
export const addAvailability = asyncHandler(async (req, res) => {
    const { date, slots, isRecurring = false, notes } = req.body;

    if (!date || !slots || !Array.isArray(slots) || slots.length === 0) {
        res.status(400);
        throw new Error('Please provide date and time slots');
    }

    // Validate slots format
    for (const slot of slots) {
        if (!slot.startTime || !slot.endTime) {
            res.status(400);
            throw new Error('Each slot must have startTime and endTime');
        }
    }

    const availabilityDate = new Date(date);
    const dayOfWeek = availabilityDate.getDay();

    // Check if availability already exists for this date
    const existing = await Availability.findOne({
        doctorId: req.user._id,
        date: {
            $gte: new Date(availabilityDate.setHours(0, 0, 0, 0)),
            $lt: new Date(availabilityDate.setHours(23, 59, 59, 999))
        }
    });

    if (existing) {
        res.status(400);
        throw new Error('Availability already exists for this date. Please update instead.');
    }

    const availability = await Availability.create({
        doctorId: req.user._id,
        date: new Date(date),
        dayOfWeek,
        slots: slots.map(slot => ({
            startTime: slot.startTime,
            endTime: slot.endTime,
            isBooked: false
        })),
        isRecurring,
        notes
    });

    res.status(201).json({
        success: true,
        message: 'Availability added successfully',
        availability
    });
});

/**
 * @desc    Update availability
 * @route   PUT /api/availability/:id
 * @access  Private (Doctor)
 */
export const updateAvailability = asyncHandler(async (req, res) => {
    const { slots, isActive, notes } = req.body;

    const availability = await Availability.findById(req.params.id);

    if (!availability) {
        res.status(404);
        throw new Error('Availability not found');
    }

    // Check ownership
    if (availability.doctorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this availability');
    }

    // Update fields
    if (slots) {
        // Preserve booking status for existing slots
        const existingSlotMap = {};
        availability.slots.forEach(s => {
            existingSlotMap[`${s.startTime}-${s.endTime}`] = s;
        });

        availability.slots = slots.map(slot => {
            const key = `${slot.startTime}-${slot.endTime}`;
            const existing = existingSlotMap[key];
            return {
                startTime: slot.startTime,
                endTime: slot.endTime,
                isBooked: existing?.isBooked || false,
                bookedBy: existing?.bookedBy || null
            };
        });
    }

    if (isActive !== undefined) availability.isActive = isActive;
    if (notes !== undefined) availability.notes = notes;

    await availability.save();

    res.status(200).json({
        success: true,
        message: 'Availability updated successfully',
        availability
    });
});

/**
 * @desc    Delete availability
 * @route   DELETE /api/availability/:id
 * @access  Private (Doctor)
 */
export const deleteAvailability = asyncHandler(async (req, res) => {
    const availability = await Availability.findById(req.params.id);

    if (!availability) {
        res.status(404);
        throw new Error('Availability not found');
    }

    // Check ownership
    if (availability.doctorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this availability');
    }

    // Check if any slots are booked
    const hasBookings = availability.slots.some(slot => slot.isBooked);
    if (hasBookings) {
        res.status(400);
        throw new Error('Cannot delete availability with existing bookings. Please cancel appointments first.');
    }

    await availability.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Availability deleted successfully'
    });
});

/**
 * @desc    Generate recurring availability
 * @route   POST /api/availability/recurring
 * @access  Private (Doctor)
 */
export const generateRecurring = asyncHandler(async (req, res) => {
    const { weeklySchedule, startDate, endDate } = req.body;

    if (!weeklySchedule || !startDate || !endDate) {
        res.status(400);
        throw new Error('Please provide weekly schedule, start date, and end date');
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const created = [];

    // Generate availability for each day in range
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = d.getDay();
        const daySchedule = weeklySchedule[dayOfWeek];

        if (daySchedule && daySchedule.slots && daySchedule.slots.length > 0) {
            // Check if availability already exists
            const existing = await Availability.findOne({
                doctorId: req.user._id,
                date: {
                    $gte: new Date(new Date(d).setHours(0, 0, 0, 0)),
                    $lt: new Date(new Date(d).setHours(23, 59, 59, 999))
                }
            });

            if (!existing) {
                const availability = await Availability.create({
                    doctorId: req.user._id,
                    date: new Date(d),
                    dayOfWeek,
                    slots: daySchedule.slots.map(slot => ({
                        startTime: slot.startTime,
                        endTime: slot.endTime,
                        isBooked: false
                    })),
                    isRecurring: true
                });
                created.push(availability);
            }
        }
    }

    res.status(201).json({
        success: true,
        message: `Created ${created.length} availability entries`,
        count: created.length
    });
});

export default {
    getMyAvailability,
    getDoctorAvailability,
    getAvailableDoctors,
    addAvailability,
    updateAvailability,
    deleteAvailability,
    generateRecurring
};
