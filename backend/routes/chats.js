/**
 * Chat Routes
 */
import express from 'express';
import {
    createChatRequest,
    getPatientChatRequests,
    getDoctorChatRequests,
    acceptChatRequest,
    rejectChatRequest,
    getChatThreads,
    getChatMessages,
    sendChatMessage
} from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';
import { isDoctor, isPatient, isPatientOrDoctor } from '../middleware/roleCheck.js';

const router = express.Router();

router.use(protect);

// Chat requests
router.post('/requests', isPatient, createChatRequest);
router.get('/requests', isPatient, getPatientChatRequests);
router.get('/requests/doctor', isDoctor, getDoctorChatRequests);
router.put('/requests/:id/accept', isDoctor, acceptChatRequest);
router.put('/requests/:id/reject', isDoctor, rejectChatRequest);

// Chat threads and messages
router.get('/threads', isPatientOrDoctor, getChatThreads);
router.get('/:id/messages', isPatientOrDoctor, getChatMessages);
router.post('/:id/messages', isPatientOrDoctor, sendChatMessage);

export default router;
