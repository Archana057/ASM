/**
 * Standardized WebSocket Event Architecture
 * Manages Socket.IO events with consistent structure and real-time data streaming
 */

const EventEmitter = require('events');

class SocketEventManager extends EventEmitter {
  constructor(io) {
    super();
    this.io = io;
    this.rooms = {
      ADMIN: 'admin-dashboard',
      FACULTY: 'faculty-dashboard',
      STUDENT: 'student-dashboard',
      REPORTS: 'reports-live',
      ANALYTICS: 'analytics-live'
    };
  }

  /**
   * Standardized event structure
   */
  createEvent(type, data, userId = null) {
    return {
      type,
      data,
      userId,
      timestamp: new Date().toISOString(),
      version: '1.0'
    };
  }

  /**
   * Emit attendance marked event
   */
  emitAttendanceMarked(attendanceData, userId = null) {
    const event = this.createEvent('attendance:marked', {
      studentId: attendanceData.studentId,
      classId: attendanceData.classId,
      subjectId: attendanceData.subjectId,
      status: attendanceData.status,
      method: attendanceData.method,
      faceVerified: attendanceData.faceVerified || false,
      faceMatchScore: attendanceData.faceMatchScore || null,
      fraudDetected: attendanceData.fraudDetected || false,
      timestamp: attendanceData.timestamp || new Date()
    }, userId);

    // Emit to admin and faculty dashboards
    this.io.to(this.rooms.ADMIN).emit('attendance:marked', event);
    this.io.to(this.rooms.FACULTY).emit('attendance:marked', event);
    this.io.to(this.rooms.REPORTS).emit('attendance:marked', event);
    
    // Emit to student's personal dashboard
    if (attendanceData.studentId) {
      this.io.to(`student-${attendanceData.studentId}`).emit('attendance:updated', event);
    }

    console.log(`[SOCKET] Attendance marked event emitted:`, event);
  }

  /**
   * Emit face verification event (for fraud alerts)
   */
  emitFaceVerificationResult(verificationData) {
    const event = this.createEvent('face:verification', {
      studentId: verificationData.studentId,
      verified: verificationData.verified,
      matchScore: verificationData.matchScore,
      fraudAlert: verificationData.fraudAlert,
      distance: verificationData.distance,
      message: verificationData.message
    });

    // Alert admin and faculty of fraud attempts
    if (verificationData.fraudAlert) {
      this.io.to(this.rooms.ADMIN).emit('face:fraud-alert', {
        ...event,
        severity: 'high',
        action: 'review_required'
      });
      
      this.io.to(this.rooms.FACULTY).emit('face:fraud-alert', event);
      
      console.log(`[SOCKET] 🚨 FRAUD ALERT emitted for student: ${verificationData.studentId}`);
    } else {
      this.io.to(this.rooms.ADMIN).emit('face:verification', event);
      console.log(`[SOCKET] Face verification event emitted`);
    }
  }

  /**
   * Emit graph update (real-time analytics)
   */
  emitGraphUpdate(graphData) {
    const event = this.createEvent('graph:update', {
      type: graphData.type, // 'attendance-trend', 'department-stats', 'class-attendance', etc.
      title: graphData.title,
      data: graphData.data,
      timestamp: new Date()
    });

    this.io.to(this.rooms.ADMIN).emit('graph:update', event);
    this.io.to(this.rooms.FACULTY).emit('graph:update', event);
    this.io.to(this.rooms.ANALYTICS).emit('graph:update', event);
    
    console.log(`[SOCKET] Graph update emitted: ${graphData.type}`);
  }

  /**
   * Emit report generation event
   */
  emitReportGenerated(reportData) {
    const event = this.createEvent('report:generated', {
      reportId: reportData.reportId,
      reportType: reportData.type, // 'attendance', 'detailed', 'fraud-analysis', etc.
      title: reportData.title,
      generatedBy: reportData.generatedBy,
      filterCriteria: reportData.filterCriteria,
      downloadUrl: reportData.downloadUrl,
      recordCount: reportData.recordCount
    });

    // Send to authorized users based on role
    if (reportData.targetAudience === 'admin') {
      this.io.to(this.rooms.ADMIN).emit('report:generated', event);
    } else if (reportData.targetAudience === 'faculty') {
      this.io.to(this.rooms.FACULTY).emit('report:generated', event);
    } else if (reportData.targetAudience === 'student') {
      this.io.to(`student-${reportData.studentId}`).emit('report:generated', event);
    }

    this.io.to(this.rooms.REPORTS).emit('report:generated', event);
    console.log(`[SOCKET] Report generated: ${reportData.type}`);
  }

  /**
   * Emit real-time attendance count
   */
  emitAttendanceCount(stats) {
    const event = this.createEvent('stats:attendance-count', {
      totalPresent: stats.totalPresent,
      totalAbsent: stats.totalAbsent,
      totalLate: stats.totalLate,
      totalFraudDetected: stats.totalFraudDetected,
      percentage: stats.percentage,
      classId: stats.classId,
      timestamp: new Date()
    });

    this.io.to(this.rooms.ADMIN).emit('stats:attendance-count', event);
    this.io.to(this.rooms.FACULTY).emit('stats:attendance-count', event);
    console.log(`[SOCKET] Attendance count updated: P=${stats.totalPresent}, A=${stats.totalAbsent}`);
  }

  /**
   * Emit connection status
   */
  emitConnectionStatus(userId, status) {
    const event = this.createEvent('connection:status', {
      userId,
      status, // 'online', 'offline', 'idle'
      timestamp: new Date()
    });

    this.io.to(this.rooms.ADMIN).emit('user:status', event);
    console.log(`[SOCKET] User ${userId} status: ${status}`);
  }

  /**
   * Emit data sync event (for real-time data consistency)
   */
  emitDataSync(syncData) {
    const event = this.createEvent('data:sync', {
      entity: syncData.entity, // 'attendance', 'user', 'class', etc.
      operation: syncData.operation, // 'create', 'update', 'delete'
      id: syncData.id,
      data: syncData.data,
      timestamp: new Date()
    });

    this.io.emit('data:sync', event); // Broadcast to all connected clients
    console.log(`[SOCKET] Data sync: ${syncData.entity} ${syncData.operation}`);
  }

  /**
   * Join user to appropriate rooms based on role
   */
  joinUserToRooms(socket, userId, userRole) {
    // Personal room for individual notifications
    socket.join(`user-${userId}`);

    // Role-based rooms
    switch (userRole) {
      case 'Admin':
        socket.join(this.rooms.ADMIN);
        socket.join(this.rooms.REPORTS);
        socket.join(this.rooms.ANALYTICS);
        console.log(`[SOCKET] Admin ${userId} joined rooms`);
        break;
      case 'Faculty':
        socket.join(this.rooms.FACULTY);
        socket.join(this.rooms.REPORTS);
        socket.join(this.rooms.ANALYTICS);
        console.log(`[SOCKET] Faculty ${userId} joined rooms`);
        break;
      case 'Student':
        socket.join(this.rooms.STUDENT);
        socket.join(`student-${userId}`);
        console.log(`[SOCKET] Student ${userId} joined rooms`);
        break;
    }

    // Broadcast user online status
    this.emitConnectionStatus(userId, 'online');
  }

  /**
   * Remove user from rooms on disconnect
   */
  removeUserFromRooms(socket, userId) {
    this.emitConnectionStatus(userId, 'offline');
    console.log(`[SOCKET] User ${userId} disconnected from rooms`);
  }
}

module.exports = SocketEventManager;
