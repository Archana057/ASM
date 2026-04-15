const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subjectId: { type: String, required: true }, // Can be ref or string based on subject model
    date: { type: Date, default: Date.now },
    status: { type: String, enum: ['Present', 'Absent', 'Late', 'Rejected'], default: 'Absent' },
    method: { type: String, enum: ['face', 'fingerprint', 'manual', 'Biometric'], default: 'manual' },
    timestamp: { type: Date, default: Date.now },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    
    // Face Recognition Security Fields
    faceVerified: { type: Boolean, default: false },
    faceMatchScore: { type: Number, min: 0, max: 1 },
    faceDistance: { type: Number },
    fraudDetected: { type: Boolean, default: false },
    fraudConfidence: { type: Number, min: 0, max: 1 }
}, { timestamps: true });

// Prevent duplicate attendance for same student, subject, and day
attendanceSchema.index({ studentId: 1, subjectId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
