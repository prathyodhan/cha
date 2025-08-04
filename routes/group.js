const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');

// ✅ Main route for group creation
router.post('/', groupController.createGroup);

// ✅ User group routes
router.get('/my-groups', groupController.getMyGroups);
router.post('/leave', groupController.leaveGroup); // ← added

// ✅ Admin routes
router.post('/add-user', groupController.addUserByEmail);
router.post('/promote', groupController.promoteToAdmin);
router.post('/remove-user', groupController.removeUser);
router.get('/search', groupController.searchUsers);

module.exports = router;
