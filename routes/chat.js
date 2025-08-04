const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');

// ✅ Chat Routes
router.post('/send', chatController.sendMessage);
router.get('/all', chatController.getMessages);

module.exports = router;
