const Request = require('../models/Request');
const User = require('../models/User');
const { emitRequestCreated, emitRequestUpdated } = require('../socket/socketEmitter');
const notificationService = require('../services/notificationService');

// @desc    Create a new request
// @route   POST /api/requests
// @access  Private/Student
exports.createRequest = async (req, res) => {
    try {
        const { type, subject, date, reason } = req.body;
        
        const newRequest = await Request.create({
            studentId: req.user.id,
            type,
            subject,
            date,
            reason
        });

        // Emit real-time event and Create Notification for Admins/Faculty
        try {
            emitRequestCreated(req, {
                requestId: newRequest._id.toString(),
                studentId: req.user.id,
                studentName: req.user.name,
                type,
                subject,
                department: req.user.department
            });

            // Create persistent notification for Admins
            // (In a more advanced setup, you'd find specific faculty,
            // but for now we'll alert based on Role on the frontend)
            // We'll broadcast a "Role" notification or create for Admins
            const admins = await User.find({ role: 'Admin' });
            for (const admin of admins) {
                await notificationService.createNotification(
                    admin._id,
                    'New Request Submitted',
                    `${req.user.name} submitted a ${type} request regarding ${subject}.`,
                    'Alert',
                    req.user.id
                );
            }
        } catch (socketErr) {
            console.error('Notification error:', socketErr.message);
        }

        res.status(201).json(newRequest);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get requests (Student gets own, Faculty/Admin gets reviewable)
// @route   GET /api/requests
// @access  Private
exports.getRequests = async (req, res) => {
    try {
        let query = {};
        
        if (req.user.role === 'Student') {
            query.studentId = req.user.id;
        }

        const requests = await Request.find(query)
            .populate('studentId', 'name rollNumber')
            .sort({ createdAt: -1 });
            
        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Review request
// @route   PUT /api/requests/:id
// @access  Private/Faculty/Admin
exports.reviewRequest = async (req, res) => {
    try {
        const { status, reviewerNotes } = req.body;
        
        const request = await Request.findByIdAndUpdate(
            req.params.id,
            { status, reviewerNotes, reviewedBy: req.user.id },
            { new: true }
        ).populate('studentId', 'name');

        if (!request) {
            return res.status(404).json({ message: 'Request not found' });
        }

        // Emit real-time event to notify student
        try {
            emitRequestUpdated(req, {
                requestId: request._id.toString(),
                studentId: request.studentId._id.toString(),
                status,
                reviewedBy: req.user.name,
                reviewerNotes,
                type: request.type
            });

            // Create persistent notification for the student
            await notificationService.createNotification(
                request.studentId._id.toString(),
                `Request ${status}`,
                `Your ${request.type} request has been ${status.toLowerCase()}${reviewerNotes ? ': ' + reviewerNotes : ''}`,
                status === 'Approved' ? 'Alert' : 'System',
                req.user.id
            );
        } catch (socketErr) {
            console.error('Notification error:', socketErr.message);
        }

        res.json(request);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
