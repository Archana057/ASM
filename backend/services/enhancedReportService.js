/**
 * Enhanced Report Service
 * Generates detailed attendance and analytics reports with complete student information
 */
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Class = require('../models/Class');

/**
 * Generate detailed attendance report
 * @param {Object} filters - { classId, department, dateFrom, dateTo, status, limit, page }
 * @returns {Object} Report data with student details
 */
const generateDetailedAttendanceReport = async (filters = {}) => {
  const {
    classId,
    department,
    dateFrom,
    dateTo,
    status,
    page = 1,
    limit = 50
  } = filters;

  // Build query
  const query = {};

  if (classId) query.classId = classId;
  if (status) query.status = status;

  // Date range filter
  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = new Date(dateFrom);
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      query.date.$lte = endDate;
    }
  }

  const skip = (page - 1) * limit;

  // Fetch attendance records with populated student info
  let attendanceRecords = await Attendance.find(query)
    .populate({
      path: 'studentId',
      select: 'name email rollNumber phone department year section',
      model: User
    })
    .populate({
      path: 'classId',
      select: 'className',
      model: Class
    })
    .sort({ date: -1, timestamp: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  // Filter by department if specified
  if (department) {
    attendanceRecords = attendanceRecords.filter(
      record => record.studentId?.department === department
    );
  }

  const totalCount = attendanceRecords.length;

  // Format report data
  const reportData = attendanceRecords.map(record => ({
    attendanceId: record._id,
    date: record.date,
    timestamp: record.timestamp,
    student: {
      id: record.studentId?._id,
      name: record.studentId?.name || 'N/A',
      email: record.studentId?.email || 'N/A',
      rollNumber: record.studentId?.rollNumber || 'N/A',
      phone: record.studentId?.phone || 'N/A',
      department: record.studentId?.department || 'N/A',
      year: record.studentId?.year || 'N/A',
      section: record.studentId?.section || 'N/A'
    },
    class: {
      id: record.classId?._id,
      name: record.classId?.className || 'N/A'
    },
    subject: record.subjectId,
    status: record.status,
    method: record.method,
    faceVerified: record.faceVerified || false,
    faceMatchScore: record.faceMatchScore || null,
    fraudDetected: record.fraudDetected || false
  }));

  return {
    records: reportData,
    summary: {
      totalRecords: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit)
    }
  };
};

/**
 * Generate attendance statistics by student
 * @param {Object} filters - { classId, department, dateFrom, dateTo }
 * @returns {Object} Per-student attendance stats
 */
const generateStudentAttendanceStats = async (filters = {}) => {
  const {
    classId,
    department,
    dateFrom,
    dateTo
  } = filters;

  const query = {};
  if (classId) query.classId = classId;

  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = new Date(dateFrom);
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      query.date.$lte = endDate;
    }
  }

  // Aggregate attendance by student
  const stats = await Attendance.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$studentId',
        totalClasses: { $sum: 1 },
        presentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] }
        },
        absentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] }
        },
        lateCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] }
        },
        rejectedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] }
        },
        fraudDetectedCount: {
          $sum: { $cond: ['$fraudDetected', 1, 0] }
        },
        avgMatchScore: {
          $avg: '$faceMatchScore'
        }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'student'
      }
    },
    { $unwind: '$student' }
  ]);

  // Filter by department if specified
  let filteredStats = stats;
  if (department) {
    filteredStats = stats.filter(stat => stat.student.department === department);
  }

  // Format stats
  const formattedStats = filteredStats.map(stat => {
    const attendancePercentage = stat.totalClasses > 0
      ? ((stat.presentCount / stat.totalClasses) * 100).toFixed(2)
      : 0;

    return {
      studentId: stat._id,
      student: {
        name: stat.student.name,
        email: stat.student.email,
        rollNumber: stat.student.rollNumber,
        phone: stat.student.phone,
        department: stat.student.department,
        year: stat.student.year,
        section: stat.student.section
      },
      attendance: {
        total: stat.totalClasses,
        present: stat.presentCount,
        absent: stat.absentCount,
        late: stat.lateCount,
        rejected: stat.rejectedCount,
        percentage: attendancePercentage
      },
      security: {
        fraudDetected: stat.fraudDetectedCount,
        avgFaceMatchScore: (stat.avgMatchScore || 0).toFixed(4)
      }
    };
  });

  return {
    statistics: formattedStats,
    summary: {
      totalStudents: formattedStats.length,
      avgAttendancePercentage: (
        formattedStats.reduce((sum, s) => sum + parseFloat(s.attendance.percentage), 0) /
        formattedStats.length
      ).toFixed(2),
      totalFraudCases: formattedStats.reduce((sum, s) => sum + s.security.fraudDetected, 0)
    }
  };
};

/**
 * Generate fraud analysis report
 * @param {Object} filters - { classId, dateFrom, dateTo, limit, page }
 * @returns {Object} Fraud cases with student details
 */
const generateFraudAnalysisReport = async (filters = {}) => {
  const {
    classId,
    dateFrom,
    dateTo,
    page = 1,
    limit = 30
  } = filters;

  const query = { fraudDetected: true };

  if (classId) query.classId = classId;

  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = new Date(dateFrom);
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      query.date.$lte = endDate;
    }
  }

  const skip = (page - 1) * limit;

  const fraudRecords = await Attendance.find(query)
    .populate({
      path: 'studentId',
      select: 'name email rollNumber phone department year section',
      model: User
    })
    .populate({
      path: 'classId',
      select: 'className',
      model: Class
    })
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalCount = await Attendance.countDocuments(query);

  const formattedRecords = fraudRecords.map(record => ({
    id: record._id,
    date: record.date,
    timestamp: record.timestamp,
    student: {
      id: record.studentId?._id,
      name: record.studentId?.name || 'N/A',
      email: record.studentId?.email || 'N/A',
      rollNumber: record.studentId?.rollNumber || 'N/A',
      phone: record.studentId?.phone || 'N/A',
      department: record.studentId?.department || 'N/A'
    },
    class: {
      id: record.classId?._id,
      name: record.classId?.className || 'N/A'
    },
    fraudDetails: {
      detected: record.fraudDetected,
      confidence: record.fraudConfidence || (1 - (record.faceMatchScore || 0)),
      matchScore: record.faceMatchScore || 0,
      distance: record.faceDistance || null
    }
  }));

  return {
    fraudCases: formattedRecords,
    summary: {
      totalCases: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit)
    }
  };
};

/**
 * Generate comparative attendance report
 * @param {Object} filters - { dateFrom, dateTo, groupBy: 'department' | 'class' }
 * @returns {Object} Attendance grouped by department or class
 */
const generateComparativeReport = async (filters = {}) => {
  const {
    dateFrom,
    dateTo,
    groupBy = 'department'
  } = filters;

  const query = {};

  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = new Date(dateFrom);
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      query.date.$lte = endDate;
    }
  }

  const groupStage = groupBy === 'department'
    ? { _id: '$studentId.department' }
    : { _id: '$classId' };

  const aggregation = await Attendance.aggregate([
    { $match: query },
    {
      $lookup: {
        from: 'users',
        localField: 'studentId',
        foreignField: '_id',
        as: 'student'
      }
    },
    { $unwind: '$student' },
    {
      $lookup: {
        from: 'classes',
        localField: 'classId',
        foreignField: '_id',
        as: 'class'
      }
    },
    { $unwind: '$class' },
    {
      $group: {
        ...groupStage,
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] } }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  const formattedData = aggregation.map(item => {
    const percentage = item.total > 0 ? ((item.present / item.total) * 100).toFixed(2) : 0;
    return {
      name: item._id,
      total: item.total,
      present: item.present,
      absent: item.absent,
      late: item.late,
      rejected: item.rejected,
      percentage: percentage
    };
  });

  return {
    data: formattedData,
    groupBy,
    dateRange: {
      from: dateFrom || 'Start',
      to: dateTo || 'End'
    }
  };
};

module.exports = {
  generateDetailedAttendanceReport,
  generateStudentAttendanceStats,
  generateFraudAnalysisReport,
  generateComparativeReport
};
