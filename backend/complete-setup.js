/**
 * Complete Setup Script for Real-Time Features
 * Run this with: node complete-setup.js
 * 
 * This script creates all necessary socket files and updates controllers
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Complete Socket.IO Setup...\n');

// =====================================================
// 1. CREATE SOCKET DIRECTORY
// =====================================================
const socketDir = path.join(__dirname, 'socket');
if (!fs.existsSync(socketDir)) {
    fs.mkdirSync(socketDir, { recursive: true });
    console.log('✅ Created socket/ directory');
} else {
    console.log('ℹ️  socket/ directory already exists');
}

// =====================================================
// 2. CREATE socketAuth.js
// =====================================================
const socketAuthContent = `const jwt = require('jsonwebtoken');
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

        console.log(\`🔐 Socket authenticated: \${user.name} (\${user.role})\`);
        next();
    } catch (error) {
        console.error('Socket auth error:', error.message);
        next(new Error('Authentication error: Invalid token'));
    }
};

module.exports = socketAuth;
`;

fs.writeFileSync(path.join(socketDir, 'socketAuth.js'), socketAuthContent);
console.log('✅ Created socket/socketAuth.js');

// =====================================================
// 3. CREATE socketHandler.js
// =====================================================
const socketHandlerContent = `const socketAuth = require('./socketAuth');

const connectedUsers = new Map();

const initializeSocket = (io) => {
    io.use(socketAuth);

    io.on('connection', (socket) => {
        const user = socket.user;
        console.log(\`⚡ User connected: \${user.name} (\${user.role}) - Socket: \${socket.id}\`);

        connectedUsers.set(user.id, { socketId: socket.id, user });

        // Join role-based room
        socket.join(\`role:\${user.role.toLowerCase()}\`);
        
        // Join personal room
        socket.join(\`user:\${user.id}\`);

        // Join department room
        if (user.department) {
            socket.join(\`department:\${user.department}\`);
        }

        socket.emit('connected', {
            message: 'Successfully connected to real-time server',
            userId: user.id,
            role: user.role
        });

        // Class room handlers
        socket.on('join:class', (classId) => {
            socket.join(\`class:\${classId}\`);
            console.log(\`📚 \${user.name} joined class room: \${classId}\`);
        });

        socket.on('leave:class', (classId) => {
            socket.leave(\`class:\${classId}\`);
            console.log(\`📚 \${user.name} left class room: \${classId}\`);
        });

        socket.on('join:classes', (classIds) => {
            if (Array.isArray(classIds)) {
                classIds.forEach(classId => socket.join(\`class:\${classId}\`));
                console.log(\`📚 \${user.name} joined \${classIds.length} class rooms\`);
            }
        });

        socket.on('disconnect', (reason) => {
            console.log(\`👋 User disconnected: \${user.name} (\${reason})\`);
            connectedUsers.delete(user.id);
        });
    });

    console.log('🔌 Socket.IO initialized with authentication');
};

const emitToUser = (io, userId, event, data) => {
    io.to(\`user:\${userId}\`).emit(event, data);
};

const emitToRole = (io, role, event, data) => {
    io.to(\`role:\${role.toLowerCase()}\`).emit(event, data);
};

const emitToClass = (io, classId, event, data) => {
    io.to(\`class:\${classId}\`).emit(event, data);
};

const emitToDepartment = (io, department, event, data) => {
    io.to(\`department:\${department}\`).emit(event, data);
};

const broadcast = (io, event, data) => {
    io.emit(event, data);
};

const getOnlineStats = () => {
    const stats = { admin: 0, faculty: 0, student: 0, total: 0 };
    connectedUsers.forEach(({ user }) => {
        const role = user.role.toLowerCase();
        if (stats[role] !== undefined) stats[role]++;
        stats.total++;
    });
    return stats;
};

const isUserOnline = (userId) => connectedUsers.has(userId);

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

fs.writeFileSync(path.join(socketDir, 'socketHandler.js'), socketHandlerContent);
console.log('✅ Created socket/socketHandler.js');

// =====================================================
// 4. CREATE socketEmitter.js
// =====================================================
const socketEmitterContent = `/**
 * Socket Event Emitter Utility
 * Use these functions in controllers to emit real-time events
 */

const {
    emitToUser,
    emitToRole,
    emitToClass,
    emitToDepartment,
    broadcast
} = require('./socketHandler');

const getIO = (req) => req.app.get('io');

// ==================== ATTENDANCE EVENTS ====================

const emitAttendanceMarked = (req, data) => {
    const io = getIO(req);
    const { classId, studentId, studentName, status, subject, markedBy } = data;
    
    const eventData = {
        type: 'attendance:marked',
        classId, studentId, studentName, status, subject, markedBy,
        timestamp: new Date().toISOString()
    };

    emitToUser(io, studentId, 'attendance:marked', eventData);
    emitToClass(io, classId, 'attendance:updated', eventData);
    emitToRole(io, 'admin', 'attendance:new', eventData);
};

const emitBulkAttendanceMarked = (req, data) => {
    const io = getIO(req);
    const { classId, className, records, markedBy } = data;
    
    const eventData = {
        type: 'attendance:bulk',
        classId, className, count: records.length, markedBy,
        timestamp: new Date().toISOString()
    };

    records.forEach(record => {
        emitToUser(io, record.studentId, 'attendance:marked', {
            ...eventData, status: record.status, studentId: record.studentId
        });
    });
    
    emitToClass(io, classId, 'attendance:bulk-updated', eventData);
    emitToRole(io, 'admin', 'attendance:bulk-new', eventData);
};

// ==================== ENROLLMENT EVENTS ====================

const emitEnrollmentCreated = (req, data) => {
    const io = getIO(req);
    const { studentId, studentName, classId, className, facultyId } = data;
    
    const eventData = {
        type: 'enrollment:created',
        studentId, studentName, classId, className,
        timestamp: new Date().toISOString()
    };

    if (facultyId) emitToUser(io, facultyId, 'enrollment:new-student', eventData);
    emitToRole(io, 'faculty', 'enrollment:updated', eventData);
    emitToRole(io, 'admin', 'enrollment:new', eventData);
    emitToClass(io, classId, 'class:student-enrolled', eventData);
};

const emitEnrollmentRemoved = (req, data) => {
    const io = getIO(req);
    const { studentId, studentName, classId, className, facultyId } = data;
    
    const eventData = {
        type: 'enrollment:removed',
        studentId, studentName, classId, className,
        timestamp: new Date().toISOString()
    };

    if (facultyId) emitToUser(io, facultyId, 'enrollment:student-left', eventData);
    emitToRole(io, 'admin', 'enrollment:removed', eventData);
    emitToClass(io, classId, 'class:student-unenrolled', eventData);
};

// ==================== REQUEST EVENTS ====================

const emitRequestCreated = (req, data) => {
    const io = getIO(req);
    const { requestId, studentId, studentName, type, subject, department } = data;
    
    const eventData = {
        type: 'request:created',
        requestId, studentId, studentName, requestType: type, subject, department,
        timestamp: new Date().toISOString()
    };

    emitToRole(io, 'faculty', 'request:new', eventData);
    emitToRole(io, 'admin', 'request:new', eventData);
};

const emitRequestUpdated = (req, data) => {
    const io = getIO(req);
    const { requestId, studentId, status, reviewedBy, reviewerNotes, type } = data;
    
    const eventData = {
        type: 'request:updated',
        requestId, status, reviewedBy, reviewerNotes, requestType: type,
        timestamp: new Date().toISOString()
    };

    emitToUser(io, studentId, 'request:status-changed', eventData);
    emitToRole(io, 'admin', 'request:status-changed', eventData);
};

// ==================== CLASS EVENTS ====================

const emitClassCreated = (req, data) => {
    const io = getIO(req);
    const { classId, className, department, facultyId, facultyName } = data;
    
    const eventData = {
        type: 'class:created',
        classId, className, department, facultyId, facultyName,
        timestamp: new Date().toISOString()
    };

    if (facultyId) emitToUser(io, facultyId, 'class:assigned', eventData);
    emitToDepartment(io, department, 'class:new-available', eventData);
    emitToRole(io, 'faculty', 'class:new', eventData);
    emitToRole(io, 'admin', 'class:created', eventData);
};

const emitClassUpdated = (req, data) => {
    const io = getIO(req);
    const { classId, className, changes } = data;
    
    const eventData = {
        type: 'class:updated',
        classId, className, changes,
        timestamp: new Date().toISOString()
    };

    emitToClass(io, classId, 'class:details-updated', eventData);
    emitToRole(io, 'admin', 'class:updated', eventData);
};

const emitClassDeleted = (req, data) => {
    const io = getIO(req);
    const { classId, className, department } = data;
    
    const eventData = {
        type: 'class:deleted',
        classId, className,
        timestamp: new Date().toISOString()
    };

    emitToClass(io, classId, 'class:removed', eventData);
    emitToDepartment(io, department, 'class:removed', eventData);
    emitToRole(io, 'admin', 'class:deleted', eventData);
};

// ==================== USER EVENTS ====================

const emitUserCreated = (req, data) => {
    const io = getIO(req);
    const { userId, name, role, department } = data;
    
    emitToRole(io, 'admin', 'user:new', {
        type: 'user:created', userId, name, role, department,
        timestamp: new Date().toISOString()
    });
};

const emitUserUpdated = (req, data) => {
    const io = getIO(req);
    const { userId, name, changes } = data;
    
    const eventData = {
        type: 'user:updated', userId, name, changes,
        timestamp: new Date().toISOString()
    };

    emitToUser(io, userId, 'profile:updated', eventData);
    emitToRole(io, 'admin', 'user:updated', eventData);
};

const emitUserDeleted = (req, data) => {
    const io = getIO(req);
    const { userId, name, role } = data;
    
    emitToRole(io, 'admin', 'user:deleted', {
        type: 'user:deleted', userId, name, role,
        timestamp: new Date().toISOString()
    });
};

// ==================== NOTIFICATION EVENTS ====================

const emitNotification = (req, data) => {
    const io = getIO(req);
    const { userId, title, message, type } = data;
    
    emitToUser(io, userId, 'notification:new', {
        type: 'notification:new', title, message, notificationType: type,
        timestamp: new Date().toISOString()
    });
};

const emitRoleNotification = (req, data) => {
    const io = getIO(req);
    const { role, title, message, type } = data;
    
    emitToRole(io, role, 'notification:new', {
        type: 'notification:new', title, message, notificationType: type,
        timestamp: new Date().toISOString()
    });
};

const emitBroadcastNotification = (req, data) => {
    const io = getIO(req);
    const { title, message, type } = data;
    
    broadcast(io, 'notification:new', {
        type: 'notification:broadcast', title, message, notificationType: type,
        timestamp: new Date().toISOString()
    });
};

const emitAnalyticsUpdate = (req, data) => {
    const io = getIO(req);
    emitToRole(io, 'admin', 'analytics:updated', {
        type: 'analytics:updated', ...data,
        timestamp: new Date().toISOString()
    });
};

module.exports = {
    getIO,
    emitAttendanceMarked,
    emitBulkAttendanceMarked,
    emitEnrollmentCreated,
    emitEnrollmentRemoved,
    emitRequestCreated,
    emitRequestUpdated,
    emitClassCreated,
    emitClassUpdated,
    emitClassDeleted,
    emitUserCreated,
    emitUserUpdated,
    emitUserDeleted,
    emitNotification,
    emitRoleNotification,
    emitBroadcastNotification,
    emitAnalyticsUpdate
};
`;

fs.writeFileSync(path.join(socketDir, 'socketEmitter.js'), socketEmitterContent);
console.log('✅ Created socket/socketEmitter.js');

// =====================================================
// 5. CREATE index.js (barrel export)
// =====================================================
const indexContent = `module.exports = {
    ...require('./socketHandler'),
    ...require('./socketEmitter')
};
`;

fs.writeFileSync(path.join(socketDir, 'index.js'), indexContent);
console.log('✅ Created socket/index.js');

console.log('\\n✅ Socket.IO setup complete!');
console.log('\\n📌 Next steps:');
console.log('   1. Run: npm install socket.io');
console.log('   2. Run: npm install (in frontend) to get socket.io-client');
console.log('   3. Start your server: npm run dev');
console.log('\\n🗑️  You can delete setup-*.js files after running them.');
