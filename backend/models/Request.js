const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['Leave', 'Attendance Correction', 'Medical Protocol', 'Technical Seminar', 'Administrative Emergency'], required: true },
    days: { type: Number, default: 1 },
    subject: { type: String },
    date: { type: Date, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Faculty or Admin
    reviewerNotes: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Request', requestSchema);
