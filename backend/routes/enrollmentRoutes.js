const express = require('express');
const router = express.Router();
const { enrollStudent, getStudentEnrollments, getClassEnrollments } = require('../controllers/enrollmentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, enrollStudent);
router.get('/student/:id', protect, getStudentEnrollments);
router.get('/class/:classId', protect, getClassEnrollments);

module.exports = router;
