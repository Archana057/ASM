/**
 * Face Recognition Security Service
 * Handles face embedding storage, verification, and fraud detection
 */
const User = require('../models/User');
const Attendance = require('../models/Attendance');

/**
 * Calculate Euclidean distance between two embeddings
 * Lower distance = more similar faces
 * @param {Array} embedding1 - First face embedding
 * @param {Array} embedding2 - Second face embedding
 * @returns {Number} Euclidean distance
 */
const calculateDistance = (embedding1, embedding2) => {
  if (!embedding1 || !embedding2 || embedding1.length !== embedding2.length) {
    throw new Error('Invalid embeddings for comparison');
  }
  
  let sum = 0;
  for (let i = 0; i < embedding1.length; i++) {
    sum += Math.pow(embedding1[i] - embedding2[i], 2);
  }
  return Math.sqrt(sum);
};

/**
 * Store/Register face embedding for a user (during onboarding)
 * @param {String} userId - User ID
 * @param {Array} embedding - Face embedding array (from face-api.js)
 * @returns {Object} Updated user document
 */
const registerFaceEmbedding = async (userId, embedding) => {
  if (!embedding || !Array.isArray(embedding)) {
    throw new Error('Invalid face embedding provided');
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { 
      $set: { faceEmbeddings: [embedding] } 
    },
    { new: true, select: '-password' }
  );

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

/**
 * Verify if provided face matches registered face (during attendance check-in)
 * @param {String} userId - User ID
 * @param {String} classId - Class ID
 * @param {String} subjectId - Subject ID
 * @param {Array} attendanceEmbedding - Face embedding from check-in
 * @param {Number} threshold - Distance threshold (default 0.6)
 * @returns {Object} Verification result with match status and score
 */
const verifyFaceForAttendance = async (userId, classId, subjectId, attendanceEmbedding, threshold = 0.6) => {
  const user = await User.findById(userId);
  
  if (!user) {
    return {
      success: false,
      message: 'User not found',
      verified: false,
      matchScore: 0
    };
  }

  // Check if user has registered face
  if (!user.faceEmbeddings || user.faceEmbeddings.length === 0) {
    return {
      success: false,
      message: 'No registered face found for this user. Please register face first.',
      verified: false,
      matchScore: 0,
      requiresRegistration: true
    };
  }

  // Get the registered face (use first one, can be average if multiple)
  const registeredEmbedding = user.faceEmbeddings[0];

  try {
    // Calculate distance between embeddings
    const distance = calculateDistance(registeredEmbedding, attendanceEmbedding);
    
    // Convert distance to match score (0-1, where 1 is perfect match)
    const matchScore = Math.max(0, 1 - (distance / 2)); // Normalize distance to 0-1
    
    const verified = distance <= threshold;

    // Log the verification attempt
    console.log(`[FACE_VERIFICATION] User: ${user.email}, Distance: ${distance.toFixed(4)}, Score: ${matchScore.toFixed(4)}, Verified: ${verified}`);

    return {
      success: true,
      verified,
      matchScore,
      distance,
      threshold,
      message: verified ? 'Face verified successfully' : 'Face does not match registered face',
      fraudAlert: !verified
    };
  } catch (error) {
    return {
      success: false,
      message: `Error during face verification: ${error.message}`,
      verified: false,
      matchScore: 0
    };
  }
};

/**
 * Store attendance record with face verification results
 * @param {Object} attendanceData - Attendance data
 * @param {String} attendanceData.studentId - Student ID
 * @param {String} attendanceData.classId - Class ID
 * @param {String} attendanceData.subjectId - Subject ID
 * @param {Array} attendanceData.attendanceEmbedding - Face embedding from check-in
 * @param {Number} attendanceData.threshold - Verification threshold
 * @returns {Object} Created attendance record
 */
const recordAttendanceWithFaceVerification = async (attendanceData) => {
  const {
    studentId,
    classId,
    subjectId,
    attendanceEmbedding,
    threshold = 0.6,
    date = new Date()
  } = attendanceData;

  // Verify face
  const verification = await verifyFaceForAttendance(
    studentId,
    classId,
    subjectId,
    attendanceEmbedding,
    threshold
  );

  // Determine status based on verification
  let status = 'Absent';
  if (!verification.verified && verification.fraudAlert) {
    status = 'Rejected'; // Face fraud detected
  } else if (verification.verified) {
    status = 'Present';
  }

  // Create attendance record
  const attendance = new Attendance({
    studentId,
    classId,
    subjectId,
    date,
    status,
    method: 'face',
    recordedBy: null,
    // Custom fields for face verification
    faceVerified: verification.verified,
    faceMatchScore: verification.matchScore,
    faceDistance: verification.distance,
    fraudDetected: verification.fraudAlert || false
  });

  const saved = await attendance.save();
  
  return {
    success: true,
    attendance: saved,
    verification: {
      verified: verification.verified,
      matchScore: verification.matchScore,
      fraudAlert: verification.fraudAlert
    }
  };
};

/**
 * Get face verification statistics for a user
 * @param {String} userId - User ID
 * @returns {Object} Face verification stats
 */
const getFaceVerificationStats = async (userId) => {
  const attendanceRecords = await Attendance.find({
    studentId: userId,
    method: 'face'
  });

  const totalAttempts = attendanceRecords.length;
  const successfulVerifications = attendanceRecords.filter(a => a.status === 'Present').length;
  const fraudAlerts = attendanceRecords.filter(a => a.fraudDetected).length;
  const avgMatchScore = attendanceRecords.length > 0
    ? attendanceRecords.reduce((sum, a) => sum + (a.faceMatchScore || 0), 0) / attendanceRecords.length
    : 0;

  return {
    totalAttempts,
    successfulVerifications,
    successRate: totalAttempts > 0 ? (successfulVerifications / totalAttempts * 100).toFixed(2) + '%' : '0%',
    fraudAlerts,
    avgMatchScore: avgMatchScore.toFixed(4),
    riskLevel: fraudAlerts > 0 ? 'High' : 'Low'
  };
};

module.exports = {
  registerFaceEmbedding,
  verifyFaceForAttendance,
  recordAttendanceWithFaceVerification,
  getFaceVerificationStats,
  calculateDistance
};
