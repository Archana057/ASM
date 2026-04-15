const authService = require('../services/authService');
const User = require('../models/User');
const { emitRoleNotification, emitUserCreated } = require('../socket/socketEmitter');

const setTokenCookie = (res, token) => {
    res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV !== 'development',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
};

exports.registerUser = async (req, res) => {
    try {
        const { user, token } = await authService.registerUser(req.body);
        setTokenCookie(res, token);
        
        // Emit notification to admin and faculty about new user registration
        try {
            const roleMessage = user.role === 'Student' 
                ? `New ${user.department} student "${user.name}" has registered` 
                : `New ${user.role} "${user.name}" has registered`;
            
            emitRoleNotification(req, {
                role: 'admin',
                title: `New ${user.role} Registration`,
                message: roleMessage,
                type: 'user_registration'
            });
            
            if (user.role === 'Student') {
                emitRoleNotification(req, {
                    role: 'faculty',
                    title: 'New Student Registration',
                    message: roleMessage,
                    type: 'user_registration'
                });
            }
            
            emitUserCreated(req, {
                userId: user._id.toString(),
                name: user.name,
                role: user.role,
                department: user.department
            });
        } catch (socketErr) {
            console.error('Socket emit error during registration:', socketErr.message);
        }
        
        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            collegeId: user.rollNumber,
            token
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const { user, token } = await authService.loginUser(email, password);
        setTokenCookie(res, token);
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            collegeId: user.rollNumber,
            token
        });
    } catch (error) {
        res.status(401).json({ message: error.message });
    }
};

exports.logoutUser = (req, res) => {
    res.cookie('token', '', {
        httpOnly: true,
        expires: new Date(0)
    });
    res.json({ message: 'Logged out successfully' });
};

exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (user) {
            const userData = user.toObject();
            userData.collegeId = user.rollNumber;
            res.json(userData);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const user = await authService.updateProfile(req.user.id, req.body);
        res.json(user);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
