/**
 * Chat Controller - Chat requests and messages
 */
import ChatRequest from '../models/ChatRequest.js';
import ChatMessage from '../models/ChatMessage.js';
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
 * @desc    Create a chat request
 * @route   POST /api/chats/requests
 * @access  Private (Patient)
 */
export const createChatRequest = asyncHandler(async (req, res) => {
    const { doctorId, note } = req.body;

    if (!doctorId) {
        res.status(400);
        throw new Error('Doctor ID is required');
    }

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

    const existing = await ChatRequest.findOne({
        patientId: req.user._id,
        doctorId,
        status: { $in: ['pending', 'accepted'] }
    });

    if (existing) {
        return res.status(200).json({
            success: true,
            message: 'Chat request already exists',
            request: existing
        });
    }

    const request = await ChatRequest.create({
        patientId: req.user._id,
        doctorId,
        requestNote: note?.trim() || null,
        status: 'pending'
    });

    await request.populate('doctorId', 'name email specialization profileImage');

    res.status(201).json({
        success: true,
        message: 'Chat request sent',
        request
    });
});

/**
 * @desc    Get chat requests for patient
 * @route   GET /api/chats/requests
 * @access  Private (Patient)
 */
export const getPatientChatRequests = asyncHandler(async (req, res) => {
    const statusFilter = buildStatusFilter(req.query.status);
    const query = { patientId: req.user._id };
    if (statusFilter) query.status = statusFilter;

    const requests = await ChatRequest.find(query)
        .populate('doctorId', 'name email specialization profileImage')
        .sort({ updatedAt: -1 });

    res.status(200).json({
        success: true,
        count: requests.length,
        requests
    });
});

/**
 * @desc    Get chat requests for doctor
 * @route   GET /api/chats/requests/doctor
 * @access  Private (Doctor)
 */
export const getDoctorChatRequests = asyncHandler(async (req, res) => {
    const statusFilter = buildStatusFilter(req.query.status);
    const query = { doctorId: req.user._id };
    if (statusFilter) query.status = statusFilter;

    const requests = await ChatRequest.find(query)
        .populate('patientId', 'name email profileImage')
        .sort({ updatedAt: -1 });

    res.status(200).json({
        success: true,
        count: requests.length,
        requests
    });
});

/**
 * @desc    Accept a chat request
 * @route   PUT /api/chats/requests/:id/accept
 * @access  Private (Doctor)
 */
export const acceptChatRequest = asyncHandler(async (req, res) => {
    const request = await ChatRequest.findById(req.params.id);

    if (!request) {
        res.status(404);
        throw new Error('Chat request not found');
    }

    if (request.doctorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to accept this request');
    }

    if (request.status !== 'pending') {
        res.status(400);
        throw new Error('Chat request is not pending');
    }

    request.status = 'accepted';
    request.acceptedAt = new Date();

    await request.save();

    res.status(200).json({
        success: true,
        message: 'Chat request accepted',
        request
    });
});

/**
 * @desc    Reject a chat request
 * @route   PUT /api/chats/requests/:id/reject
 * @access  Private (Doctor)
 */
export const rejectChatRequest = asyncHandler(async (req, res) => {
    const request = await ChatRequest.findById(req.params.id);

    if (!request) {
        res.status(404);
        throw new Error('Chat request not found');
    }

    if (request.doctorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to reject this request');
    }

    if (request.status !== 'pending') {
        res.status(400);
        throw new Error('Chat request is not pending');
    }

    request.status = 'rejected';
    request.rejectedAt = new Date();

    await request.save();

    res.status(200).json({
        success: true,
        message: 'Chat request rejected',
        request
    });
});

/**
 * @desc    Get accepted chat threads
 * @route   GET /api/chats/threads
 * @access  Private (Patient or Doctor)
 */
export const getChatThreads = asyncHandler(async (req, res) => {
    const query = {
        status: 'accepted',
        $or: [
            { patientId: req.user._id },
            { doctorId: req.user._id }
        ]
    };

    const threads = await ChatRequest.find(query)
        .populate('patientId', 'name email profileImage')
        .populate('doctorId', 'name email specialization profileImage')
        .sort({ lastMessageAt: -1, updatedAt: -1 });

    res.status(200).json({
        success: true,
        count: threads.length,
        threads
    });
});

/**
 * @desc    Get messages for a chat
 * @route   GET /api/chats/:id/messages
 * @access  Private (Patient or Doctor)
 */
export const getChatMessages = asyncHandler(async (req, res) => {
    const request = await ChatRequest.findById(req.params.id);

    if (!request) {
        res.status(404);
        throw new Error('Chat request not found');
    }

    const isParticipant = request.patientId.toString() === req.user._id.toString() ||
        request.doctorId.toString() === req.user._id.toString();

    if (!isParticipant) {
        res.status(403);
        throw new Error('Not authorized to view this chat');
    }

    if (request.status !== 'accepted') {
        res.status(400);
        throw new Error('Chat is not active');
    }

    const messages = await ChatMessage.find({ chatRequestId: request._id })
        .populate('senderId', 'name role')
        .populate('receiverId', 'name role')
        .sort({ createdAt: 1 });

    res.status(200).json({
        success: true,
        count: messages.length,
        messages
    });
});

/**
 * @desc    Send message in a chat
 * @route   POST /api/chats/:id/messages
 * @access  Private (Patient or Doctor)
 */
export const sendChatMessage = asyncHandler(async (req, res) => {
    const { message } = req.body;

    if (!message || !message.trim()) {
        res.status(400);
        throw new Error('Message is required');
    }

    const request = await ChatRequest.findById(req.params.id);

    if (!request) {
        res.status(404);
        throw new Error('Chat request not found');
    }

    const isPatient = request.patientId.toString() === req.user._id.toString();
    const isDoctor = request.doctorId.toString() === req.user._id.toString();

    if (!isPatient && !isDoctor) {
        res.status(403);
        throw new Error('Not authorized to send messages in this chat');
    }

    if (request.status !== 'accepted') {
        res.status(400);
        throw new Error('Chat is not active');
    }

    const receiverId = isPatient ? request.doctorId : request.patientId;

    const chatMessage = await ChatMessage.create({
        chatRequestId: request._id,
        senderId: req.user._id,
        receiverId,
        message: message.trim()
    });

    request.lastMessage = message.trim();
    request.lastMessageAt = new Date();
    await request.save();

    await chatMessage.populate('senderId', 'name role');
    await chatMessage.populate('receiverId', 'name role');

    res.status(201).json({
        success: true,
        message: chatMessage
    });
});

export default {
    createChatRequest,
    getPatientChatRequests,
    getDoctorChatRequests,
    acceptChatRequest,
    rejectChatRequest,
    getChatThreads,
    getChatMessages,
    sendChatMessage
};
