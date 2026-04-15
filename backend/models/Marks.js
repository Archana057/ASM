const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    subject: { type: String, required: true },
    examType: {
        type: String,
        enum: ['Internal', 'Midterm', 'Practical', 'Final', 'Assignment'],
        required: true
    },
    totalMarks: { type: Number, required: true },
    obtainedMarks: { type: Number, required: true },
    percentage: { type: Number },
    grade: { type: String },
    remarks: { type: String, default: '' },
    date: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updateHistory: [{
        marksChanged: Number,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        changedAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

marksSchema.index({ studentId: 1, classId: 1 });
marksSchema.index({ facultyId: 1, date: 1 });
marksSchema.index({ studentId: 1, examType: 1 });

marksSchema.pre('save', function(next) {
    this.percentage = (this.obtainedMarks / this.totalMarks) * 100;

    if (this.percentage >= 90) this.grade = 'A';
    else if (this.percentage >= 80) this.grade = 'B';
    else if (this.percentage >= 70) this.grade = 'C';
    else if (this.percentage >= 60) this.grade = 'D';
    else this.grade = 'F';

    next();
});

module.exports = mongoose.model('Marks', marksSchema);