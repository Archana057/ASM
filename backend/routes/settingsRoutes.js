const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, getDepartments } = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, authorize('Admin'), getSettings)
    .put(protect, authorize('Admin'), updateSettings);

// Public endpoint to get departments
router.route('/departments')
    .get(getDepartments);

module.exports = router;
