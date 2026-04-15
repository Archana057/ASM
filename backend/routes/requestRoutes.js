const express = require('express');
const router = express.Router();
const { createRequest, getRequests, reviewRequest } = require('../controllers/requestController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, authorize('Student'), createRequest)
    .get(protect, getRequests);

router.route('/:id')
    .put(protect, authorize('Faculty', 'Admin'), reviewRequest);

module.exports = router;
