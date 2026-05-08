/**
 * Chat Message Model - Messages exchanged in a chat
 */
import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema({
    chatRequestId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ChatRequest',
        required: true
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    message: {
        type: String,
        trim: true,
        maxlength: 2000,
        required: true
    },
    readAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

chatMessageSchema.index({ chatRequestId: 1, createdAt: 1 });
chatMessageSchema.index({ senderId: 1, createdAt: -1 });

const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);

export default ChatMessage;
