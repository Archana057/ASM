/**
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

// ==================== MARKS EVENTS ====================

const emitMarkSubmitted = (req, data) => {
    const io = getIO(req);
    const { studentId, studentName, classId, className, subject, obtainedMarks, totalMarks, facultyId, facultyName } = data;
    
    const eventData = {
        type: 'marks:submitted',
        studentId, studentName, classId, className, subject, obtainedMarks, totalMarks, facultyId, facultyName,
        timestamp: new Date().toISOString()
    };

    emitToUser(io, studentId, 'marks:added', eventData);
    if (facultyId) emitToUser(io, facultyId, 'marks:recorded', eventData);
    emitToClass(io, classId, 'marks:class-updated', eventData);
    emitToRole(io, 'admin', 'marks:new', eventData);
};

const emitMarkUpdated = (req, data) => {
    const io = getIO(req);
    const { studentId, studentName, classId, className, subject, oldMarks, newMarks, totalMarks, updatedBy } = data;
    
    const eventData = {
        type: 'marks:updated',
        studentId, studentName, classId, className, subject, oldMarks, newMarks, totalMarks, updatedBy,
        timestamp: new Date().toISOString()
    };

    emitToUser(io, studentId, 'marks:changed', eventData);
    emitToClass(io, classId, 'marks:class-updated', eventData);
    emitToRole(io, 'admin', 'marks:updated', eventData);
};

const emitMarkDeleted = (req, data) => {
    const io = getIO(req);
    const { studentId, studentName, classId, className, subject } = data;
    
    const eventData = {
        type: 'marks:deleted',
        studentId, studentName, classId, className, subject,
        timestamp: new Date().toISOString()
    };

    emitToUser(io, studentId, 'marks:removed', eventData);
    emitToClass(io, classId, 'marks:class-updated', eventData);
    emitToRole(io, 'admin', 'marks:deleted', eventData);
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
    emitAnalyticsUpdate,
    emitMarkSubmitted,
    emitMarkUpdated,
    emitMarkDeleted
};
