/**
 * Enhanced Report Routes
 * Routes for detailed attendance reports with student information
 */
const express = require('express');
const router = express.Router();
const enhancedReportController = require('../controllers/enhancedReportController');
const { protect } = require('../middleware/authMiddleware');

/**
 * All routes require authentication
 */
router.use(protect);

/**
 * Get detailed attendance report with student information
 * GET /api/reports/attendance/detailed?classId=&department=&dateFrom=&dateTo=&status=&page=1&limit=50
 */
router.get('/attendance/detailed', enhancedReportController.getDetailedAttendanceReport);

/**
 * Get student attendance statistics
 * GET /api/reports/attendance/student-stats?classId=&department=&dateFrom=&dateTo=
 */
router.get('/attendance/student-stats', enhancedReportController.getStudentAttendanceStats);

/**
 * Get fraud analysis report
 * GET /api/reports/fraud-analysis?classId=&dateFrom=&dateTo=&page=1&limit=30
 */
router.get('/fraud-analysis', enhancedReportController.getFraudAnalysisReport);

/**
 * Get comparative attendance report
 * GET /api/reports/attendance/comparative?dateFrom=&dateTo=&groupBy=department
 */
router.get('/attendance/comparative', enhancedReportController.getComparativeReport);

/**
 * Export report to Excel
 * POST /api/reports/export/excel
 * Body: { classId, department, dateFrom, dateTo, status, reportType }
 */
router.post('/export/excel', enhancedReportController.exportReportToExcel);

/**
 * Download exported report file
 * GET /api/reports/download/:filename
 */
router.get('/download/:filename', enhancedReportController.downloadReport);

module.exports = router;
