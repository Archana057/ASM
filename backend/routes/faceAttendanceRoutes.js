/**
 * Face Recognition Attendance Routes
 * Endpoints for face-based attendance with fraud detection
 */
const express = require('express');
const router = express.Router();
const faceAttendanceController = require('../controllers/faceAttendanceController');
const { protect } = require('../middleware/authMiddleware');

/**
 * All routes require authentication
 */
router.use(protect);

/**
 * Register face for student
 * POST /api/attendance/face/register
 * Body: { embeddings: [...] }
 */
router.post('/face/register', faceAttendanceController.registerFace);

/**
 * Mark attendance using face recognition
 * POST /api/attendance/face/check-in
 * Body: { classId, subjectId, embeddings: [...], threshold (optional) }
 */
router.post('/face/check-in', faceAttendanceController.markAttendanceWithFace);

/**
 * Get face verification statistics for a user
 * GET /api/attendance/face/stats/:userId
 */
router.get('/face/stats/:userId', faceAttendanceController.getFaceStats);

/**
 * Get fraud alerts (Admin/Faculty only)
 * GET /api/attendance/face/fraud-alerts?page=1&limit=20&classId=xyz
 */
router.get('/face/fraud-alerts', faceAttendanceController.getFraudAlerts);

/**
 * Unregister face (remove face embeddings)
 * DELETE /api/attendance/face/unregister
 */
router.delete('/face/unregister', faceAttendanceController.unregisterFace);

module.exports = router;
