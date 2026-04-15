const Class = require('../models/Class');
const User = require('../models/User');
const { emitClassCreated, emitClassUpdated, emitClassDeleted, emitEnrollmentCreated } = require('../socket/socketEmitter');

// @desc    Create a new class
// @route   POST /api/classes
// @access  Private/Admin
exports.createClass = async (req, res) => {
    try {
        const { className, subject, department, semester, facultyId, students, subjects } = req.body;
        
        const newClass = await Class.create({
            className,
            subject,
            department,
            semester,
            facultyId: facultyId || (req.user.role === 'Faculty' ? req.user.id : null),
            students,
            subjects
        });

        // Auto-enroll all students from the same department
        if (department) {
            const departmentStudents = await User.find({ 
                role: 'Student',
                department: department
            });
            
            if (departmentStudents.length > 0) {
                const studentIds = departmentStudents.map(s => s._id);
                await Class.findByIdAndUpdate(
                    newClass._id,
                    { $push: { students: { $each: studentIds } } },
                    { new: true }
                );
            }
        }

        // Get faculty name for socket emission
        let facultyName = null;
        if (newClass.facultyId) {
            const faculty = await User.findById(newClass.facultyId).select('name');
            facultyName = faculty?.name;
        }

        // Emit real-time event
        try {
            emitClassCreated(req, {
                classId: newClass._id.toString(),
                className: newClass.className,
                department: newClass.department,
                facultyId: newClass.facultyId?.toString(),
                facultyName
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        res.status(201).json(newClass);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get all classes for current user (Admin gets all, Faculty gets their own)
// @route   GET /api/classes
// @access  Private
exports.getClasses = async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'Faculty') {
            query.facultyId = req.user.id;
        } else if (req.user.role === 'Student') {
            if (req.query.all === 'true') {
                query.department = req.user.department;
            } else {
                query.students = req.user.id;
            }
        }

        const classes = await Class.find(query).populate('facultyId', 'name email').populate('students', 'name rollNumber');
        res.json(classes);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Update a class
// @route   PUT /api/classes/:id
// @access  Private/Admin/Faculty
exports.updateClass = async (req, res) => {
    try {
        const currentClass = await Class.findById(req.params.id);
        
        if (!currentClass) {
            return res.status(404).json({ message: 'Class not found' });
        }

        if (req.user.role === 'Faculty' && currentClass.facultyId?.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized to update this class' });
        }

        const updatedClass = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true });

        // Emit real-time event
        try {
            emitClassUpdated(req, {
                classId: updatedClass._id.toString(),
                className: updatedClass.className,
                changes: req.body
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        res.json(updatedClass);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Delete a class
// @route   DELETE /api/classes/:id
// @access  Private/Admin
exports.deleteClass = async (req, res) => {
    try {
        const currentClass = await Class.findById(req.params.id);
        
        if (!currentClass) {
            return res.status(404).json({ message: 'Class not found' });
        }

        if (req.user.role !== 'Admin' && currentClass.facultyId?.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized to delete this class' });
        }

        const deletedClassName = currentClass.className;
        const deletedDepartment = currentClass.department;

        await Class.findByIdAndDelete(req.params.id);

        // Emit real-time event
        try {
            emitClassDeleted(req, {
                classId: req.params.id,
                className: deletedClassName,
                department: deletedDepartment
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        res.json({ message: 'Class removed successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
// @desc    Get all students for a specific class
// @route   GET /api/classes/:id/students
// @access  Private
exports.getClassStudents = async (req, res) => {
    try {
        const cls = await Class.findById(req.params.id).populate('students', 'name email collegeId department year section');
        if (!cls) {
            return res.status(404).json({ message: 'Class not found' });
        }
        res.json(cls.students);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Enroll student in a class
// @route   POST /api/classes/:id/enroll
// @access  Private/Student

exports.enrollStudent = async (req, res) => {
    try {
        const cls = await Class.findById(req.params.id).populate('facultyId', 'name');
        if (!cls) {
            return res.status(404).json({ message: 'Class not found' });
        }

        if (cls.department !== req.user.department) {
            return res.status(403).json({ message: 'Can only enroll in classes within your department' });
        }

        if (cls.students.includes(req.user.id)) {
            return res.status(400).json({ message: 'Already enrolled in this class' });
        }

        cls.students.push(req.user.id);
        await cls.save();

        // Emit real-time event
        try {
            emitEnrollmentCreated(req, {
                studentId: req.user.id,
                studentName: req.user.name,
                classId: cls._id.toString(),
                className: cls.className,
                facultyId: cls.facultyId?._id?.toString()
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        res.json({ message: 'Enrolled successfully', class: cls });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get classes by faculty ID
// @route   GET /api/classes/faculty/:facultyId
// @access  Private
exports.getClassesByFaculty = async (req, res) => {
    try {
        const classes = await Class.find({ facultyId: req.params.facultyId }).populate('facultyId', 'name email');
        res.json(classes);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get classes for current faculty
// @route   GET /api/classes/faculty/my-classes
// @access  Private/Faculty
exports.getMyFacultyClasses = async (req, res) => {
    try {
        const classes = await Class.find({ facultyId: req.user._id }).populate('facultyId', 'name email');
        res.json(classes);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get classes by department
// @route   GET /api/classes/department/:dept
// @access  Private
exports.getClassesByDepartment = async (req, res) => {
    try {
        const classes = await Class.find({ 
            department: { $regex: new RegExp('^' + req.params.dept + '$', 'i') } 
        }).populate('facultyId', 'name email');
        res.json(classes);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
