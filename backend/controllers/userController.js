const User = require('../models/User');
const { emitUserCreated, emitUserUpdated, emitUserDeleted } = require('../socket/socketEmitter');

// @desc    Get all users (filtered by role optional)
// @route   GET /api/users
// @access  Private/Admin
exports.getUsers = async (req, res) => {
    try {
        const { role } = req.query;
        let query = {};
        if (role) query.role = role;

        const users = await User.find(query).select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private/Admin/Faculty
exports.getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Create new user
// @route   POST /api/users
// @access  Private/Admin
exports.createUser = async (req, res) => {
    try {
        const { name, email, password, role, department, collegeId, year, section, position } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role,
            department,
            collegeId,
            year,
            section,
            position
        });

        try {
            emitUserCreated(req, {
                userId: user._id.toString(),
                name: user.name,
                role: user.role,
                department: user.department
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            position: user.position
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user) {
            const deletedUserInfo = { userId: user._id.toString(), name: user.name, role: user.role };

            await User.findByIdAndDelete(req.params.id);

            try {
                emitUserDeleted(req, deletedUserInfo);
            } catch (socketErr) {
                console.error('Socket emit error:', socketErr.message);
            }

            res.json({ message: 'User removed' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
exports.updateUser = async (req, res) => {
    try {
        if (req.user.role !== 'Admin' && req.user.id !== req.params.id) {
            return res.status(403).json({ message: 'Not authorized to update this profile' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { name, email, rollNumber, collegeId, department, year, section, position } = req.body;
        const changes = {};

        if (name) { user.name = name; changes.name = name; }
        if (email) { user.email = email; changes.email = email; }
        if (rollNumber || collegeId) { user.rollNumber = rollNumber || collegeId; changes.rollNumber = rollNumber || collegeId; }
        if (department) { user.department = department; changes.department = department; }
        if (year) { user.year = year; changes.year = year; }
        if (section) { user.section = section; changes.section = section; }
        if (position) { user.position = position; changes.position = position; }

        const updatedUser = await user.save();

        try {
            emitUserUpdated(req, {
                userId: updatedUser._id.toString(),
                name: updatedUser.name,
                changes
            });
        } catch (socketErr) {
            console.error('Socket emit error:', socketErr.message);
        }

        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
            department: updatedUser.department,
            collegeId: updatedUser.rollNumber,
            year: updatedUser.year,
            section: updatedUser.section,
            position: updatedUser.position
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Update current user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateMe = async (req, res) => {
    try {
        const { name, email, password, department, year, section, collegeId, position } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (name) user.name = name;
        if (email) user.email = email;
        if (password) user.password = password;
        if (department) user.department = department;
        if (year) user.year = year;
        if (section) user.section = section;
        if (position) user.position = position;
        if (collegeId || req.body.rollNumber) user.rollNumber = collegeId || req.body.rollNumber;

        const updatedUser = await user.save();
        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
            department: updatedUser.department,
            collegeId: updatedUser.rollNumber,
            year: updatedUser.year,
            section: updatedUser.section,
            position: updatedUser.position
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get all students only
// @route   GET /api/users/students
// @access  Private/Admin/Faculty
exports.getStudents = async (req, res) => {
    try {
        const students = await User.find({ role: 'Student' })
            .select('-password')
            .sort({ name: 1 });

        res.json(students);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};