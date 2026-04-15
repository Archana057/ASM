const express = require('express');
const router = express.Router();
const { getNotifications, createNotification, markRead, markAllRead } = require('../controllers/notificationController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/', protect, getNotifications);
router.post('/', protect, admin, createNotification);
router.put('/read-all', protect, markAllRead);
router.put('/:id/read', protect, markRead);

module.exports = router;
