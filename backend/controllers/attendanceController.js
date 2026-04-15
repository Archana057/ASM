const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Class = require('../models/Class');
const { emitAttendanceMarked, emitBulkAttendanceMarked, emitAnalyticsUpdate } = require('../socket/socketEmitter');
const notificationService = require('../services/notificationService');

// @desc    Mark attendance for a class
// @route   POST /api/attendance
// @access  Private/Faculty
exports.markAttendance = async (req, res) => {
    try {
        const { classId, records, subject, date, method } = req.body;
        
        const attendancePromises = records.map(record => {
            return Attendance.findOneAndUpdate(
                { classId, studentId: record.studentId, subjectId: subject, date: date || new Date() },
                { status: record.status, method: method || 'Manual', recordedBy: req.user.id },
                { new: true, upsert: true }
            );
        });

        await Promise.all(attendancePromises);

        // Get class details for socket emission
        const cls = await Class.findById(classId);
        
        // Emit real-time event and Create Notifications
        try {
            emitBulkAttendanceMarked(req, {
                classId,
                className: cls?.className || 'Unknown Class',
                records,
                markedBy: req.user.name
            });

            // Create persistent notifications for each student
            for (const record of records) {
                if (record.status === 'Present' || record.status === 'Absent' || record.status === 'Late') {
                    await notificationService.createNotification(
                        record.studentId,
                        'Attendance Marked',
                        `Your attendance for ${cls?.className || 'Class'} (${subject}) was marked as ${record.status}.`,
                        'System',
                        req.user.id
                    );
                }
            }
        } catch (socketErr) {
            console.error('Notification error:', socketErr.message);
        }

        res.status(201).json({ message: 'Attendance marked successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get attendance for a specific class and subject
// @route   GET /api/attendance/class/:classId
// @access  Private/Faculty/Admin
exports.getClassAttendance = async (req, res) => {
    try {
        const { date, subject } = req.query;
        let query = { classId: req.params.classId };
        
        if (date) query.date = new Date(date);
        if (subject) query.subjectId = subject;

        const attendance = await Attendance.find(query).populate('studentId', 'name rollNumber');
        res.json(attendance);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get student's own attendance
// @route   GET /api/attendance/student
// @access  Private/Student
exports.getStudentAttendance = async (req, res) => {
    try {
        const attendance = await Attendance.find({ studentId: req.user.id })
            .populate('classId', 'name')
            .sort({ date: -1 });
        res.json(attendance);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get attendance analytics
// @route   GET /api/attendance/analytics
// @access  Private/Admin/Faculty
exports.getAnalytics = async (req, res) => {
    try {
        const totalRecords = await Attendance.countDocuments();
        const presentRecords = await Attendance.countDocuments({ status: 'Present' });
        const absentRecords = await Attendance.countDocuments({ status: 'Absent' });
        const lateRecords = await Attendance.countDocuments({ status: 'Late' });
        
        const percentage = totalRecords === 0 ? 0 : ((presentRecords / totalRecords) * 100).toFixed(2);
        
        // Group by subject (top 5)
        const subjectStats = await Attendance.aggregate([
            { $group: { _id: "$subject", count: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } } } },
            { $sort: { count: -1 } },
            { $limit: 5 }
        ]);

        res.json({ 
            totalRecords, 
            presentRecords, 
            absentRecords,
            lateRecords,
            percentage,
            subjectStats: subjectStats.map(s => ({
                subject: s._id,
                percentage: ((s.present / s.count) * 100).toFixed(2)
            }))
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
// @desc    Get all attendance (Admin only)
// @route   GET /api/attendance
// @access  Private/Admin
exports.getAllAttendance = async (req, res) => {
    try {
        const attendance = await Attendance.find()
            .populate('studentId', 'name email collegeId rollNumber')
            .populate('classId', 'name department')
            .populate('recordedBy', 'name');
        res.json(attendance);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Update attendance record (Admin only)
// @route   PUT /api/attendance/:id
// @access  Private/Admin
exports.updateAttendance = async (req, res) => {
    try {
        const attendance = await Attendance.findById(req.params.id);
        if (!attendance) {
            return res.status(404).json({ message: 'Record not found' });
        }

        const { status, remarks } = req.body;
        if (status) attendance.status = status;
        if (remarks) attendance.remarks = remarks;

        await attendance.save();
        res.json({ message: 'Attendance updated', attendance });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Delete attendance record (Admin only)
// @route   DELETE /api/attendance/:id
// @access  Private/Admin
exports.deleteAttendance = async (req, res) => {
    try {
        const attendance = await Attendance.findByIdAndDelete(req.params.id);
        if (!attendance) {
            return res.status(404).json({ message: 'Record not found' });
        }
        res.json({ message: 'Attendance record deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
// @desc    Mark attendance for a single student (e.g. from face recognition)
// @route   POST /api/attendance/mark
// @access  Private/Faculty/Admin
exports.markSingleAttendance = async (req, res) => {
    try {
        const { studentId, classId, status, method, subject } = req.body;
        
        // Check for duplicate attendance (same student, class, date)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const existingAttendance = await Attendance.findOne({
            classId,
            studentId,
            subjectId: subject || 'General',
            date: today
        });

        if (existingAttendance && method !== 'correction') {
            return res.status(400).json({ 
                message: 'Attendance already marked for today',
                existingRecord: existingAttendance
            });
        }

        const attendance = await Attendance.findOneAndUpdate(
            { classId, studentId, subjectId: subject || 'General', date: today },
            { 
                status: status || 'Present', 
                method: method || 'manual', 
                recordedBy: req.user.id,
                timestamp: new Date()
            },
            { new: true, upsert: true }
        );

        // Get student details for socket emission
        const student = await User.findById(studentId).select('name');
        
        // Emit real-time event and Create Notification
        try {
            emitAttendanceMarked(req, {
                classId,
                studentId,
                studentName: student?.name || 'Unknown Student',
                status: status || 'Present',
                subject: subject || 'General',
                markedBy: req.user.name
            });

            // Create persistent notification
            const cls = await Class.findById(classId);
            await notificationService.createNotification(
                studentId,
                'Attendance Marked',
                `Your attendance for ${cls?.className || 'Class'} (${subject || 'General'}) was marked as ${status || 'Present'}.`,
                'System',
                req.user.id
            );
        } catch (socketErr) {
            console.error('Notification error:', socketErr.message);
        }

        res.status(201).json({ message: 'Attendance marked successfully', attendance });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
