const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const { errorHandler } = require('./middleware/errorHandler');

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Allowed origins for CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',') 
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'];

// Initialize Socket.IO with CORS
const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        credentials: true
    }
});

// Make io accessible throughout the app
app.set('io', io);

// Middleware
app.use(cors({
    origin: function (origin, callback) {
        // allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) === -1) {
            console.error(`[CORS Error] Origin rejected: ${origin}`);
            const msg = `The CORS policy for this site does not allow access from the specified Origin: ${origin}`;
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.options('*', cors()); // Enable pre-flight for all routes

app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies
app.use(cookieParser());

// Professional Logger
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`[API] ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`);
    });
    next();
});

// Database connection
mongoose.connect(process.env.MONGO_URI)
.then(() => {
    console.log('✨ Connected to MongoDB');
}).catch((err) => {
    console.error('❌ Error connecting to MongoDB', err);
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/classes', require('./routes/classRoutes'));
app.use('/api/enroll', require('./routes/enrollmentRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/attendance', require('./routes/faceAttendanceRoutes'));
app.use('/api/marks', require('./routes/marksRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/reports', require('./routes/enhancedReportRoutes'));
app.use('/api/requests', require('./routes/requestRoutes'));
app.use('/api/biometric', require('./routes/biometricRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));

app.get('/', (req, res) => {
    res.json({ message: 'Smart Attendance API v1.0 is active', status: 'healthy' });
});

// Error Handling Middleware (must be last)
app.use(errorHandler);

// Socket.IO connection handler
const { initializeSocket } = require('./socket/socketHandler');
initializeSocket(io);

// Start Server
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`⚡ Socket.IO ready for real-time connections`);
});
