/**
 * Face Recognition Attendance Controller
 * Handles face-based attendance marking with fraud detection
 */
const { asyncHandler } = require('../middleware/errorHandler');
const { successResponse, errorResponse } = require('../services/apiResponse');
const faceSecurityService = require('../services/faceSecurityService');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Class = require('../models/Class');
const SocketEventManager = require('../socket/SocketEventManager');
const notificationService = require('../services/notificationService');

/**
 * Register face for a student (during onboarding)
 * POST /api/attendance/face/register
 */
exports.registerFace = asyncHandler(async (req, res) => {
  const { embeddings } = req.body;
  const userId = req.user.id;

  if (!embeddings || !Array.isArray(embeddings)) {
    return errorResponse(res, 'Valid face embeddings are required', 400);
  }

  const user = await faceSecurityService.registerFaceEmbedding(userId, embeddings);

  return successResponse(res, {
    userId: user._id,
    email: user.email,
    name: user.name,
    faceRegistered: true,
    message: 'Face registered successfully'
  }, 'Face registered successfully', 200);
});

/**
 * Mark attendance using face recognition
 * POST /api/attendance/face/check-in
 * Body: { classId, subjectId, embeddings (face data), threshold (optional, default 0.6) }
 */
exports.markAttendanceWithFace = asyncHandler(async (req, res) => {
  const { classId, subjectId, embeddings, threshold = 0.6 } = req.body;
  const studentId = req.user.id;

  if (!classId || !subjectId || !embeddings) {
    return errorResponse(res, 'classId, subjectId, and embeddings are required', 400);
  }

  // Verify face
  const verification = await faceSecurityService.verifyFaceForAttendance(
    studentId,
    classId,
    subjectId,
    embeddings,
    threshold
  );

  if (!verification.success && verification.requiresRegistration) {
    return errorResponse(res, verification.message, 400, {
      requiresRegistration: true
    });
  }

  // Record attendance with face verification
  const attendanceRecord = await Attendance.findOneAndUpdate(
    { studentId, classId, subjectId, date: new Date().toDateString() },
    {
      status: verification.verified ? 'Present' : 'Rejected',
      method: 'face',
      recordedBy: null,
      faceVerified: verification.verified,
      faceMatchScore: verification.matchScore,
      faceDistance: verification.distance,
      fraudDetected: verification.fraudAlert || false,
      fraudConfidence: verification.fraudAlert ? 1 - verification.matchScore : 0
    },
    { new: true, upsert: true }
  ).populate('studentId', 'name email rollNumber department');

  // Get class info
  const cls = await Class.findById(classId);

  // Emit real-time event
  const io = req.app.get('io');
  if (io) {
    const eventManager = new SocketEventManager(io);

    // Emit attendance event
    eventManager.emitAttendanceMarked({
      studentId,
      classId,
      subjectId,
      status: attendanceRecord.status,
      method: 'face',
      faceVerified: verification.verified,
      faceMatchScore: verification.matchScore,
      fraudDetected: verification.fraudAlert
    });

    // If fraud detected, emit alert
    if (verification.fraudAlert) {
      eventManager.emitFaceVerificationResult({
        studentId,
        verified: false,
        matchScore: verification.matchScore,
        fraudAlert: true,
        distance: verification.distance,
        message: 'Potential face fraud detected!'
      });

      // Notify admins
      const admins = await User.find({ role: 'Admin' });
      for (const admin of admins) {
        await notificationService.createNotification(
          admin._id,
          '🚨 Fraud Alert',
          `Potential face fraud detected for ${attendanceRecord.studentId.name} in ${cls?.className || 'class'}. Match score: ${verification.matchScore.toFixed(4)}`,
          'System',
          null
        );
      }
    }
  }

  return successResponse(res, {
    attendance: {
      _id: attendanceRecord._id,
      studentId: attendanceRecord.studentId,
      classId: attendanceRecord.classId,
      status: attendanceRecord.status,
      timestamp: attendanceRecord.timestamp
    },
    verification: {
      verified: verification.verified,
      matchScore: verification.matchScore.toFixed(4),
      fraudAlert: verification.fraudAlert
    },
    message: verification.verified ? 'Attendance marked successfully' : 'Face mismatch detected - attendance rejected'
  }, verification.verified ? 'Attendance marked' : 'Face verification failed', verification.verified ? 200 : 400);
});

/**
 * Get face verification statistics for a student
 * GET /api/attendance/face/stats/:userId
 */
exports.getFaceStats = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  // Check authorization
  if (req.user.id !== userId && req.user.role !== 'Admin') {
    return errorResponse(res, 'Unauthorized to view this user\'s stats', 403);
  }

  const stats = await faceSecurityService.getFaceVerificationStats(userId);
  const user = await User.findById(userId).select('name email rollNumber department');

  return successResponse(res, {
    user,
    faceStats: stats
  }, 'Face statistics retrieved', 200);
});

/**
 * Get all fraud alerts
 * GET /api/attendance/face/fraud-alerts
 */
exports.getFraudAlerts = asyncHandler(async (req, res) => {
  if (req.user.role !== 'Admin' && req.user.role !== 'Faculty') {
    return errorResponse(res, 'Only admins and faculty can view fraud alerts', 403);
  }

  const { page = 1, limit = 20, classId } = req.query;
  const skip = (page - 1) * limit;

  const query = { fraudDetected: true };
  if (classId) query.classId = classId;

  const fraudAlerts = await Attendance.find(query)
    .populate('studentId', 'name email rollNumber department')
    .populate('classId', 'className')
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(limit);

  const totalCount = await Attendance.countDocuments(query);

  return res.status(200).json({
    success: true,
    statusCode: 200,
    data: fraudAlerts,
    message: 'Fraud alerts retrieved',
    meta: {
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * Clear face registration (for re-enrollment)
 * DELETE /api/attendance/face/unregister
 */
exports.unregisterFace = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const user = await User.findByIdAndUpdate(
    userId,
    { faceEmbeddings: [] },
    { new: true, select: '-password' }
  );

  return successResponse(res, {
    message: 'Face unregistered successfully'
  }, 'Face removed', 200);
});

module.exports = {
  registerFace: exports.registerFace,
  markAttendanceWithFace: exports.markAttendanceWithFace,
  getFaceStats: exports.getFaceStats,
  getFraudAlerts: exports.getFraudAlerts,
  unregisterFace: exports.unregisterFace
};
