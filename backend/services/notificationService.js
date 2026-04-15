const Notification = require('../models/Notification');
const { getIO, emitToUser, broadcast } = require('../socket/socketHandler');

class NotificationService {
    async createNotification(receiverId, title, message, type = 'System', senderId = null) {
        const notification = await Notification.create({
            receiverId,
            senderId,
            title,
            message,
            type,
            isRead: false
        });

        // Emit real-time socket event
        const io = getIO();
        if (io) {
            emitToUser(io, receiverId, 'notification:new', {
                id: notification._id,
                title,
                message,
                type,
                createdAt: notification.createdAt
            });
        }

        return notification;
    }

    async getUserNotifications(userId) {
        return await Notification.find({ receiverId: userId }).sort({ createdAt: -1 });
    }

    async getUnreadCount(userId) {
        return await Notification.countDocuments({ receiverId: userId, isRead: false });
    }

    async markAsRead(notificationId) {
        return await Notification.findByIdAndUpdate(notificationId, { isRead: true }, { new: true });
    }

    async markAllAsRead(userId) {
        return await Notification.updateMany({ receiverId: userId }, { isRead: true });
    }

    async broadcast(title, message, type = 'System') {
        // Broadcasst can also be persistent for all users, but usually it's just live
        // or we create notifications for every single user (expensive)
        // For now, let's just emit live to all connected users
        const io = getIO();
        if (io) {
            broadcast(io, 'notification:new', {
                title,
                message,
                type,
                isBroadcast: true,
                createdAt: new Date()
            });
        }
        console.log(`📢 Broadcasted ${type}: ${message}`);
    }
}

module.exports = new NotificationService();
