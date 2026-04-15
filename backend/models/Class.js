const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
    className: { type: String, required: true },
    subject: { type: String, required: true },
    department: { type: String, required: true },
    semester: { type: Number },
    section: { type: String },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Keep for legacy if needed, but primary will be Enrollment
    subjects: [{ type: String }] // Keep for flexibility
}, { timestamps: true });

module.exports = mongoose.model('Class', classSchema);
