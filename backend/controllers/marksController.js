const Marks = require('../models/Marks');
const User = require('../models/User');
const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const { emitMarkSubmitted, emitMarkUpdated, emitMarkDeleted } = require('../socket/socketEmitter');

// @desc    Get all marks for a student
// @route   GET /api/marks/student/:studentId
// @access  Private
exports.getStudentMarks = async (req, res) => {
    try {
        const { studentId } = req.params;
        
        // Verify authorization - student can only view their own marks
        if (req.user.role === 'Student' && req.user._id.toString() !== studentId) {
            return res.status(403).json({ message: 'Not authorized to view these marks' });
        }

        const marks = await Marks.find({ studentId })
            .populate('facultyId', 'name email')
            .populate('classId', 'className subject')
            .sort({ date: -1 });

        res.json(marks);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get marks for a class
// @route   GET /api/marks/class/:classId
// @access  Private/Faculty/Admin
exports.getClassMarks = async (req, res) => {
    try {
        const { classId } = req.params;
        
        // Verify authorization
        if (req.user.role === 'Faculty') {
            const classData = await Class.findById(classId);
            if (!classData.facultyId.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'Not authorized to view these marks' });
            }
        }

        const marks = await Marks.find({ classId })
            .populate('studentId', 'name email rollNumber section')
            .populate('facultyId', 'name email')
            .sort({ date: -1 });

        res.json(marks);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Create marks for a student
// @route   POST /api/marks
// @access  Private/Faculty/Admin
exports.createMarks = async (req, res) => {
    try {
        const { studentId, classId, subject, examType, totalMarks, obtainedMarks, remarks } = req.body;

        // Validation
        if (!studentId || !classId || !subject || !examType || totalMarks === undefined || obtainedMarks === undefined) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        if (obtainedMarks > totalMarks) {
            return res.status(400).json({ message: 'Obtained marks cannot exceed total marks' });
        }

        // Verify faculty is assigned to this class
        if (req.user.role === 'Faculty') {
            const classData = await Class.findById(classId);
            if (!classData) {
                return res.status(404).json({ message: 'Class not found' });
            }
            if (classData.facultyId.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'Not authorized to enter marks for this class' });
            }
        }

        // Check if marks already exist for this combination
        const existingMarks = await Marks.findOne({
            studentId,
            classId,
            examType,
            subject
        });

        if (existingMarks) {
            // Update existing marks with history
            const oldMarks = existingMarks.obtainedMarks;
            existingMarks.updateHistory.push({
                marksChanged: existingMarks.obtainedMarks,
                changedBy: req.user._id,
                changedAt: new Date()
            });
            existingMarks.obtainedMarks = obtainedMarks;
            existingMarks.remarks = remarks || '';
            existingMarks.updatedBy = req.user._id;
            await existingMarks.save();

            // Emit real-time event for updated marks
            try {
                const student = await User.findById(studentId).select('name');
                const classData = await Class.findById(classId).select('className');

                emitMarkUpdated(req, {
                    studentId: studentId.toString(),
                    studentName: student?.name || 'Unknown Student',
                    classId: classId.toString(),
                    className: classData?.className || 'Unknown Class',
                    subject,
                    oldMarks,
                    newMarks: existingMarks.obtainedMarks,
                    totalMarks: existingMarks.totalMarks,
                    updatedBy: req.user._id.toString()
                });
            } catch (socketErr) {
                console.error('Socket emit error:', socketErr.message);
            }

            return res.status(200).json(existingMarks);
        }

        const marks = new Marks({
            studentId,
            facultyId: req.user._id,
            classId,
            subject,
            examType,
            totalMarks,
            obtainedMarks,
            remarks: remarks || '',
            updatedBy: req.user._id
        });

        await marks.save();
        
        // Emit real-time event
        try {
            const student = await User.findById(studentId).select('name');
            const classData = await Class.findById(classId).select('className');
            const faculty = await User.findById(req.user._id).select('name');
            
            emitMarkSubmitted(req, {
                studentId: studentId.toString(),
                studentName: student?.name || 'Unknown Student',
                classId: classId.toString(),
                className: classData?.className || 'Unknown Class',
                subject,
                obtainedMarks,
                totalMarks,
                facultyId: req.user._id.toString(),
                facultyName: faculty?.name || 'Unknown Faculty'
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }
        
        res.status(201).json(marks);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Update marks
// @route   PUT /api/marks/:id
// @access  Private/Faculty/Admin
exports.updateMarks = async (req, res) => {
    try {
        const { id } = req.params;
        const { obtainedMarks, remarks } = req.body;

        const marks = await Marks.findById(id);
        if (!marks) {
            return res.status(404).json({ message: 'Marks not found' });
        }

        // Verify authorization
        if (req.user.role === 'Faculty' && marks.facultyId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to update these marks' });
        }

        // Validate new marks
        if (obtainedMarks > marks.totalMarks) {
            return res.status(400).json({ message: 'Obtained marks cannot exceed total marks' });
        }

        // Record history
        marks.updateHistory.push({
            marksChanged: marks.obtainedMarks,
            changedBy: req.user._id,
            changedAt: new Date()
        });

        const oldMarks = marks.obtainedMarks;
        marks.obtainedMarks = obtainedMarks ?? marks.obtainedMarks;
        marks.remarks = remarks ?? marks.remarks;
        marks.updatedBy = req.user._id;

        await marks.save();
        
        // Emit real-time event
        try {
            const student = await User.findById(marks.studentId).select('name');
            const classData = await Class.findById(marks.classId).select('className');
            
            emitMarkUpdated(req, {
                studentId: marks.studentId.toString(),
                studentName: student?.name || 'Unknown Student',
                classId: marks.classId.toString(),
                className: classData?.className || 'Unknown Class',
                subject: marks.subject,
                oldMarks,
                newMarks: marks.obtainedMarks,
                totalMarks: marks.totalMarks,
                updatedBy: req.user._id.toString()
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }
        
        res.json(marks);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Delete marks
// @route   DELETE /api/marks/:id
// @access  Private/Faculty/Admin
exports.deleteMarks = async (req, res) => {
    try {
        const marks = await Marks.findById(req.params.id);
        if (!marks) {
            return res.status(404).json({ message: 'Marks not found' });
        }

        // Verify authorization
        if (req.user.role === 'Faculty' && marks.facultyId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete these marks' });
        }

        // Emit real-time event before deletion
        try {
            const student = await User.findById(marks.studentId).select('name');
            const classData = await Class.findById(marks.classId).select('className');
            
            emitMarkDeleted(req, {
                studentId: marks.studentId.toString(),
                studentName: student?.name || 'Unknown Student',
                classId: marks.classId.toString(),
                className: classData?.className || 'Unknown Class',
                subject: marks.subject
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        await Marks.findByIdAndDelete(req.params.id);
        res.json({ message: 'Marks deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get marks for faculty's classes
// @route   GET /api/marks/faculty/my-classes
// @access  Private/Faculty
exports.getFacultyMarks = async (req, res) => {
    try {
        // Get all classes taught by this faculty
        const classes = await Class.find({ facultyId: req.user._id });
        const classIds = classes.map(c => c._id);

        // Get all marks for these classes
        const marks = await Marks.find({ classId: { $in: classIds } })
            .populate('studentId', 'name email rollNumber section')
            .populate('classId', 'className subject')
            .sort({ date: -1 });

        res.json(marks);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get marks summary statistics
// @route   GET /api/marks/stats/summary
// @access  Private/Admin
exports.getMarksSummary = async (req, res) => {
    try {
        const { classId, studentId } = req.query;

        let query = {};
        if (classId) query.classId = classId;
        if (studentId) query.studentId = studentId;

        const stats = await Marks.aggregate([
            { $match: query },
            {
                $group: {
                    _id: '$examType',
                    avgMarks: { $avg: '$obtainedMarks' },
                    maxMarks: { $max: '$obtainedMarks' },
                    minMarks: { $min: '$obtainedMarks' },
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
