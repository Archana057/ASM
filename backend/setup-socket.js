// Run this file with: node setup-socket.js
// This creates the socket directory and files

const fs = require('fs');
const path = require('path');

const socketDir = path.join(__dirname, 'socket');

// Create socket directory
if (!fs.existsSync(socketDir)) {
    fs.mkdirSync(socketDir, { recursive: true });
    console.log('Created socket directory');
}

// socketAuth.js content
const socketAuthContent = `const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Socket.IO authentication middleware
 * Validates JWT token from handshake and attaches user to socket
 */
const socketAuth = async (socket, next) => {
    try {
        // Get token from handshake auth or query
        const token = socket.handshake.auth?.token || socket.handshake.query?.token;

        if (!token) {
            return next(new Error('Authentication error: No token provided'));
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');

        // Get user from database
        const user = await User.findById(decoded.id).select('-password');

        if (!user) {
            return next(new Error('Authentication error: User not found'));
        }

        if (!user.isActive) {
            return next(new Error('Authentication error: User account is inactive'));
        }

        // Attach user to socket
        socket.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            rollNumber: user.rollNumber
        };

        console.log(\`🔐 Socket authenticated: \${user.name} (\${user.role})\`);
        next();
    } catch (error) {
        console.error('Socket auth error:', error.message);
        next(new Error('Authentication error: Invalid token'));
    }
};

module.exports = socketAuth;
`;

// socketHandler.js content
const socketHandlerContent = `const socketAuth = require('./socketAuth');

// Store connected users for quick lookup
const connectedUsers = new Map();

/**
 * Initialize Socket.IO with authentication and event handlers
 * @param {Server} io - Socket.IO server instance
 */
const initializeSocket = (io) => {
    // Apply authentication middleware
    io.use(socketAuth);

    io.on('connection', (socket) => {
        const user = socket.user;
        console.log(\`⚡ User connected: \${user.name} (\${user.role}) - Socket: \${socket.id}\`);

        // Store user connection
        connectedUsers.set(user.id, {
            socketId: socket.id,
            user: user
        });

        // Join role-based room
        socket.join(\`role:\${user.role.toLowerCase()}\`);
        
        // Join personal room for direct notifications
        socket.join(\`user:\${user.id}\`);

        // Join department room if applicable (for students and faculty)
        if (user.department) {
            socket.join(\`department:\${user.department}\`);
        }

        // Emit connection success
        socket.emit('connected', {
            message: 'Successfully connected to real-time server',
            userId: user.id,
            role: user.role
        });

        // Handle joining class rooms (for attendance updates)
        socket.on('join:class', (classId) => {
            socket.join(\`class:\${classId}\`);
            console.log(\`📚 \${user.name} joined class room: \${classId}\`);
        });

        // Handle leaving class rooms
        socket.on('leave:class', (classId) => {
            socket.leave(\`class:\${classId}\`);
            console.log(\`📚 \${user.name} left class room: \${classId}\`);
        });

        // Handle joining multiple class rooms at once
        socket.on('join:classes', (classIds) => {
            if (Array.isArray(classIds)) {
                classIds.forEach(classId => {
                    socket.join(\`class:\${classId}\`);
                });
                console.log(\`📚 \${user.name} joined \${classIds.length} class rooms\`);
            }
        });

        // Handle disconnection
        socket.on('disconnect', (reason) => {
            console.log(\`👋 User disconnected: \${user.name} (\${reason})\`);
            connectedUsers.delete(user.id);
        });

        // Handle errors
        socket.on('error', (error) => {
            console.error(\`Socket error for \${user.name}:\`, error);
        });
    });

    console.log('🔌 Socket.IO initialized with authentication');
};

/**
 * Emit event to specific user
 * @param {Server} io - Socket.IO instance
 * @param {string} userId - Target user ID
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToUser = (io, userId, event, data) => {
    io.to(\`user:\${userId}\`).emit(event, data);
};

/**
 * Emit event to all users with specific role
 * @param {Server} io - Socket.IO instance
 * @param {string} role - Role name (admin, faculty, student)
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToRole = (io, role, event, data) => {
    io.to(\`role:\${role.toLowerCase()}\`).emit(event, data);
};

/**
 * Emit event to specific class room
 * @param {Server} io - Socket.IO instance
 * @param {string} classId - Class ID
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToClass = (io, classId, event, data) => {
    io.to(\`class:\${classId}\`).emit(event, data);
};

/**
 * Emit event to specific department
 * @param {Server} io - Socket.IO instance
 * @param {string} department - Department name
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToDepartment = (io, department, event, data) => {
    io.to(\`department:\${department}\`).emit(event, data);
};

/**
 * Broadcast event to all connected users
 * @param {Server} io - Socket.IO instance
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const broadcast = (io, event, data) => {
    io.emit(event, data);
};

/**
 * Get online users count by role
 * @returns {object} - Count of online users by role
 */
const getOnlineStats = () => {
    const stats = { admin: 0, faculty: 0, student: 0, total: 0 };
    
    connectedUsers.forEach(({ user }) => {
        const role = user.role.toLowerCase();
        if (stats[role] !== undefined) {
            stats[role]++;
        }
        stats.total++;
    });
    
    return stats;
};

/**
 * Check if user is online
 * @param {string} userId - User ID
 * @returns {boolean}
 */
const isUserOnline = (userId) => {
    return connectedUsers.has(userId);
};

module.exports = {
    initializeSocket,
    emitToUser,
    emitToRole,
    emitToClass,
    emitToDepartment,
    broadcast,
    getOnlineStats,
    isUserOnline,
    connectedUsers
};
`;

// Write files
fs.writeFileSync(path.join(socketDir, 'socketAuth.js'), socketAuthContent);
console.log('Created socket/socketAuth.js');

fs.writeFileSync(path.join(socketDir, 'socketHandler.js'), socketHandlerContent);
console.log('Created socket/socketHandler.js');

console.log('\\n✅ Socket setup complete! You can delete this file now.');
