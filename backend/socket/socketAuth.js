const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Socket.IO authentication middleware
 * Validates JWT token from handshake and attaches user to socket
 */
const socketAuth = async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token || socket.handshake.query?.token;

        if (!token) {
            return next(new Error('Authentication error: No token provided'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
        const user = await User.findById(decoded.id).select('-password');

        if (!user) {
            return next(new Error('Authentication error: User not found'));
        }

        if (!user.isActive) {
            return next(new Error('Authentication error: User account is inactive'));
        }

        socket.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            rollNumber: user.rollNumber
        };

        console.log(`🔐 Socket authenticated: ${user.name} (${user.role})`);
        next();
    } catch (error) {
        console.error('Socket auth error:', error.message);
        next(new Error('Authentication error: Invalid token'));
    }
};

module.exports = socketAuth;
