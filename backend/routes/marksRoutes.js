const express = require('express');
const router = express.Router();
const {
    getStudentMarks,
    getClassMarks,
    createMarks,
    updateMarks,
    deleteMarks,
    getFacultyMarks,
    getMarksSummary
} = require('../controllers/marksController');
const { downloadMarksReport } = require('../controllers/marksReportController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Get student's marks
router.get('/student/:studentId', protect, getStudentMarks);

// Get marks for a class
router.get('/class/:classId', protect, authorize('Faculty', 'Admin'), getClassMarks);

// Get faculty's marks for all their classes
router.get('/faculty/my-classes', protect, authorize('Faculty'), getFacultyMarks);

// Get marks summary/statistics
router.get('/stats/summary', protect, authorize('Admin'), getMarksSummary);

// Download marks report (PDF/Excel/CSV)
router.get('/download/report', protect, downloadMarksReport);

// Create marks
router.post('/', protect, authorize('Faculty', 'Admin'), createMarks);

// Update marks
router.put('/:id', protect, authorize('Faculty', 'Admin'), updateMarks);

// Delete marks
router.delete('/:id', protect, authorize('Faculty', 'Admin'), deleteMarks);

module.exports = router;
