const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getUsers, updateStatus } = require('../controllers/userController');

// Protected routes
router.get('/', protect, getUsers);
router.put('/status', protect, updateStatus);

module.exports = router;
