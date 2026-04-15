const socketAuth = require('./socketAuth');

const connectedUsers = new Map();
let ioInstance = null;

const initializeSocket = (io) => {
    ioInstance = io;
    io.use(socketAuth);

    io.on('connection', (socket) => {
        const user = socket.user;
        console.log(`⚡ User connected: ${user.name} (${user.role}) - Socket: ${socket.id}`);

        connectedUsers.set(user.id, { socketId: socket.id, user });

        // Join role-based room
        socket.join(`role:${user.role.toLowerCase()}`);
        
        // Join personal room
        socket.join(`user:${user.id}`);

        // Join department room
        if (user.department) {
            socket.join(`department:${user.department}`);
        }

        socket.emit('connected', {
            message: 'Successfully connected to real-time server',
            userId: user.id,
            role: user.role
        });

        // Class room handlers
        socket.on('join:class', (classId) => {
            socket.join(`class:${classId}`);
            console.log(`📚 ${user.name} joined class room: ${classId}`);
        });

        socket.on('leave:class', (classId) => {
            socket.leave(`class:${classId}`);
            console.log(`📚 ${user.name} left class room: ${classId}`);
        });

        socket.on('join:classes', (classIds) => {
            if (Array.isArray(classIds)) {
                classIds.forEach(classId => socket.join(`class:${classId}`));
                console.log(`📚 ${user.name} joined ${classIds.length} class rooms`);
            }
        });

        socket.on('disconnect', (reason) => {
            console.log(`👋 User disconnected: ${user.name} (${reason})`);
            connectedUsers.delete(user.id);
        });
    });

    console.log('🔌 Socket.IO initialized with authentication');
};

const emitToUser = (io, userId, event, data) => {
    io.to(`user:${userId}`).emit(event, data);
};

const emitToRole = (io, role, event, data) => {
    io.to(`role:${role.toLowerCase()}`).emit(event, data);
};

const emitToClass = (io, classId, event, data) => {
    io.to(`class:${classId}`).emit(event, data);
};

const emitToDepartment = (io, department, event, data) => {
    io.to(`department:${department}`).emit(event, data);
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

const getIO = () => ioInstance;

module.exports = {
    initializeSocket,
    getIO,
    emitToUser,
    emitToRole,
    emitToClass,
    emitToDepartment,
    broadcast,
    getOnlineStats,
    isUserOnline,
    connectedUsers
};
