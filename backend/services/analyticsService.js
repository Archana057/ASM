const Attendance = require('../models/Attendance');
const User = require('../models/User');

class AnalyticsService {
    async getStudentAnalytics(studentId) {
        const student = await User.findById(studentId);
        if (!student) throw new Error('Student not found');

        const attendance = await Attendance.find({ studentId });
        const total = attendance.length;
        const present = attendance.filter(a => a.status === 'Present').length;
        const percentage = total === 0 ? 0 : (present / total) * 100;

        // Risk Prediction Logic
        let riskLevel = 'Low';
        let predictionScore = 0;
        
        if (percentage < 75) {
            riskLevel = 'High';
            predictionScore = 85; // % chance of failure/detention
        } else if (percentage < 85) {
            riskLevel = 'Medium';
            predictionScore = 45;
        }

        // Suggested Recovery Plan
        const suggestedPlan = percentage < 75 
            ? 'Mandatory extra classes and parental notification required.' 
            : percentage < 85 
                ? 'Attend next 10 consecutive classes to reach 85%.' 
                : 'Maintain current attendance streak.';

        // Temporal Trend (last 4 weeks)
        const fourWeeksAgo = new Date();
        fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
        
        const recentAttendance = await Attendance.find({ 
            studentId, 
            date: { $gte: fourWeeksAgo } 
        }).sort({ date: 1 });

        // Group by week
        const weeklyStats = {};
        recentAttendance.forEach(a => {
            const weekNum = Math.ceil((new Date(a.date).getDate() + new Date(a.date).getDay()) / 7);
            const key = `W${weekNum}`;
            weeklyStats[key] = (weeklyStats[key] || 0) + (a.status === 'Present' ? 1 : 0);
        });

        const attendanceTrend = Object.keys(weeklyStats).map(key => ({
            name: key,
            present: weeklyStats[key]
        }));

        // Latest Attendance Record
        const lastRecord = await Attendance.findOne({ studentId })
            .populate('classId', 'name')
            .populate('recordedBy', 'name')
            .sort({ date: -1 });

        return {
            attendancePercentage: percentage.toFixed(2),
            totalClasses: total,
            presentCount: present,
            riskLevel,
            predictionScore,
            suggestedPlan,
            streak: 5, // Simplified streak for now
            latestAttendance: lastRecord ? {
                status: lastRecord.status,
                className: lastRecord.classId?.name || 'Unknown',
                date: lastRecord.date,
                facultyName: lastRecord.recordedBy?.name || 'System Protocol'
            } : null,
            attendanceTrend: attendanceTrend.length > 0 ? attendanceTrend : [
                { name: 'W1', present: 0 },
                { name: 'W2', present: 0 },
                { name: 'W3', present: 0 },
                { name: 'W4', present: 0 },
            ]
        };
    }

    async getClassAnalytics(classId) {
        const attendance = await Attendance.find({ classId });
        // Aggregate statistics for the class
        const stats = await Attendance.aggregate([
            { $match: { classId } },
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);
        return stats;
    }

    async getInstitutionAnalytics() {
        const totalStudents = await User.countDocuments({ role: 'Student' });
        const facultyStrength = await User.countDocuments({ role: 'Faculty' });
        
        const avgAttendance = await Attendance.aggregate([
            { $group: { _id: null, avg: { $avg: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] } } } }
        ]);

        // Departmental Performance (Simulated for now based on available data structure)
        // In a real scenario, we would group by student's department
        // Real Departmental Trends
        const deptStats = await User.aggregate([
            { $match: { role: 'Student' } },
            { $group: { _id: "$department", studentIds: { $push: "$_id" } } }
        ]);

        const departmentTrends = await Promise.all(deptStats.map(async (dept) => {
            const attendance = await Attendance.find({ studentId: { $in: dept.studentIds } });
            const total = attendance.length;
            const present = attendance.filter(a => a.status === 'Present').length;
            const avg = total === 0 ? 0 : Math.round((present / total) * 100);
            
            // Simplified risk calc for dept
            const risk = avg < 75 ? 25 : avg < 85 ? 15 : 5;

            return {
                dept: dept._id || 'General',
                attendance: avg,
                risk
            };
        }));

        // Real Risk Distribution
        const students = await User.find({ role: 'Student' });
        const riskCounts = { Low: 0, Medium: 0, High: 0 };

        for (const s of students) {
            const studentAttendance = await Attendance.find({ studentId: s._id });
            const total = studentAttendance.length;
            const present = studentAttendance.filter(a => a.status === 'Present').length;
            const percentage = total === 0 ? 0 : (present / total) * 100;
            
            if (percentage < 75) riskCounts.High++;
            else if (percentage < 85) riskCounts.Medium++;
            else riskCounts.Low++;
        }

        const riskDistribution = [
            { name: 'Low Risk', value: riskCounts.Low, color: '#10b981' },
            { name: 'Medium Risk', value: riskCounts.Medium, color: '#f59e0b' },
            { name: 'High Risk', value: riskCounts.High, color: '#ef4444' },
        ];

        // Real Recent Users
        const recentUsers = await User.find()
            .select('name email role department updatedAt')
            .sort({ updatedAt: -1 })
            .limit(5);

        // Real Monthly Trends (Last 6 Months)
        const monthlyTrends = [];
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const month = date.getMonth();
            const year = date.getFullYear();

            const startOfMonth = new Date(year, month, 1);
            const endOfMonth = new Date(year, month + 1, 0);

            const monthAttendance = await Attendance.find({
                date: { $gte: startOfMonth, $lte: endOfMonth }
            });

            const total = monthAttendance.length;
            const present = monthAttendance.filter(a => a.status === 'Present').length;
            const avg = total === 0 ? 0 : Math.round((present / total) * 100);

            monthlyTrends.push({
                name: monthNames[month],
                attendance: avg,
                target: 80 // Static target for now
            });
        }

        return { 
            totalStudents, 
            facultyStrength,
            avgAttendance: ((avgAttendance[0]?.avg || 0) * 100).toFixed(1),
            criticalAlerts: riskCounts.High,
            departmentTrends,
            riskDistribution,
            recentUsers,
            monthlyTrends
        };
    }

    async getDetailedInstitutionAnalytics() {
        const deptStats = await User.aggregate([
            { $match: { role: 'Student' } },
            { $group: { _id: "$department", studentIds: { $push: "$_id" } } }
        ]);

        const detailedTrends = await Promise.all(deptStats.map(async (dept) => {
            const attendance = await Attendance.find({ studentId: { $in: dept.studentIds } });
            const total = attendance.length;
            const present = attendance.filter(a => a.status === 'Present').length;
            const avg = total === 0 ? 0 : Math.round((present / total) * 100);

            return {
                dept: dept._id || 'General',
                totalStudents: dept.studentIds.length,
                presentDays: present,
                totalDays: total,
                attendance: avg
            };
        }));

        return detailedTrends;
    }

    async getFacultyAnalytics(facultyId) {
        const Class = require('../models/Class');
        const Request = require('../models/Request');
        
        // Get classes taught by this faculty
        const facultyClasses = await Class.find({ facultyId }).select('_id students');
        const classIds = facultyClasses.map(c => c._id);
        
        // Get unique student IDs enrolled in faculty's classes
        const enrolledStudentIds = [...new Set(facultyClasses.flatMap(c => c.students || []))];
        
        // Get students enrolled in this faculty's classes
        const students = await User.find({ 
            _id: { $in: enrolledStudentIds },
            role: 'Student' 
        }).select('name collegeId');
        
        // Calculate real attendance trends for the last 7 days
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const attendanceTrend = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dayStart = new Date(date.setHours(0, 0, 0, 0));
            const dayEnd = new Date(date.setHours(23, 59, 59, 999));
            
            const dayAttendance = await Attendance.countDocuments({
                classId: { $in: classIds },
                date: { $gte: dayStart, $lte: dayEnd },
                status: 'Present'
            });
            
            attendanceTrend.push({
                day: dayNames[dayStart.getDay()],
                count: dayAttendance
            });
        }

        // Calculate real attendance index
        const totalAttendanceRecords = await Attendance.countDocuments({
            classId: { $in: classIds }
        });
        const presentRecords = await Attendance.countDocuments({
            classId: { $in: classIds },
            status: 'Present'
        });
        const attendanceIndex = totalAttendanceRecords === 0 
            ? '0%' 
            : `${((presentRecords / totalAttendanceRecords) * 100).toFixed(1)}%`;

        // Get real pending leave requests for students in faculty's classes
        const nodeRequests = await Request.countDocuments({
            studentId: { $in: enrolledStudentIds },
            status: 'Pending'
        });

        // Get recent activity (real data)
        const recentAttendance = await Attendance.find({ classId: { $in: classIds } })
            .populate('studentId', 'name')
            .populate('classId', 'className')
            .sort({ createdAt: -1 })
            .limit(5);
            
        const recentRequests = await Request.find({ studentId: { $in: enrolledStudentIds } })
            .populate('studentId', 'name')
            .sort({ createdAt: -1 })
            .limit(5);

        const recentActivity = [
            ...recentAttendance.map(a => ({
                type: 'attendance',
                message: `${a.studentId?.name || 'Student'} marked ${a.status} in ${a.classId?.className || 'class'}`,
                timestamp: a.createdAt
            })),
            ...recentRequests.map(r => ({
                type: 'request',
                message: `${r.studentId?.name || 'Student'} submitted a ${r.type || 'leave'} request`,
                timestamp: r.createdAt
            }))
        ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 4);

        // Calculate student monitoring data for faculty's students only
        const monitorDataPromises = students.slice(0, 10).map(async (s) => {
            const studentAttendance = await Attendance.find({ 
                studentId: s._id,
                classId: { $in: classIds }
            });
            const total = studentAttendance.length;
            const present = studentAttendance.filter(a => a.status === 'Present').length;
            const percentage = total === 0 ? 0 : Math.round((present / total) * 100);
            
            let risk = 'Low';
            if (percentage < 75) risk = 'High';
            else if (percentage < 85) risk = 'Medium';

            return {
                id: s._id,
                name: s.name,
                roll: s.collegeId || 'N/A',
                attendance: `${percentage}%`,
                risk
            };
        });

        const formattedMonitoring = await Promise.all(monitorDataPromises);

        return {
            totalStudents: students.length,
            attendanceIndex,
            nodeRequests,
            attendanceTrend,
            studentMonitoringData: formattedMonitoring,
            recentActivity
        };
    }
}

module.exports = new AnalyticsService();
