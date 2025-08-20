const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getMessages, createMessage, markAsRead } = require('../controllers/messageController');

// Protected routes
router.get('/:conversationId', protect, getMessages);
router.post('/', protect, createMessage);
router.put('/read', protect, markAsRead);

module.exports = router;
