const express = require('express');
const router = express.Router();
const { 
    getClassReport, 
    getDepartmentReport, 
    getOverallAttendance, 
    getEnrollmentReport, 
    getRequestReport,
    getInstitutionStats,
    getStudentReport,
    downloadClassReport,
    downloadInstitutionReport
} = require('../controllers/reportController');
const { downloadMarksReport } = require('../controllers/marksReportController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/student/:id', protect, getStudentReport);
router.get('/class/:id', protect, authorize('Faculty', 'Admin'), getClassReport);
router.get('/class/:id/download', protect, authorize('Faculty', 'Admin'), downloadClassReport);
router.get('/department/:dept', protect, authorize('Admin'), getDepartmentReport);
router.get('/attendance', protect, authorize('Admin'), getOverallAttendance);
router.get('/enrollments', protect, authorize('Admin'), getEnrollmentReport);
router.get('/requests', protect, authorize('Admin'), getRequestReport);
router.get('/institution', protect, authorize('Admin'), getInstitutionStats);
router.get('/institution/download', protect, authorize('Admin'), downloadInstitutionReport);
router.get('/marks/download', protect, downloadMarksReport);

module.exports = router;
