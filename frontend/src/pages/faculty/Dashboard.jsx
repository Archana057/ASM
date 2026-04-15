import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Users, CheckCircle, Clock, AlertCircle, ChevronRight, BarChart3, Search, Activity, Wifi, WifiOff, BookOpen, User, Bell, FileText, TrendingUp, Camera } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useRealtimeAttendance, useRealtimeEnrollment, useRealtimeRequests, useRefetchOnUpdate } from '../../utils/socketHooks';
import GlassCard from '../../components/GlassCard';
import toast from 'react-hot-toast';

const StatCard = ({ title, value, icon: Icon, color, delay, change, trend }) => (
    <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="group relative overflow-hidden glass-card p-4 sm:p-6"
    >
        <div className="absolute top-0 right-0 -mr-4 sm:-mr-6 -mt-4 sm:-mt-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full opacity-[0.08] group-hover:scale-150 transition-transform duration-700 blur-2xl" style={{ backgroundColor: color }} />
        
        <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg" style={{ backgroundColor: `${color}15`, color }}>
                <Icon className="w-5 h-5 sm:w-[26px] sm:h-[26px]" strokeWidth={2.5} />
            </div>
            <div>
                <p className="text-slate-400 dark:text-slate-500 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mb-0.5 sm:mb-1">{title}</p>
                <div className="flex items-baseline space-x-1 sm:space-x-2">
                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tighter tabular-nums">{value}</h3>
                    {change && (
                        <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${trend === 'down' ? 'text-red-500' : 'text-emerald-500'}`}>
                            {change}%
                        </span>
                    )}
                </div>
            </div>
        </div>
    </motion.div>
);

const FacultyDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [recentActivities, setRecentActivities] = useState([]);
    const { isConnected } = useSocket();
    const { user } = useAuth();
    const { notifications, unreadCount } = useNotifications();
    
    // Real-time hooks
    const { attendanceUpdate } = useRealtimeAttendance();
    const { enrollmentUpdate } = useRealtimeEnrollment();
    const { requestUpdate } = useRealtimeRequests();
    
    // Add activity to recent activities list
    const addActivity = useCallback((type, message) => {
        const newActivity = {
            id: Date.now(),
            type,
            message,
            timestamp: new Date().toISOString()
        };
        setRecentActivities(prev => [newActivity, ...prev].slice(0, 10));
    }, []);
    
    const fetchStats = useCallback(async () => {
        try {
            const { data } = await api.get('/analytics/faculty');
            // Validate and normalize faculty data
            const validatedStats = {
                totalClasses: Number(data?.totalClasses || 0),
                totalStudents: Number(data?.totalStudents || 0),
                avgAttendance: Number(data?.avgAttendance || 0),
                todayPresent: Number(data?.todayPresent || 0),
                nodeRequests: Number(data?.pendingRequests || data?.nodeRequests || 0),
                recentActivity: Array.isArray(data?.recentActivity) ? data.recentActivity : [],
                chartData: Array.isArray(data?.chartData) ? data.chartData : [],
                classesData: Array.isArray(data?.classesData) ? data.classesData : [],
                attendanceTrend: Array.isArray(data?.attendanceTrend) ? data.attendanceTrend : [],
                studentMonitoringData: Array.isArray(data?.studentMonitoringData) ? data.studentMonitoringData : []
            };
            setStats(validatedStats);
            // Initialize recent activities from API data
            if (validatedStats?.recentActivity && validatedStats.recentActivity.length > 0) {
                setRecentActivities(validatedStats.recentActivity);
            }
        } catch (error) {
            console.error('Error fetching faculty stats:', error);
            // Set default empty state on error
            setStats({
                totalClasses: 0,
                totalStudents: 0,
                avgAttendance: 0,
                todayPresent: 0,
                nodeRequests: 0,
                recentActivity: [],
                chartData: [],
                classesData: [],
                attendanceTrend: [],
                studentMonitoringData: []
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    // Track real-time updates and add to activity
    useEffect(() => {
        if (attendanceUpdate) {
            addActivity('attendance', `New attendance recorded: ${attendanceUpdate.studentName || 'Student'}`);
        }
    }, [attendanceUpdate, addActivity]);

    useEffect(() => {
        if (enrollmentUpdate) {
            addActivity('enrollment', `New enrollment: ${enrollmentUpdate.studentName || 'Student'} joined class`);
        }
    }, [enrollmentUpdate, addActivity]);

    useEffect(() => {
        if (requestUpdate) {
            addActivity('request', `New leave request from ${requestUpdate.studentName || 'Student'}`);
        }
    }, [requestUpdate, addActivity]);

    // Refetch on real-time updates
    useRefetchOnUpdate(fetchStats, attendanceUpdate, 1000);
    useRefetchOnUpdate(fetchStats, enrollmentUpdate, 1000);
    useRefetchOnUpdate(fetchStats, requestUpdate, 1000);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            {/* Command Center Header */}
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 sm:gap-6 pb-2">
                <div className="space-y-1 sm:space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="inline-flex items-center space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">
                            <Activity className="w-3 h-3" />
                            <span>Portal Status: Online</span>
                        </div>
                        {/* Real-time connection indicator */}
                        <div className={`inline-flex items-center space-x-1.5 px-2 py-1 rounded-full text-[9px] font-bold ${
                            isConnected 
                                ? 'bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400' 
                                : 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
                        }`}>
                            {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                            <span>{isConnected ? 'Live' : 'Offline'}</span>
                        </div>
                    </div>
                    <h1 className="text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                        Welcome, {user?.name?.split(' ')[0] || 'Faculty'}<br /><span className="premium-gradient-text">Dashboard</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm lg:text-lg font-medium max-w-xl leading-relaxed">
                        Record student attendance, manage your lectures, and monitor academic performance.
                    </p>
                </div>
                
                <div className="flex gap-3 sm:gap-4">
                    <Link 
                        to="/faculty/profile"
                        className="dynamic-button relative group overflow-hidden px-4 sm:px-6 py-3 sm:py-4 bg-white dark:bg-white/10 text-slate-900 dark:text-white rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all shadow-xl hover:shadow-2xl border border-slate-200 dark:border-white/10"
                    >
                        <span className="relative z-10 flex items-center">
                            <User className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" /> View Profile
                        </span>
                    </Link>
                </div>
            </div>

            {/* Core Metrics Bento */}
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                <StatCard title="Total Students" value={stats?.totalStudents || 0} icon={Users} color="#3b82f6" delay={0.1} />
                <StatCard title="Total Classes" value={stats?.totalClasses || 0} icon={BookOpen} color="#8b5cf6" delay={0.15} />
                <StatCard title="Today's Present" value={stats?.todayPresent || 0} icon={CheckCircle} color="#3b82f6" delay={0.2} />
                <StatCard title="Leave Requests" value={stats?.nodeRequests || 0} icon={Clock} color="#8b5cf6" delay={0.25} />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <Link to="/faculty/attendance" className="glass-card p-4 sm:p-6 group hover:border-blue-500/30 transition-all">
                    <div className="flex flex-col items-center text-center gap-3">
                        <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500 group-hover:scale-110 transition-transform">
                            <Camera className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">Mark Attendance</span>
                    </div>
                </Link>
                <Link to="/faculty/marks" className="glass-card p-4 sm:p-6 group hover:border-indigo-500/30 transition-all">
                    <div className="flex flex-col items-center text-center gap-3">
                        <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-500 group-hover:scale-110 transition-transform">
                            <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">Enter Marks</span>
                    </div>
                </Link>
                <Link to="/faculty/classes" className="glass-card p-4 sm:p-6 group hover:border-purple-500/30 transition-all">
                    <div className="flex flex-col items-center text-center gap-3">
                        <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-500 group-hover:scale-110 transition-transform">
                            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">My Lectures</span>
                    </div>
                </Link>
                <Link to="/faculty/reports" className="glass-card p-4 sm:p-6 group hover:border-emerald-500/30 transition-all">
                    <div className="flex flex-col items-center text-center gap-3">
                        <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform">
                            <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">Reports</span>
                    </div>
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Visual Analytics */}
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                    className="glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2rem] lg:rounded-[2.5rem] relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-32 sm:w-64 h-32 sm:h-64 bg-indigo-500/5 blur-3xl -mr-10 sm:-mr-20 -mt-10 sm:-mt-20" />
                    
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 sm:gap-0 mb-6 sm:mb-10">
                        <div className="space-y-1">
                            <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 dark:text-white">Attendance Trends</h3>
                            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 italic">Weekly Attendance Statistics</p>
                        </div>
                        <div className="px-3 sm:px-4 py-1.5 sm:py-2 bg-indigo-500/10 rounded-lg sm:rounded-xl text-indigo-500 text-[9px] sm:text-[10px] font-black uppercase tracking-widest border border-indigo-500/20 w-fit">
                            Lecture Trends
                        </div>
                    </div>

                    <div className="h-48 sm:h-56 lg:h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stats?.attendanceTrend || []}>
                                <XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={10} tick={{fill: 'currentColor', opacity: 0.5, fontWeight: 700}} dy={10} />
                                <YAxis hide />
                                <Tooltip 
                                    cursor={{fill: 'rgba(255,255,255,0.05)', radius: 10}}
                                    contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(15,23,42,0.9)', backdropBlur: '12px', color: '#fff', fontSize: '12px' }}
                                />
                                <Bar dataKey="count" radius={[8, 8, 8, 8]} barSize={30} animationDuration={2000}>
                                    {(stats?.attendanceTrend || []).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index === 4 ? '#4f46e5' : '#818cf8'} fillOpacity={0.8} className="hover:fill-opacity-100 transition-all cursor-pointer" />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>

                {/* Risk Radar */}
                <motion.div
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5, duration: 0.8 }}
                    className="glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2rem] lg:rounded-[2.5rem]"
                >
                    <div className="flex justify-between items-center mb-4 sm:mb-8">
                        <div>
                            <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 dark:text-white tracking-tight">Student Status</h3>
                            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400">Attendance Tracker</p>
                        </div>
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 transition-all cursor-pointer">
                            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                    </div>

                    <div className="space-y-2 sm:space-y-3">
                        {(stats?.studentMonitoringData || []).map((student, i) => (
                            <motion.div 
                                key={student.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.6 + i * 0.1 }}
                                className="group flex items-center justify-between p-3 sm:p-4 lg:p-5 bg-white/30 dark:bg-white/5 rounded-xl sm:rounded-2xl lg:rounded-3xl border border-white/20 dark:border-white/5 hover:border-indigo-500/30 hover:bg-white/60 dark:hover:bg-white/10 transition-all duration-300"
                            >
                                <div className="flex items-center gap-2 sm:gap-3 lg:gap-4">
                                    <div className={`w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center font-black text-sm sm:text-base lg:text-lg transition-transform group-hover:scale-110 ${student.risk === 'High' ? 'bg-red-500/10 text-red-500 shadow-lg shadow-red-500/20' : student.risk === 'Medium' ? 'bg-amber-500/10 text-amber-500 shadow-lg shadow-amber-500/20' : 'bg-blue-500/10 text-blue-500 shadow-lg shadow-blue-500/20'}`}>
                                        {student.name.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="font-bold text-xs sm:text-sm text-slate-800 dark:text-white tracking-tight">{student.name}</p>
                                        <p className="text-[8px] sm:text-[9px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mt-0.5 sm:mt-1">{student.roll} • {student.attendance}</p>
                                    </div>
                                </div>
                                <div className={`px-2 sm:px-3 lg:px-4 py-1 sm:py-1.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-[0.1em] border ${student.risk === 'High' ? 'bg-red-500/5 text-red-500 border-red-500/20' : student.risk === 'Medium' ? 'bg-amber-500/5 text-amber-500 border-amber-500/20' : 'bg-emerald-500/5 text-emerald-500 border-emerald-500/20'}`}>
                                    <span className="hidden xs:inline">{student.risk} </span>Risk
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>

                {/* Audit Stream */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6, duration: 0.8 }}
                    className="glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2rem] lg:rounded-[2.5rem] lg:col-span-2"
                >
                    <div className="flex items-center justify-between mb-4 sm:mb-6 lg:mb-8">
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 dark:text-white flex items-center">
                            <Activity className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 text-indigo-500" /> Recent Activity
                        </h3>
                        <div className="flex items-center gap-2">
                            <Link to="/faculty/notifications" className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 text-[9px] font-black uppercase tracking-widest hover:bg-indigo-500/20 transition-all">
                                <Bell size={12} />
                                <span className="hidden sm:inline">View All</span>
                                {unreadCount > 0 && (
                                    <span className="bg-rose-500 text-white px-1.5 py-0.5 rounded-full text-[8px]">{unreadCount}</span>
                                )}
                            </Link>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
                        {(recentActivities && recentActivities.length > 0) ? (
                            recentActivities.slice(0, 4).map((activity, index) => (
                                <motion.div 
                                    key={activity.id || index} 
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="flex items-start p-4 sm:p-5 lg:p-6 bg-white/40 dark:bg-white/5 rounded-xl sm:rounded-2xl lg:rounded-3xl border border-white/20 dark:border-white/5 group hover:bg-white/70 dark:hover:bg-white/10 transition-all"
                                >
                                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl ${
                                        activity.type === 'attendance' ? 'bg-emerald-500/10 text-emerald-500' : 
                                        activity.type === 'enrollment' ? 'bg-purple-500/10 text-purple-500' :
                                        activity.type === 'request' ? 'bg-amber-500/10 text-amber-500' :
                                        'bg-blue-500/10 text-blue-500'
                                    } flex items-center justify-center mr-3 sm:mr-4 lg:mr-5 group-hover:scale-110 transition-transform flex-shrink-0`}>
                                        {activity.type === 'attendance' ? (
                                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={3} />
                                        ) : activity.type === 'enrollment' ? (
                                            <Users className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={3} />
                                        ) : (
                                            <Clock className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={3} />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-slate-700 dark:text-slate-300 font-bold text-sm sm:text-base tracking-tight capitalize">
                                            {activity.type === 'attendance' ? 'Attendance Recorded' : 
                                             activity.type === 'enrollment' ? 'New Enrollment' :
                                             activity.type === 'request' ? 'Leave Request' : 'Activity'}
                                        </p>
                                        <p className="text-[10px] sm:text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{activity.message}</p>
                                        <p className="text-[9px] sm:text-[10px] font-black uppercase text-indigo-500/60 mt-2 sm:mt-4 tracking-widest">
                                            {activity.timestamp ? new Date(activity.timestamp).toLocaleString() : 'Recently'}
                                        </p>
                                    </div>
                                </motion.div>
                            ))
                        ) : (
                            <div className="col-span-full text-center py-8">
                                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
                                    <Activity className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                </div>
                                <p className="text-slate-400 text-sm">No recent activity to display</p>
                                <p className="text-slate-300 dark:text-slate-600 text-xs mt-1">Activities will appear here when you take actions</p>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default FacultyDashboard;

