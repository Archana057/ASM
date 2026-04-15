const Enrollment = require('../models/Enrollment');
const Class = require('../models/Class');
const User = require('../models/User');
const { emitEnrollmentCreated, emitEnrollmentRemoved } = require('../socket/socketEmitter');

// @desc    Enroll student in a class
// @route   POST /api/enroll
// @access  Private/Student
exports.enrollStudent = async (req, res) => {
    try {
        const { studentId, classId } = req.body;

        // Check if class exists
        const cls = await Class.findById(classId).populate('facultyId', 'name');
        if (!cls) {
            return res.status(404).json({ message: 'Class not found' });
        }

        // Check if already enrolled
        const existingEnrollment = await Enrollment.findOne({ studentId, classId });
        if (existingEnrollment) {
            return res.status(400).json({ message: 'Already enrolled in this class' });
        }

        // Get student details
        const student = await User.findById(studentId).select('name department');

        // Check department match
        if (student.department && cls.department && student.department !== cls.department) {
            return res.status(403).json({ message: 'Can only enroll in classes within your department' });
        }

        const enrollment = await Enrollment.create({
            studentId,
            classId
        });

        // Also update the Class model's students array for backward compatibility
        await Class.findByIdAndUpdate(classId, {
            $addToSet: { students: studentId }
        });

        // Emit real-time event
        try {
            emitEnrollmentCreated(req, {
                studentId,
                studentName: student?.name || 'Unknown Student',
                classId,
                className: cls.className,
                facultyId: cls.facultyId?._id?.toString()
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        res.status(201).json({ message: 'Enrolled successfully', enrollment });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get student enrollments
// @route   GET /api/enroll/student/:id
// @access  Private
exports.getStudentEnrollments = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ studentId: req.params.id })
            .populate({
                path: 'classId',
                populate: { path: 'facultyId', select: 'name' }
            });
        res.json(enrollments);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get class enrollments
// @route   GET /api/enroll/class/:classId
// @access  Private
exports.getClassEnrollments = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ classId: req.params.classId })
            .populate('studentId', 'name email rollNumber collegeId department year section');
        res.json(enrollments);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
