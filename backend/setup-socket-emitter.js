// Run this file with: node setup-socket-emitter.js
// This creates the socket emitter utility

const fs = require('fs');
const path = require('path');

const socketDir = path.join(__dirname, 'socket');

// Create socket directory if not exists
if (!fs.existsSync(socketDir)) {
    fs.mkdirSync(socketDir, { recursive: true });
}

// socketEmitter.js content - utility for controllers to emit events
const socketEmitterContent = `/**
 * Socket Event Emitter Utility
 * Provides easy-to-use functions for emitting real-time events from controllers
 */

const {
    emitToUser,
    emitToRole,
    emitToClass,
    emitToDepartment,
    broadcast
} = require('./socketHandler');

/**
 * Get IO instance from Express app
 * @param {object} req - Express request object
 * @returns {Server} Socket.IO instance
 */
const getIO = (req) => {
    return req.app.get('io');
};

// ==================== ATTENDANCE EVENTS ====================

/**
 * Emit when attendance is marked
 */
const emitAttendanceMarked = (req, data) => {
    const io = getIO(req);
    const { classId, studentId, studentName, status, subject, markedBy } = data;
    
    const eventData = {
        type: 'attendance:marked',
        classId,
        studentId,
        studentName,
        status,
        subject,
        markedBy,
        timestamp: new Date().toISOString()
    };

    // Notify the student
    emitToUser(io, studentId, 'attendance:marked', eventData);
    
    // Notify all students in the class
    emitToClass(io, classId, 'attendance:updated', eventData);
    
    // Notify admins for analytics
    emitToRole(io, 'admin', 'attendance:new', eventData);
    
    console.log(\`📢 Emitted attendance:marked for \${studentName}\`);
};

/**
 * Emit when bulk attendance is marked
 */
const emitBulkAttendanceMarked = (req, data) => {
    const io = getIO(req);
    const { classId, className, records, markedBy } = data;
    
    const eventData = {
        type: 'attendance:bulk',
        classId,
        className,
        count: records.length,
        markedBy,
        timestamp: new Date().toISOString()
    };

    // Notify each student individually
    records.forEach(record => {
        emitToUser(io, record.studentId, 'attendance:marked', {
            ...eventData,
            status: record.status,
            studentId: record.studentId
        });
    });
    
    // Notify the class
    emitToClass(io, classId, 'attendance:bulk-updated', eventData);
    
    // Notify admins
    emitToRole(io, 'admin', 'attendance:bulk-new', eventData);
    
    console.log(\`📢 Emitted bulk attendance for \${records.length} students\`);
};

// ==================== ENROLLMENT EVENTS ====================

/**
 * Emit when student enrolls in a class
 */
const emitEnrollmentCreated = (req, data) => {
    const io = getIO(req);
    const { studentId, studentName, classId, className, facultyId } = data;
    
    const eventData = {
        type: 'enrollment:created',
        studentId,
        studentName,
        classId,
        className,
        timestamp: new Date().toISOString()
    };

    // Notify the faculty of the class
    if (facultyId) {
        emitToUser(io, facultyId, 'enrollment:new-student', eventData);
    }
    
    // Notify all faculty
    emitToRole(io, 'faculty', 'enrollment:updated', eventData);
    
    // Notify admins
    emitToRole(io, 'admin', 'enrollment:new', eventData);
    
    // Update the class room
    emitToClass(io, classId, 'class:student-enrolled', eventData);
    
    console.log(\`📢 Emitted enrollment:created for \${studentName} in \${className}\`);
};

/**
 * Emit when student unenrolls from a class
 */
const emitEnrollmentRemoved = (req, data) => {
    const io = getIO(req);
    const { studentId, studentName, classId, className, facultyId } = data;
    
    const eventData = {
        type: 'enrollment:removed',
        studentId,
        studentName,
        classId,
        className,
        timestamp: new Date().toISOString()
    };

    // Notify the faculty
    if (facultyId) {
        emitToUser(io, facultyId, 'enrollment:student-left', eventData);
    }
    
    // Notify admins
    emitToRole(io, 'admin', 'enrollment:removed', eventData);
    
    // Update the class room
    emitToClass(io, classId, 'class:student-unenrolled', eventData);
    
    console.log(\`📢 Emitted enrollment:removed for \${studentName}\`);
};

// ==================== REQUEST EVENTS ====================

/**
 * Emit when student creates a new request
 */
const emitRequestCreated = (req, data) => {
    const io = getIO(req);
    const { requestId, studentId, studentName, type, subject, department } = data;
    
    const eventData = {
        type: 'request:created',
        requestId,
        studentId,
        studentName,
        requestType: type,
        subject,
        department,
        timestamp: new Date().toISOString()
    };

    // Notify faculty (especially those in the same department)
    emitToRole(io, 'faculty', 'request:new', eventData);
    
    // Notify admins
    emitToRole(io, 'admin', 'request:new', eventData);
    
    console.log(\`📢 Emitted request:created by \${studentName}\`);
};

/**
 * Emit when request status is updated (approved/rejected)
 */
const emitRequestUpdated = (req, data) => {
    const io = getIO(req);
    const { requestId, studentId, status, reviewedBy, reviewerNotes, type } = data;
    
    const eventData = {
        type: 'request:updated',
        requestId,
        status,
        reviewedBy,
        reviewerNotes,
        requestType: type,
        timestamp: new Date().toISOString()
    };

    // Notify the student who made the request
    emitToUser(io, studentId, 'request:status-changed', eventData);
    
    // Notify admins for logs
    emitToRole(io, 'admin', 'request:status-changed', eventData);
    
    console.log(\`📢 Emitted request:updated - \${status}\`);
};

// ==================== CLASS EVENTS ====================

/**
 * Emit when a new class is created
 */
const emitClassCreated = (req, data) => {
    const io = getIO(req);
    const { classId, className, department, facultyId, facultyName } = data;
    
    const eventData = {
        type: 'class:created',
        classId,
        className,
        department,
        facultyId,
        facultyName,
        timestamp: new Date().toISOString()
    };

    // Notify the assigned faculty
    if (facultyId) {
        emitToUser(io, facultyId, 'class:assigned', eventData);
    }
    
    // Notify students in that department
    emitToDepartment(io, department, 'class:new-available', eventData);
    
    // Notify all faculty
    emitToRole(io, 'faculty', 'class:new', eventData);
    
    // Notify all admins
    emitToRole(io, 'admin', 'class:created', eventData);
    
    console.log(\`📢 Emitted class:created - \${className}\`);
};

/**
 * Emit when a class is updated
 */
const emitClassUpdated = (req, data) => {
    const io = getIO(req);
    const { classId, className, changes } = data;
    
    const eventData = {
        type: 'class:updated',
        classId,
        className,
        changes,
        timestamp: new Date().toISOString()
    };

    // Notify everyone in the class
    emitToClass(io, classId, 'class:details-updated', eventData);
    
    // Notify admins
    emitToRole(io, 'admin', 'class:updated', eventData);
    
    console.log(\`📢 Emitted class:updated - \${className}\`);
};

/**
 * Emit when a class is deleted
 */
const emitClassDeleted = (req, data) => {
    const io = getIO(req);
    const { classId, className, department } = data;
    
    const eventData = {
        type: 'class:deleted',
        classId,
        className,
        timestamp: new Date().toISOString()
    };

    // Notify everyone in the class
    emitToClass(io, classId, 'class:removed', eventData);
    
    // Notify department
    emitToDepartment(io, department, 'class:removed', eventData);
    
    // Notify all admins
    emitToRole(io, 'admin', 'class:deleted', eventData);
    
    console.log(\`📢 Emitted class:deleted - \${className}\`);
};

// ==================== USER EVENTS ====================

/**
 * Emit when a new user is created
 */
const emitUserCreated = (req, data) => {
    const io = getIO(req);
    const { userId, name, role, department } = data;
    
    const eventData = {
        type: 'user:created',
        userId,
        name,
        role,
        department,
        timestamp: new Date().toISOString()
    };

    // Notify all admins
    emitToRole(io, 'admin', 'user:new', eventData);
    
    console.log(\`📢 Emitted user:created - \${name} (\${role})\`);
};

/**
 * Emit when a user is updated
 */
const emitUserUpdated = (req, data) => {
    const io = getIO(req);
    const { userId, name, changes } = data;
    
    const eventData = {
        type: 'user:updated',
        userId,
        name,
        changes,
        timestamp: new Date().toISOString()
    };

    // Notify the user themselves
    emitToUser(io, userId, 'profile:updated', eventData);
    
    // Notify all admins
    emitToRole(io, 'admin', 'user:updated', eventData);
    
    console.log(\`📢 Emitted user:updated - \${name}\`);
};

/**
 * Emit when a user is deleted
 */
const emitUserDeleted = (req, data) => {
    const io = getIO(req);
    const { userId, name, role } = data;
    
    const eventData = {
        type: 'user:deleted',
        userId,
        name,
        role,
        timestamp: new Date().toISOString()
    };

    // Notify all admins
    emitToRole(io, 'admin', 'user:deleted', eventData);
    
    console.log(\`📢 Emitted user:deleted - \${name}\`);
};

// ==================== NOTIFICATION EVENTS ====================

/**
 * Emit real-time notification to a user
 */
const emitNotification = (req, data) => {
    const io = getIO(req);
    const { userId, title, message, type } = data;
    
    const eventData = {
        type: 'notification:new',
        title,
        message,
        notificationType: type,
        timestamp: new Date().toISOString()
    };

    emitToUser(io, userId, 'notification:new', eventData);
    
    console.log(\`📢 Emitted notification to user \${userId}\`);
};

/**
 * Emit notification to all users with specific role
 */
const emitRoleNotification = (req, data) => {
    const io = getIO(req);
    const { role, title, message, type } = data;
    
    const eventData = {
        type: 'notification:new',
        title,
        message,
        notificationType: type,
        timestamp: new Date().toISOString()
    };

    emitToRole(io, role, 'notification:new', eventData);
    
    console.log(\`📢 Emitted notification to all \${role}s\`);
};

/**
 * Broadcast notification to everyone
 */
const emitBroadcastNotification = (req, data) => {
    const io = getIO(req);
    const { title, message, type } = data;
    
    const eventData = {
        type: 'notification:broadcast',
        title,
        message,
        notificationType: type,
        timestamp: new Date().toISOString()
    };

    broadcast(io, 'notification:new', eventData);
    
    console.log(\`📢 Broadcasted notification to everyone\`);
};

// ==================== ANALYTICS EVENTS ====================

/**
 * Emit analytics update
 */
const emitAnalyticsUpdate = (req, data) => {
    const io = getIO(req);
    
    const eventData = {
        type: 'analytics:updated',
        ...data,
        timestamp: new Date().toISOString()
    };

    // Notify admins with updated analytics
    emitToRole(io, 'admin', 'analytics:updated', eventData);
    
    console.log(\`📢 Emitted analytics update\`);
};

module.exports = {
    getIO,
    // Attendance
    emitAttendanceMarked,
    emitBulkAttendanceMarked,
    // Enrollment
    emitEnrollmentCreated,
    emitEnrollmentRemoved,
    // Requests
    emitRequestCreated,
    emitRequestUpdated,
    // Classes
    emitClassCreated,
    emitClassUpdated,
    emitClassDeleted,
    // Users
    emitUserCreated,
    emitUserUpdated,
    emitUserDeleted,
    // Notifications
    emitNotification,
    emitRoleNotification,
    emitBroadcastNotification,
    // Analytics
    emitAnalyticsUpdate
};
`;

fs.writeFileSync(path.join(socketDir, 'socketEmitter.js'), socketEmitterContent);
console.log('Created socket/socketEmitter.js');

console.log('\\n✅ Socket emitter setup complete!');
