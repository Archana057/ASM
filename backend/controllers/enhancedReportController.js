/**
 * Enhanced Report Controller
 * Handles detailed attendance reports with student information and fraud analysis
 */
const { asyncHandler } = require('../middleware/errorHandler');
const { successResponse, errorResponse, paginatedResponse } = require('../services/apiResponse');
const enhancedReportService = require('../services/enhancedReportService');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Get detailed attendance report with student information
 * GET /api/reports/attendance/detailed
 * Query params: classId, department, dateFrom, dateTo, status, page, limit
 */
exports.getDetailedAttendanceReport = asyncHandler(async (req, res) => {
  const filters = {
    classId: req.query.classId,
    department: req.query.department,
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo,
    status: req.query.status,
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 50
  };

  const report = await enhancedReportService.generateDetailedAttendanceReport(filters);

  return res.status(200).json({
    success: true,
    statusCode: 200,
    data: report.records,
    message: 'Detailed attendance report generated',
    meta: {
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalCount: report.summary.totalRecords,
        totalPages: report.summary.totalPages
      }
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * Get student attendance statistics
 * GET /api/reports/attendance/student-stats
 * Query params: classId, department, dateFrom, dateTo
 */
exports.getStudentAttendanceStats = asyncHandler(async (req, res) => {
  const filters = {
    classId: req.query.classId,
    department: req.query.department,
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo
  };

  const report = await enhancedReportService.generateStudentAttendanceStats(filters);

  return successResponse(res, report, 'Student attendance statistics generated', 200, {
    reportType: 'student-stats',
    generatedAt: new Date().toISOString()
  });
});

/**
 * Get fraud analysis report
 * GET /api/reports/fraud-analysis
 * Query params: classId, dateFrom, dateTo, page, limit
 */
exports.getFraudAnalysisReport = asyncHandler(async (req, res) => {
  if (req.user.role !== 'Admin' && req.user.role !== 'Faculty') {
    return errorResponse(res, 'Only admins and faculty can view fraud reports', 403);
  }

  const filters = {
    classId: req.query.classId,
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo,
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 30
  };

  const report = await enhancedReportService.generateFraudAnalysisReport(filters);

  return res.status(200).json({
    success: true,
    statusCode: 200,
    data: report.fraudCases,
    message: 'Fraud analysis report generated',
    meta: {
      pagination: {
        page: filters.page,
        limit: filters.limit,
        totalCount: report.summary.totalCases,
        totalPages: report.summary.totalPages
      }
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * Get comparative attendance report
 * GET /api/reports/attendance/comparative
 * Query params: dateFrom, dateTo, groupBy (department|class)
 */
exports.getComparativeReport = asyncHandler(async (req, res) => {
  const filters = {
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo,
    groupBy: req.query.groupBy || 'department'
  };

  const report = await enhancedReportService.generateComparativeReport(filters);

  return successResponse(res, report, 'Comparative attendance report generated', 200, {
    reportType: 'comparative',
    groupBy: filters.groupBy
  });
});

/**
 * Export attendance report to Excel
 * POST /api/reports/export/excel
 * Body: { classId, department, dateFrom, dateTo, status, reportType }
 */
exports.exportReportToExcel = asyncHandler(async (req, res) => {
  if (req.user.role !== 'Admin' && req.user.role !== 'Faculty') {
    return errorResponse(res, 'Only admins and faculty can export reports', 403);
  }

  const { classId, department, dateFrom, dateTo, status, reportType = 'detailed' } = req.body;

  let report;
  if (reportType === 'student-stats') {
    report = await enhancedReportService.generateStudentAttendanceStats({
      classId,
      department,
      dateFrom,
      dateTo
    });
  } else if (reportType === 'fraud') {
    report = await enhancedReportService.generateFraudAnalysisReport({
      classId,
      dateFrom,
      dateTo
    });
  } else {
    report = await enhancedReportService.generateDetailedAttendanceReport({
      classId,
      department,
      dateFrom,
      dateTo,
      status,
      limit: 10000 // Export all
    });
  }

  // Create Excel workbook
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Attendance Report');

  // Add header with metadata
  worksheet.addRow(['ATTENDANCE MANAGEMENT SYSTEM - REPORT']);
  worksheet.addRow([`Report Type: ${reportType}`]);
  worksheet.addRow([`Generated: ${new Date().toLocaleString()}`]);
  worksheet.addRow([`Generated By: ${req.user.name}`]);
  worksheet.addRow([]);

  if (reportType === 'student-stats') {
    // Student stats columns
    const headers = [
      'Student Name',
      'Email',
      'Roll Number',
      'Phone',
      'Department',
      'Year',
      'Section',
      'Total Classes',
      'Present',
      'Absent',
      'Late',
      'Rejected',
      'Attendance %',
      'Fraud Cases',
      'Avg Face Match Score'
    ];
    worksheet.addRow(headers);

    // Add data
    report.statistics.forEach(stat => {
      worksheet.addRow([
        stat.student.name,
        stat.student.email,
        stat.student.rollNumber,
        stat.student.phone,
        stat.student.department,
        stat.student.year,
        stat.student.section,
        stat.attendance.total,
        stat.attendance.present,
        stat.attendance.absent,
        stat.attendance.late,
        stat.attendance.rejected,
        stat.attendance.percentage,
        stat.security.fraudDetected,
        stat.security.avgFaceMatchScore
      ]);
    });
  } else if (reportType === 'detailed' && report.records) {
    // Detailed attendance columns
    const headers = [
      'Date',
      'Student Name',
      'Email',
      'Roll Number',
      'Phone',
      'Department',
      'Class',
      'Subject',
      'Status',
      'Method',
      'Face Verified',
      'Face Match Score',
      'Fraud Detected'
    ];
    worksheet.addRow(headers);

    // Add data
    report.records.forEach(record => {
      worksheet.addRow([
        new Date(record.date).toLocaleDateString(),
        record.student.name,
        record.student.email,
        record.student.rollNumber,
        record.student.phone,
        record.student.department,
        record.class.name,
        record.subject,
        record.status,
        record.method,
        record.faceVerified ? 'Yes' : 'No',
        record.faceMatchScore ? record.faceMatchScore.toFixed(4) : 'N/A',
        record.fraudDetected ? 'Yes' : 'No'
      ]);
    });
  } else if (reportType === 'fraud' && report.fraudCases) {
    // Fraud report columns
    const headers = [
      'Date',
      'Student Name',
      'Email',
      'Roll Number',
      'Department',
      'Class',
      'Fraud Confidence',
      'Face Match Score',
      'Distance'
    ];
    worksheet.addRow(headers);

    // Add data
    report.fraudCases.forEach(fraudCase => {
      worksheet.addRow([
        new Date(fraudCase.date).toLocaleDateString(),
        fraudCase.student.name,
        fraudCase.student.email,
        fraudCase.student.rollNumber,
        fraudCase.student.department,
        fraudCase.class.name,
        fraudCase.fraudDetails.confidence.toFixed(4),
        fraudCase.fraudDetails.matchScore.toFixed(4),
        fraudCase.fraudDetails.distance ? fraudCase.fraudDetails.distance.toFixed(4) : 'N/A'
      ]);
    });
  }

  // Style header row
  worksheet.getRow(6).font = { bold: true };

  // Adjust column widths
  worksheet.columns.forEach(column => {
    column.width = 15;
  });

  // Generate file
  const filename = `attendance_report_${Date.now()}.xlsx`;
  const filepath = path.join(__dirname, '../uploads', filename);

  // Ensure uploads directory exists
  const uploadsDir = path.join(__dirname, '../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  await workbook.xlsx.writeFile(filepath);

  return successResponse(res, {
    filename,
    downloadUrl: `/api/reports/download/${filename}`,
    generatedAt: new Date().toISOString()
  }, 'Report exported to Excel successfully', 200);
});

/**
 * Download exported file
 * GET /api/reports/download/:filename
 */
exports.downloadReport = asyncHandler(async (req, res) => {
  const { filename } = req.params;

  // Security: prevent directory traversal
  if (filename.includes('..') || filename.includes('/')) {
    return errorResponse(res, 'Invalid filename', 400);
  }

  const filepath = path.join(__dirname, '../uploads', filename);

  if (!fs.existsSync(filepath)) {
    return errorResponse(res, 'File not found', 404);
  }

  res.download(filepath, filename);
});

module.exports = {
  getDetailedAttendanceReport: exports.getDetailedAttendanceReport,
  getStudentAttendanceStats: exports.getStudentAttendanceStats,
  getFraudAnalysisReport: exports.getFraudAnalysisReport,
  getComparativeReport: exports.getComparativeReport,
  exportReportToExcel: exports.exportReportToExcel,
  downloadReport: exports.downloadReport
};
