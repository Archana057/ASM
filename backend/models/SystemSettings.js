const mongoose = require('mongoose');

const systemSettingsSchema = new mongoose.Schema({
    collegeName: {
        type: String,
        required: true,
        default: 'Smart Attendance University'
    },
    attendanceThreshold: {
        type: Number,
        required: true,
        default: 75
    },
    academicYear: {
        type: String,
        default: '2023-24'
    },
    semester: {
        type: Number,
        default: 1
    },
    autoArchiving: {
        type: Boolean,
        default: false
    },
    departments: {
        type: [String],
        default: ['Computer Science', 'Information Technology', 'Mechanical Engineering', 'Electronics', 'Civil Engineering', 'Business Administration']
    },
    sections: {
        type: [String],
        default: ['A', 'B', 'C', 'D']
    },
    lastUpdatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

// Ensure only one settings document exists
systemSettingsSchema.statics.getSingleton = async function() {
    let settings = await this.findOne();
    if (!settings) {
        settings = await this.create({});
    }
    return settings;
};

module.exports = mongoose.model('SystemSettings', systemSettingsSchema);
