/**
 * Chat Request Model - Patient to doctor chat requests
 */
import mongoose from 'mongoose';

const chatRequestSchema = new mongoose.Schema({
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
    status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected', 'closed'],
        default: 'pending'
    },
    requestNote: {
        type: String,
        trim: true,
        maxlength: 500,
        default: null
    },
    acceptedAt: {
        type: Date,
        default: null
    },
    rejectedAt: {
        type: Date,
        default: null
    },
    closedAt: {
        type: Date,
        default: null
    },
    lastMessage: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: null
    },
    lastMessageAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

chatRequestSchema.index({ patientId: 1, doctorId: 1, status: 1 });
chatRequestSchema.index({ doctorId: 1, status: 1, updatedAt: -1 });
chatRequestSchema.index({ patientId: 1, status: 1, updatedAt: -1 });

const ChatRequest = mongoose.model('ChatRequest', chatRequestSchema);

export default ChatRequest;
