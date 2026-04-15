const express = require('express');
const router = express.Router();
const { markAttendance, getClassAttendance, getStudentAttendance, getAnalytics, getAllAttendance, updateAttendance, deleteAttendance, markSingleAttendance } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, authorize('Faculty', 'Admin'), markAttendance)
    .get(protect, authorize('Admin'), getAllAttendance);

router.post('/mark', protect, authorize('Faculty', 'Admin'), markSingleAttendance);

router.route('/:id')
    .put(protect, authorize('Admin'), updateAttendance)
    .delete(protect, authorize('Admin'), deleteAttendance);

router.get('/class/:classId', protect, authorize('Faculty', 'Admin'), getClassAttendance);
router.get('/student', protect, authorize('Student'), getStudentAttendance);
router.get('/analytics', protect, authorize('Faculty', 'Admin'), getAnalytics);

module.exports = router;
