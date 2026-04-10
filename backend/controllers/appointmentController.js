/**
 * Appointment Controller - Booking management
 */
import Appointment from '../models/Appointment.js';
import Availability from '../models/Availability.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const buildStatusFilter = (status) => {
    if (!status) return undefined;
    if (Array.isArray(status)) {
        return status.length > 1 ? { $in: status } : status[0];
    }

    const parsed = String(status)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    if (parsed.length === 0) return undefined;
    if (parsed.length === 1) return parsed[0];
    return { $in: parsed };
};

/**
 * @desc    Book an appointment
 * @route   POST /api/appointments
 * @access  Private (Patient)
 */
export const bookAppointment = asyncHandler(async (req, res) => {
    const { doctorId, availabilityId, slotId, reason, type = 'consultation', predictionId } = req.body;

    if (!doctorId || !availabilityId || !slotId) {
        res.status(400);
        throw new Error('Please provide doctorId, availabilityId, and slotId');
    }

    // Verify doctor exists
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

    // Get availability and verify slot
    const availability = await Availability.findById(availabilityId);
    if (!availability) {
        res.status(404);
        throw new Error('Availability not found');
    }

    if (availability.doctorId.toString() !== doctorId) {
        res.status(400);
        throw new Error('Invalid availability for this doctor');
    }

    // Find the specific slot
    const slot = availability.slots.id(slotId);
    if (!slot) {
        res.status(404);
        throw new Error('Time slot not found');
    }

    if (slot.isBooked) {
        res.status(400);
        throw new Error('This time slot is already booked');
    }

    // Create appointment
    const appointment = await Appointment.create({
        patientId: req.user._id,
        doctorId,
        availabilityId,
        slotId,
        appointmentDate: availability.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        type,
        reason,
        predictionId: predictionId || null,
        status: 'pending'
    });

    // Mark slot as booked
    slot.isBooked = true;
    slot.bookedBy = req.user._id;
    await availability.save();

    // Populate response
    await appointment.populate([
        { path: 'doctorId', select: 'name email specialization' },
        { path: 'patientId', select: 'name email' }
    ]);

    res.status(201).json({
        success: true,
        message: 'Appointment booked successfully',
        appointment
    });
});

/**
 * @desc    Get patient's appointments
 * @route   GET /api/appointments/my
 * @access  Private (Patient)
 */
export const getMyAppointments = asyncHandler(async (req, res) => {
    const { status, upcoming, page = 1, limit = 10 } = req.query;

    const query = { patientId: req.user._id };

    const statusFilter = buildStatusFilter(status);
    if (statusFilter) query.status = statusFilter;
    if (upcoming === 'true') {
        query.appointmentDate = { $gte: new Date() };
        query.status = { $in: ['pending', 'confirmed'] };
    }

    const appointments = await Appointment.find(query)
        .populate('doctorId', 'name email specialization profileImage')
        .populate('predictionId', 'predictionId prediction confidence')
        .sort({ appointmentDate: upcoming === 'true' ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Appointment.countDocuments(query);

    res.status(200).json({
        success: true,
        count: appointments.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        appointments
    });
});

/**
 * @desc    Get doctor's appointments
 * @route   GET /api/appointments/doctor
 * @access  Private (Doctor)
 */
export const getDoctorAppointments = asyncHandler(async (req, res) => {
    const { status, date, page = 1, limit = 10 } = req.query;

    const query = { doctorId: req.user._id };

    const statusFilter = buildStatusFilter(status);
    if (statusFilter) query.status = statusFilter;
    if (date) {
        const targetDate = new Date(date);
        targetDate.setHours(0, 0, 0, 0);
        const nextDay = new Date(targetDate);
        nextDay.setDate(nextDay.getDate() + 1);
        query.appointmentDate = { $gte: targetDate, $lt: nextDay };
    }

    const appointments = await Appointment.find(query)
        .populate('patientId', 'name email profileImage')
        .populate('predictionId', 'predictionId prediction confidence imagePath')
        .sort({ appointmentDate: 1, startTime: 1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Appointment.countDocuments(query);

    res.status(200).json({
        success: true,
        count: appointments.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        appointments
    });
});

/**
 * @desc    Get pending appointments for doctor
 * @route   GET /api/appointments/pending
 * @access  Private (Doctor)
 */
export const getPendingAppointments = asyncHandler(async (req, res) => {
    const appointments = await Appointment.find({
        doctorId: req.user._id,
        status: 'pending'
    })
        .populate('patientId', 'name email profileImage')
        .populate('predictionId', 'predictionId prediction')
        .sort({ appointmentDate: 1 });

    res.status(200).json({
        success: true,
        count: appointments.length,
        appointments
    });
});

/**
 * @desc    Get appointment by ID
 * @route   GET /api/appointments/:id
 * @access  Private
 */
export const getAppointmentById = asyncHandler(async (req, res) => {
    const appointment = await Appointment.findById(req.params.id)
        .populate('patientId', 'name email profileImage')
        .populate('doctorId', 'name email specialization profileImage bio')
        .populate('predictionId');

    if (!appointment) {
        res.status(404);
        throw new Error('Appointment not found');
    }

    // Check authorization
    const isPatient = appointment.patientId._id.toString() === req.user._id.toString();
    const isDoctor = appointment.doctorId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isPatient && !isDoctor && !isAdmin) {
        res.status(403);
        throw new Error('Not authorized to view this appointment');
    }

    res.status(200).json({
        success: true,
        appointment
    });
});

/**
 * @desc    Update appointment (confirm, add meeting link, notes)
 * @route   PUT /api/appointments/:id
 * @access  Private (Doctor)
 */
export const updateAppointment = asyncHandler(async (req, res) => {
    const { status, meetingLink, meetingPassword, doctorNotes, prescription } = req.body;

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
        res.status(404);
        throw new Error('Appointment not found');
    }

    // Only doctor can update these fields
    if (appointment.doctorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this appointment');
    }

    // Update fields
    if (status) appointment.status = status;
    if (meetingLink !== undefined) appointment.meetingLink = meetingLink;
    if (meetingPassword !== undefined) appointment.meetingPassword = meetingPassword;
    if (doctorNotes !== undefined) appointment.doctorNotes = doctorNotes;
    if (prescription !== undefined) appointment.prescription = prescription;

    await appointment.save();

    await appointment.populate([
        { path: 'patientId', select: 'name email' },
        { path: 'doctorId', select: 'name specialization' }
    ]);

    res.status(200).json({
        success: true,
        message: 'Appointment updated successfully',
        appointment
    });
});

/**
 * @desc    Cancel appointment
 * @route   PUT /api/appointments/:id/cancel
 * @access  Private (Patient or Doctor)
 */
export const cancelAppointment = asyncHandler(async (req, res) => {
    const { reason } = req.body;

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
        res.status(404);
        throw new Error('Appointment not found');
    }

    // Check authorization
    const isPatient = appointment.patientId.toString() === req.user._id.toString();
    const isDoctor = appointment.doctorId.toString() === req.user._id.toString();

    if (!isPatient && !isDoctor) {
        res.status(403);
        throw new Error('Not authorized to cancel this appointment');
    }

    if (appointment.status === 'cancelled') {
        res.status(400);
        throw new Error('Appointment is already cancelled');
    }

    if (appointment.status === 'completed') {
        res.status(400);
        throw new Error('Cannot cancel a completed appointment');
    }

    // Update appointment
    appointment.status = 'cancelled';
    appointment.cancelledBy = req.user._id;
    appointment.cancelledAt = new Date();
    appointment.cancellationReason = reason;
    await appointment.save();

    // Free up the slot
    const availability = await Availability.findById(appointment.availabilityId);
    if (availability) {
        const slot = availability.slots.id(appointment.slotId);
        if (slot) {
            slot.isBooked = false;
            slot.bookedBy = null;
            await availability.save();
        }
    }

    res.status(200).json({
        success: true,
        message: 'Appointment cancelled successfully',
        appointment
    });
});

/**
 * @desc    Complete appointment
 * @route   PUT /api/appointments/:id/complete
 * @access  Private (Doctor)
 */
export const completeAppointment = asyncHandler(async (req, res) => {
    const { doctorNotes, prescription } = req.body;

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
        res.status(404);
        throw new Error('Appointment not found');
    }

    if (appointment.doctorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to complete this appointment');
    }

    appointment.status = 'completed';
    if (doctorNotes) appointment.doctorNotes = doctorNotes;
    if (prescription) appointment.prescription = prescription;
    await appointment.save();

    res.status(200).json({
        success: true,
        message: 'Appointment marked as completed',
        appointment
    });
});

/**
 * @desc    Get all appointments (Admin)
 * @route   GET /api/appointments/all
 * @access  Private (Admin)
 */
export const getAllAppointments = asyncHandler(async (req, res) => {
    const { status, doctorId, patientId, startDate, endDate, page = 1, limit = 20 } = req.query;

    const query = {};

    const statusFilter = buildStatusFilter(status);
    if (statusFilter) query.status = statusFilter;
    if (doctorId) query.doctorId = doctorId;
    if (patientId) query.patientId = patientId;
    if (startDate || endDate) {
        query.appointmentDate = {};
        if (startDate) query.appointmentDate.$gte = new Date(startDate);
        if (endDate) query.appointmentDate.$lte = new Date(endDate);
    }

    const appointments = await Appointment.find(query)
        .populate('patientId', 'name email')
        .populate('doctorId', 'name specialization')
        .sort({ appointmentDate: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Appointment.countDocuments(query);

    res.status(200).json({
        success: true,
        count: appointments.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        appointments
    });
});

/**
 * @desc    Get appointment statistics
 * @route   GET /api/appointments/stats
 * @access  Private (Doctor/Admin)
 */
export const getAppointmentStats = asyncHandler(async (req, res) => {
    const query = {};
    
    if (req.user.role === 'doctor') {
        query.doctorId = req.user._id;
    }

    const stats = await Appointment.aggregate([
        { $match: query },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 }
            }
        }
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayCount = await Appointment.countDocuments({
        ...query,
        appointmentDate: { $gte: today, $lt: tomorrow },
        status: { $in: ['pending', 'confirmed'] }
    });

    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const weeklyStats = await Appointment.aggregate([
        {
            $match: {
                ...query,
                appointmentDate: { $gte: weekStart, $lt: weekEnd }
            }
        },
        {
            $group: {
                _id: { $dayOfWeek: '$appointmentDate' },
                count: { $sum: 1 }
            }
        }
    ]);

    res.status(200).json({
        success: true,
        stats: {
            byStatus: stats.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
            todayAppointments: todayCount,
            weeklyDistribution: weeklyStats
        }
    });
});

export default {
    bookAppointment,
    getMyAppointments,
    getDoctorAppointments,
    getPendingAppointments,
    getAppointmentById,
    updateAppointment,
    cancelAppointment,
    completeAppointment,
    getAllAppointments,
    getAppointmentStats
};
