import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, TrendingUp, AlertTriangle, Clock, Award, CheckCircle2, ShieldAlert, Shield, Activity, BookOpen, Target, Download, Users, Wifi, WifiOff, Flame, BarChart3, PieChart, FileText, FileSpreadsheet, GraduationCap, Zap } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, Legend } from 'recharts';
import api, { enrollAPI, analyticsAPI, notificationAPI, marksAPI, attendanceAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useRealtimeAttendance, useRealtimeEnrollment, useRealtimeNotifications, useRealtimeMarks, useRefetchOnUpdate } from '../../utils/socketHooks';
import GlassCard from '../../components/GlassCard';
import HeatmapCalendar from '../../components/HeatmapCalendar';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import toast from 'react-hot-toast';

// Dashboard stat card with softer visual treatment for risk and status states
const StatCard = ({ title, value, icon: Icon, color, delay, subtext, loading, highlight }) => {
    const accentColor = color || '#7c3aed';
    
    return (
    <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className={`group relative overflow-hidden bg-white/85 dark:bg-slate-900/45 border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-6 h-full flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-500 ${highlight ? 'ring-2 ring-violet-500/30' : ''}`}
        style={highlight ? { borderColor: `${accentColor}66` } : {}}
    >
        <div className="absolute top-0 right-0 -mr-4 sm:-mr-6 -mt-4 sm:-mt-6 w-20 sm:w-28 h-20 sm:h-28 rounded-full opacity-[0.08] group-hover:scale-125 transition-transform duration-700 blur-3xl" style={{ backgroundColor: accentColor }} />
        
        {loading ? (
            <div className="space-y-3 sm:space-y-4">
                <LoadingSkeleton className="h-3 sm:h-4 w-1/2 rounded-full" />
                <LoadingSkeleton className="h-8 sm:h-10 w-3/4 rounded-xl" />
            </div>
        ) : (
            <>
                <div className="flex justify-between items-start relative z-10">
                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{title}</p>
                    <div className="p-2.5 sm:p-3 rounded-xl transition-all duration-300 group-hover:scale-105" style={{ backgroundColor: `${accentColor}18`, color: accentColor }}>
                        <Icon className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
                    </div>
                </div>
                
                <div className="mt-4 sm:mt-5 relative z-10">
                    <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight leading-none">{value}</h3>
                    {subtext && <p className="inline-flex items-center mt-3 px-3 py-1 rounded-full text-[10px] sm:text-xs font-semibold" style={{ backgroundColor: `${accentColor}18`, color: accentColor }}>{subtext}</p>}
                </div>
            </>
        )}
    </motion.div>
    );
};

const StudentDashboard = () => {
    const { user } = useAuth();
    const { isConnected } = useSocket();
    const [loading, setLoading] = useState(true);
    const [analytics, setAnalytics] = useState(null);
    const [enrollments, setEnrollments] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [marks, setMarks] = useState([]);
    const [latestAttendanceEntry, setLatestAttendanceEntry] = useState(null);
    const [error, setError] = useState(null);
    const [chartView, setChartView] = useState('global'); // 'global' or 'subject'
    const [downloadingReport, setDownloadingReport] = useState(false);
    
    // Real-time hooks
    const { attendanceUpdate } = useRealtimeAttendance(enrollments.map(e => e.classId?._id || e.classId));
    const { enrollmentUpdate } = useRealtimeEnrollment();
    const { notifications: realtimeNotifications } = useRealtimeNotifications();
    const { marksUpdate } = useRealtimeMarks();
    
    // Derived values for attendance status
    const attendancePercentage = parseFloat(analytics?.attendancePercentage || 0);
    const isEligibleForExam = attendancePercentage >= 75;
    const isAtRisk = attendancePercentage < 75;
    const classesMissed = Math.max((analytics?.totalClasses || 0) - (analytics?.presentCount || 0), 0);
    const classesNeededFor75 = analytics?.totalClasses > 0 && attendancePercentage < 75
        ? Math.ceil((0.75 * analytics.totalClasses - analytics.presentCount) / 0.25)
        : 0;
    
    // Calculate monthly streak
    const currentMonth = new Date().toLocaleDateString('en-IN', { month: 'long' });
    const monthlyStreak = analytics?.streak || 0;
    const maxStreak = 30;

    const sortedMarks = [...marks].sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.createdAt || a.examDate || 0).getTime();
        const dateB = new Date(b.updatedAt || b.createdAt || b.examDate || 0).getTime();
        return dateB - dateA;
    });
    const recentMarks = sortedMarks.slice(0, 5);
    const averageMarksPercentage = marks.length
        ? (marks.reduce((sum, mark) => sum + Number(mark.percentage || 0), 0) / marks.length).toFixed(1)
        : '0.0';
    const bestGrade = sortedMarks.reduce((best, mark) => {
        const gradeOrder = { A: 5, B: 4, C: 3, D: 2, F: 1 };
        const current = gradeOrder[mark.grade] || 0;
        const highest = gradeOrder[best] || 0;
        return current > highest ? mark.grade : best;
    }, '--');
    
    // Subject-wise attendance data for chart
    const subjectWiseData = enrollments.map(enrollment => ({
        name: enrollment.classId?.subject || enrollment.classId?.className || enrollment.classId?.name || 'Subject Not Assigned',
        attendance: enrollment.totalClasses
            ? Math.round((enrollment.presentCount || 0) / enrollment.totalClasses * 100)
            : 0,
        present: enrollment.presentCount || 0,
        total: enrollment.totalClasses || 0
    }));
    
    // Fetch dashboard data function
    const fetchDashboardData = useCallback(async () => {
        const userId = user?._id || user?.id;
        if (!userId) {
            setError('User ID not found. Please re-login.');
            setLoading(false);
            return;
        }
        
        try {
            setError(null);
            const [analyticsRes, enrollmentsRes, notificationsRes, marksRes, attendanceRes] = await Promise.allSettled([
                analyticsAPI.getStudentAnalytics(userId),
                enrollAPI.getStudentEnrollments(userId),
                notificationAPI.getAll(),
                marksAPI.getByStudent(userId),
                attendanceAPI.getStudentAttendance()
            ]);

            // Validate and set analytics with defaults
            if (analyticsRes.status === 'fulfilled') {
                const analyticsData = analyticsRes.value?.data;
                setAnalytics({
                    attendancePercentage: Number(analyticsData?.attendancePercentage || 0),
                    totalClasses: Number(analyticsData?.totalClasses || 0),
                    presentCount: Number(analyticsData?.presentCount || 0),
                    streak: Number(analyticsData?.streak || 0)
                });
            } else {
                setAnalytics({
                    attendancePercentage: 0,
                    totalClasses: 0,
                    presentCount: 0,
                    streak: 0
                });
            }

            // Validate and set enrollments
            if (enrollmentsRes.status === 'fulfilled') {
                const enrollmentsData = Array.isArray(enrollmentsRes.value?.data) ? enrollmentsRes.value.data : [];
                setEnrollments(enrollmentsData.filter(e => e && e._id));
            } else {
                setEnrollments([]);
            }

            // Validate and set notifications
            if (notificationsRes.status === 'fulfilled') {
                const notificationsData = Array.isArray(notificationsRes.value?.data) ? notificationsRes.value.data : [];
                setNotifications(notificationsData.filter(n => n && n._id));
            } else {
                setNotifications([]);
            }

            // Validate and set marks
            if (marksRes.status === 'fulfilled') {
                const marksData = Array.isArray(marksRes.value?.data) ? marksRes.value.data : [];
                setMarks(marksData.filter(m => m && m._id));
            } else {
                setMarks([]);
            }

            // Validate and set latest attendance
            if (attendanceRes.status === 'fulfilled') {
                const attendanceData = Array.isArray(attendanceRes.value?.data) ? attendanceRes.value.data : [];
                const sortedAttendance = attendanceData
                    .filter(a => a && (a.date || a.updatedAt || a.createdAt))
                    .sort((a, b) => new Date(b.date || b.updatedAt || b.createdAt || 0) - new Date(a.date || a.updatedAt || a.createdAt || 0));
                setLatestAttendanceEntry(sortedAttendance[0] || null);
            } else {
                setLatestAttendanceEntry(null);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            setError('Failed to load dashboard data');
            toast.error('Failed to load dashboard data');
            // Set defaults
            setAnalytics({
                attendancePercentage: 0,
                totalClasses: 0,
                presentCount: 0,
                streak: 0
            });
            setEnrollments([]);
            setNotifications([]);
            setMarks([]);
            setLatestAttendanceEntry(null);
        } finally {
            setLoading(false);
        }
    }, [user]);
    
    // Initial data fetch
    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);
    
    // Refetch on attendance update
    useRefetchOnUpdate(fetchDashboardData, attendanceUpdate, 1000);
    
    // Refetch on enrollment update
    useRefetchOnUpdate(fetchDashboardData, enrollmentUpdate, 1000);

    // Refetch on marks update
    useRefetchOnUpdate(fetchDashboardData, marksUpdate, 500);
    
    // Merge realtime notifications with fetched ones
    useEffect(() => {
        if (realtimeNotifications.length > 0) {
            setNotifications(prev => {
                const existing = new Set(prev.map(n => n._id || n.timestamp));
                const newOnes = realtimeNotifications.filter(n => !existing.has(n._id || n.timestamp));
                return [...newOnes, ...prev].slice(0, 20);
            });
        }
    }, [realtimeNotifications]);

    // Enhanced download attendance report with format selection
    const handleDownloadReport = async (format = 'pdf') => {
        const userId = user?._id || user?.id;
        setDownloadingReport(true);
        const toastId = toast.loading(`Generating ${format.toUpperCase()} report...`);
        try {
            const response = await api.get(`/reports/student/${userId}`, {
                params: { format },
                responseType: 'blob'
            });
            
            const mimeType = format === 'pdf' 
                ? 'application/pdf' 
                : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            const extension = format === 'pdf' ? 'pdf' : 'xlsx';
            
            const blob = new Blob([response.data], { type: mimeType });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `attendance-report-${user.name?.replace(/\s+/g, '_') || 'student'}-${new Date().toISOString().split('T')[0]}.${extension}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            
            toast.success(`${format.toUpperCase()} report downloaded successfully!`, { id: toastId });
        } catch (error) {
            console.error('Download error:', error);
            toast.error(error.response?.data?.message || 'Failed to download report', { id: toastId });
        } finally {
            setDownloadingReport(false);
        }
    };

    const chartData = analytics?.attendanceTrend || [
        { name: 'W1', present: 0 },
        { name: 'W2', present: 0 },
        { name: 'W3', present: 0 },
        { name: 'W4', present: 0 },
    ];

    const normalizeId = (value) => {
        if (!value) return null;
        if (typeof value === 'string') return value;
        return value._id || value.id || null;
    };

    const resolveSubjectName = (source) => {
        if (!source) return null;
        return (
            source.subject ||
            source.className ||
            source.name ||
            source.subjectName ||
            source.subjectId?.name ||
            source.classId?.subject ||
            source.classId?.className ||
            source.classId?.name ||
            source.classId?.subjectId?.name ||
            null
        );
    };

    const latestAttendanceSource = analytics?.latestAttendance || latestAttendanceEntry;
    const latestClassId = normalizeId(latestAttendanceSource?.classId || latestAttendanceSource?.class);
    const linkedEnrollment = enrollments.find((enrollment) => normalizeId(enrollment?.classId) === latestClassId);

    const latestAttendanceClassName =
        resolveSubjectName(latestAttendanceSource) ||
        resolveSubjectName(linkedEnrollment?.classId) ||
        'Subject Not Assigned';

    const latestAttendanceFacultyCandidates = [
        latestAttendanceSource?.markedBy?.name,
        latestAttendanceSource?.markedByName,
        latestAttendanceSource?.facultyName,
        typeof latestAttendanceSource?.markedBy === 'string' ? latestAttendanceSource.markedBy : null,
        latestAttendanceSource?.classId?.facultyId?.name,
        linkedEnrollment?.classId?.facultyId?.name
    ];
    const latestAttendanceFaculty =
        latestAttendanceFacultyCandidates.find((faculty) => {
            const normalized = String(faculty || '').trim().toLowerCase();
            return normalized && normalized !== 'name' && normalized !== 'faculty';
        }) || 'Faculty Name';

    const latestAttendanceStatus = latestAttendanceSource?.status || 'Present';
    const latestAttendanceDate = latestAttendanceSource?.date || latestAttendanceSource?.updatedAt || latestAttendanceSource?.createdAt;
    const hasLatestAttendance = !loading && Boolean(latestAttendanceSource);

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 sm:gap-6 pb-2">
                <div className="space-y-1 sm:space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="inline-flex items-center space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-indigo-500/10 dark:from-blue-500/5 dark:to-indigo-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">
                            <Activity className="w-3 h-3" />
                            <span>Student Portal</span>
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
                        Welcome, {user?.name?.split(' ')[0] || 'Student'}<br /><span className="premium-gradient-text">Dashboard</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm lg:text-lg font-medium max-w-xl leading-relaxed">
                        Track your attendance, monitor exam eligibility, and download reports.
                    </p>
                </div>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {/* Download Report Buttons - PDF & Excel */}
                    <div className="flex gap-2 bg-white/40 dark:bg-white/5 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border border-white/20 backdrop-blur-sm">
                        <button 
                            onClick={() => handleDownloadReport('pdf')}
                            disabled={downloadingReport}
                            className="flex items-center justify-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.5} />
                            <span>PDF</span>
                        </button>
                        <button 
                            onClick={() => handleDownloadReport('xlsx')}
                            disabled={downloadingReport}
                            className="flex items-center justify-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.5} />
                            <span>Excel</span>
                        </button>
                    </div>
                    
                    {/* Risk Alert - Show when attendance is below 75% */}
                    {isAtRisk && !loading && (
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, x: 20 }}
                            animate={{ scale: 1, opacity: 1, x: 0 }}
                            className="bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-3 sm:p-4 rounded-xl sm:rounded-2xl flex items-center text-amber-700 dark:text-amber-300 backdrop-blur-xl shadow-sm"
                        >
                            <div className="p-2 bg-amber-100 dark:bg-amber-500/20 rounded-lg mr-3">
                                <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-300" strokeWidth={2.5} />
                            </div>
                            <div>
                                <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-300 mb-0.5">⚠️ Attention Required</p>
                                <p className="text-[10px] sm:text-xs font-bold tracking-tight">Attendance below 75% threshold</p>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Enhanced Exam Eligibility Status Banner - Professional Design */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.6 }}
                className={`relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 ${
                    isEligibleForExam 
                        ? 'bg-white/90 dark:bg-slate-900/45 border border-slate-200/80 dark:border-white/10 shadow-sm' 
                        : 'bg-amber-50/65 dark:bg-amber-500/8 border border-amber-200/80 dark:border-amber-500/20 shadow-sm'
                }`}
            >
                <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 rounded-full blur-3xl opacity-20" 
                     style={{ backgroundColor: isEligibleForExam ? '#7c3aed' : '#f59e0b' }} />
                <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-32 h-32 rounded-full blur-2xl opacity-15" 
                     style={{ backgroundColor: isEligibleForExam ? '#22c55e' : '#fb923c' }} />
                
                <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-6">
                    <div className="flex items-center gap-4 sm:gap-6">
                        <div className={`p-3 sm:p-5 rounded-2xl shadow-2xl ${
                            isEligibleForExam 
                                ? 'bg-violet-100 text-violet-600 shadow-violet-300/20' 
                                : 'bg-amber-100 text-amber-600 shadow-amber-300/20'
                        }`}>
                            {isEligibleForExam 
                                ? <GraduationCap className="w-6 h-6 sm:w-10 sm:h-10" strokeWidth={2} />
                                : <AlertTriangle className="w-6 h-6 sm:w-10 sm:h-10" strokeWidth={2} />
                            }
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`px-3 py-1 text-[8px] sm:text-[9px] font-black uppercase tracking-widest rounded-full ${
                                    isEligibleForExam 
                                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25' 
                                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                                }`}>
                                    {isEligibleForExam ? '✓ Eligible' : '✗ Not Eligible'}
                                </span>
                            </div>
                            <h3 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
                                Exam Eligibility Status
                            </h3>
                            <p className={`text-xs sm:text-sm mt-1 ${isEligibleForExam ? 'text-slate-600 dark:text-slate-300' : 'text-amber-700 dark:text-amber-300'}`}>
                                {isEligibleForExam 
                                    ? `Great job! Your ${attendancePercentage.toFixed(1)}% attendance qualifies you for all examinations.`
                                    : `Your attendance is ${(75 - attendancePercentage).toFixed(1)}% below the required 75% threshold.`
                                }
                            </p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-3 sm:gap-4">
                        {/* Circular Progress */}
                        <div className="relative">
                            <svg className="w-20 h-20 sm:w-28 sm:h-28 transform -rotate-90">
                                <circle
                                    cx="50%"
                                    cy="50%"
                                    r="45%"
                                    stroke="currentColor"
                                    strokeWidth="8"
                                    fill="none"
                                    className="text-slate-200 dark:text-slate-700"
                                />
                                <circle
                                    cx="50%"
                                    cy="50%"
                                    r="45%"
                                    stroke={isEligibleForExam ? '#7c3aed' : '#f59e0b'}
                                    strokeWidth="8"
                                    fill="none"
                                    strokeDasharray={`${attendancePercentage * 2.83} 283`}
                                    strokeLinecap="round"
                                    className="transition-all duration-1000"
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className={`text-xl sm:text-2xl font-semibold ${isEligibleForExam ? 'text-violet-700 dark:text-violet-300' : 'text-amber-700 dark:text-amber-300'}`}>
                                    {attendancePercentage.toFixed(0)}%
                                </span>
                                <span className="text-[7px] sm:text-[8px] font-bold text-slate-400 uppercase tracking-wider">Attendance</span>
                            </div>
                        </div>
                        
                        {!isEligibleForExam && (
                            <div className="hidden sm:flex flex-col gap-2 text-center p-3 bg-white/50 dark:bg-white/5 rounded-xl border border-violet-500/30">
                                <span className="text-2xl sm:text-3xl font-black text-violet-600">{classesNeededFor75}</span>
                                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Classes<br/>Needed</span>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* Core Metrics Bento */}
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                <StatCard 
                    title="Attendance %" 
                    value={loading ? '...' : `${attendancePercentage.toFixed(2)}%`} 
                    icon={TrendingUp} 
                    color={attendancePercentage >= 75 ? '#0ea5e9' : '#f59e0b'} 
                    delay={0.1} 
                    loading={loading}
                    subtext={isEligibleForExam ? '✓ Above 75%' : `Needs ${(75 - attendancePercentage).toFixed(1)}%`}
                    highlight={!isEligibleForExam}
                />
                <StatCard 
                    title="Classes Attended" 
                    value={loading ? '...' : `${analytics?.presentCount || 0}/${analytics?.totalClasses || 0}`} 
                    icon={CheckCircle2} 
                    color="#10b981" 
                    delay={0.15} 
                    loading={loading}
                    subtext={`${classesMissed} classes missed`} 
                />
                <StatCard 
                    title="Exam Eligibility" 
                    value={loading ? '...' : (isEligibleForExam ? '✓ Eligible' : '✗ Not Eligible')} 
                    icon={isEligibleForExam ? CheckCircle2 : AlertTriangle} 
                    color={isEligibleForExam ? '#7c3aed' : '#f59e0b'} 
                    delay={0.2} 
                    loading={loading}
                    subtext={isEligibleForExam ? 'Keep attending classes!' : `Attend ${classesNeededFor75} more classes`}
                    highlight={isEligibleForExam}
                />
                <StatCard 
                    title="Risk Level" 
                    value={loading ? '...' : (isAtRisk ? 'At Risk' : 'Safe')} 
                    icon={Shield} 
                    color={isAtRisk ? '#f59e0b' : '#10b981'} 
                    delay={0.25} 
                    loading={loading}
                    subtext={isAtRisk ? 'Needs improvement' : 'Attendance is good'}
                    highlight={false}
                />
            </div>
            
            {/* Attendance Recovery Plan - Professional Design */}
            {!loading && !isEligibleForExam && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.8 }}
                    className="glass-panel p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl lg:rounded-[2rem] border-2 border-violet-500/30 bg-gradient-to-br from-violet-500/8 via-indigo-500/5 to-blue-500/8 dark:from-violet-500/8 dark:via-indigo-500/5 dark:to-blue-500/8 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/8 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-500/8 rounded-full blur-2xl" />
                    
                    <div className="relative z-10">
                        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 sm:gap-6">
                            <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-xl shadow-violet-500/30">
                                <Target className="w-6 h-6 sm:w-8 sm:h-8" strokeWidth={2.5} />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                    <h4 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">📋 Attendance Recovery Plan</h4>
                                    <span className="px-2 py-0.5 bg-violet-500 text-white text-[8px] font-bold uppercase tracking-wider rounded-full animate-pulse">
                                        Action Needed
                                    </span>
                                </div>
                                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                                    Your current attendance is <span className="font-bold text-violet-600 dark:text-violet-400">{attendancePercentage.toFixed(1)}%</span>, 
                                    which is <span className="font-bold text-red-500">{(75 - attendancePercentage).toFixed(1)}%</span> below the required 75%.
                                </p>
                            </div>
                        </div>
                        
                        {/* Recovery Steps */}
                        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-white/40 dark:border-white/10">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="w-6 h-6 rounded-full bg-violet-500 text-white text-xs font-bold flex items-center justify-center">1</span>
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Classes Needed</span>
                                </div>
                                <p className="text-2xl font-black text-violet-600 dark:text-violet-400">{classesNeededFor75}</p>
                                <p className="text-[10px] text-slate-500 mt-1">consecutive classes to attend</p>
                            </div>
                            
                            <div className="p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-white/40 dark:border-white/10">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="w-6 h-6 rounded-full bg-indigo-500 text-white text-xs font-bold flex items-center justify-center">2</span>
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Target %</span>
                                </div>
                                <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">75%</p>
                                <p className="text-[10px] text-slate-500 mt-1">minimum required for exams</p>
                            </div>
                            
                            <div className="p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-white/40 dark:border-white/10">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">3</span>
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Missed</span>
                                </div>
                                <p className="text-2xl font-black text-red-600 dark:text-red-400">{classesMissed}</p>
                                <p className="text-[10px] text-slate-500 mt-1">classes missed so far</p>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
            
            {/* Recent Attendance - Enhanced UI */}
            {hasLatestAttendance && (
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.35, duration: 0.8 }}
                    className={`p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl lg:rounded-[2rem] border border-slate-200/80 dark:border-white/10 border-l-4 sm:border-l-8 relative overflow-hidden bg-white/90 dark:bg-slate-900/45 ${
                        latestAttendanceStatus === 'Present' 
                            ? 'border-l-violet-500' 
                            : 'border-l-amber-500'
                    }`}
                >
                    <div className="absolute top-0 right-0 p-4 sm:p-8 opacity-10 text-violet-500">
                        <Activity className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24" />
                    </div>
                    <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-6">
                        <div className="flex items-center gap-3 sm:gap-4 lg:gap-5">
                            <div className={`w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-xl flex-shrink-0 ${
                                latestAttendanceStatus === 'Present' 
                                    ? 'bg-violet-100 text-violet-600 shadow-violet-500/15' 
                                    : 'bg-amber-100 text-amber-600 shadow-amber-500/15'
                            }`}>
                                {latestAttendanceStatus === 'Present' 
                                    ? <CheckCircle2 className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10" strokeWidth={2.5} /> 
                                    : <AlertTriangle className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10" strokeWidth={2.5} />}
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">📍 Last Attendance</span>
                                    <span className={`px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider rounded-full ${
                                        latestAttendanceStatus === 'Present' 
                                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' 
                                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    }`}>
                                        {latestAttendanceStatus}
                                    </span>
                                </div>
                                <h3 className="text-base sm:text-xl lg:text-2xl font-semibold text-slate-900 dark:text-white">
                                    {latestAttendanceClassName}
                                </h3>
                                <p className="mt-1 text-[10px] sm:text-xs text-slate-600 dark:text-slate-300">
                                    Marked by: <span className="font-semibold text-slate-800 dark:text-slate-100">{latestAttendanceFaculty}</span>
                                </p>
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2">
                                    {latestAttendanceDate && <span className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-500">
                                        <Clock className="w-3 h-3" />
                                        {new Date(latestAttendanceDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                    </span>}
                                    {latestAttendanceDate && <span className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-500">
                                        <Calendar className="w-3 h-3" />
                                        {new Date(latestAttendanceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                    </span>}
                                    <span className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-500">
                                        <Users className="w-3 h-3" />
                                        Faculty: {latestAttendanceFaculty}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full animate-pulse ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                            <span className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">
                                {isConnected ? 'Live' : 'Offline'}
                            </span>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* Student + Marks Details */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.36, duration: 0.8 }}
                    className="glass-panel p-4 sm:p-6 rounded-xl sm:rounded-2xl"
                >
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">Student Details</h3>
                        <span className="px-2 py-1 rounded-full bg-blue-500/10 text-blue-600 text-[9px] font-black uppercase tracking-wider">Profile</span>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Name</span>
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 text-right">{user?.name || '--'}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Roll No</span>
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 text-right">{user?.rollNumber || user?.collegeId || '--'}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Email</span>
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 text-right break-all">{user?.email || '--'}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Department</span>
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 text-right">{user?.department || '--'}</span>
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.38, duration: 0.8 }}
                    className="xl:col-span-2 glass-panel p-4 sm:p-6 rounded-xl sm:rounded-2xl"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">Recent Marks Updates</h3>
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 text-[9px] font-black uppercase tracking-wider">
                                Avg {averageMarksPercentage}%
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-[9px] font-black uppercase tracking-wider">
                                Best {bestGrade}
                            </span>
                        </div>
                    </div>
                    {recentMarks.length === 0 ? (
                        <p className="text-sm text-slate-500 dark:text-slate-400">No marks records available yet.</p>
                    ) : (
                        <div className="responsive-table-container">
                            <table className="w-full border-separate border-spacing-y-2">
                                <thead>
                                    <tr className="text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                        <th className="py-2 px-3">Subject</th>
                                        <th className="py-2 px-3">Exam</th>
                                        <th className="py-2 px-3 text-center">Score</th>
                                        <th className="py-2 px-3 text-center">Grade</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentMarks.map((mark) => (
                                        <tr key={mark._id} className="group">
                                            <td className="py-3 px-3 bg-white/60 dark:bg-white/5 rounded-l-xl text-sm font-bold text-slate-800 dark:text-slate-100">
                                                {mark.subject || mark.classId?.subject || mark.classId?.className || mark.classId?.subjectId?.name || 'Subject Not Assigned'}
                                            </td>
                                            <td className="py-3 px-3 bg-white/60 dark:bg-white/5 text-xs font-bold uppercase tracking-wider text-slate-500">
                                                {mark.examType || 'Exam'}
                                            </td>
                                            <td className="py-3 px-3 bg-white/60 dark:bg-white/5 text-center">
                                                <span className="text-sm font-black text-slate-900 dark:text-white">
                                                    {mark.obtainedMarks ?? 0}/{mark.totalMarks ?? 0}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 bg-white/60 dark:bg-white/5 rounded-r-xl text-center">
                                                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 text-[10px] font-black uppercase tracking-wider min-w-[44px]">
                                                    {mark.grade || '--'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </motion.div>
            </div>

            {/* Enrolled Subjects Section */}
            <div className="space-y-4 sm:space-y-6">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 dark:text-white tracking-tight">📚 Enrolled Subjects</h3>
                    <span className="px-2.5 sm:px-4 py-1 bg-indigo-500/10 text-indigo-500 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest border border-indigo-500/20">
                        {enrollments.length} Subjects
                    </span>
                </div>
                
                <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                    {loading ? (
                        [1, 2, 3, 4].map(i => <div key={i} className="h-32 sm:h-40 rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] bg-slate-100 dark:bg-white/5 animate-pulse" />)
                    ) : enrollments.length === 0 ? (
                        <div className="col-span-full py-8 sm:py-12 text-center glass-panel rounded-xl sm:rounded-2xl lg:rounded-[2.5rem]">
                            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400">No subjects enrolled yet.</p>
                        </div>
                    ) : enrollments.map((enrollment, idx) => (
                        <motion.div
                            key={enrollment._id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: idx * 0.1 }}
                            className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] hover:ring-2 ring-indigo-500/30 transition-all cursor-default group"
                        >
                            <div className="flex items-center justify-between mb-3 sm:mb-4">
                                <div className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-indigo-500/10 text-indigo-500 group-hover:scale-110 transition-transform">
                                    <CheckCircle2 className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-widest text-slate-400">{enrollment.classId?.department || 'N/A'}</span>
                            </div>
                            <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white tracking-tight line-clamp-1">{enrollment.classId?.className || enrollment.classId?.name || 'Class'}</h4>
                            <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5 sm:mt-1">{enrollment.classId?.subject || enrollment.classId?.subjectId?.name || 'Subject Not Assigned'}</p>
                            <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                                <span className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest">Faculty</span>
                                <span className="text-[9px] sm:text-[10px] font-bold text-slate-800 dark:text-white truncate max-w-[80px] sm:max-w-[100px]">{enrollment.classId?.facultyId?.name || 'Faculty Name'}</span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                {/* Attendance Analytics Chart with Global/Subject Toggle */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                    className="lg:col-span-2 glass-panel p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-32 sm:w-64 h-32 sm:h-64 bg-blue-500/5 blur-3xl -mr-10 sm:-mr-20 -mt-10 sm:-mt-20 group-hover:scale-150 transition-transform duration-1000" />
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 mb-6 sm:mb-8 relative z-10">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <BarChart3 className="w-4 h-4 text-blue-500" />
                                <h3 className="text-lg sm:text-xl font-black text-slate-800 dark:text-white tracking-tight">
                                    {chartView === 'global' ? '📊 Overall Attendance' : '📈 Subject-wise Attendance'}
                                </h3>
                            </div>
                            <p className="text-[9px] sm:text-[10px] font-medium text-slate-400 mt-0.5">
                                {chartView === 'global' ? 'Your attendance trend over time' : 'Attendance breakdown by subject'}
                            </p>
                        </div>
                        <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200 dark:border-white/10">
                            <button 
                                onClick={() => setChartView('global')}
                                className={`px-4 sm:px-5 py-2 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                                    chartView === 'global' 
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
                                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                Overall
                            </button>
                            <button 
                                onClick={() => setChartView('subject')}
                                className={`px-4 sm:px-5 py-2 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                                    chartView === 'subject' 
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                By Subject
                            </button>
                        </div>
                    </div>
                    
                    <div className="h-56 sm:h-64 lg:h-72 relative z-10">
                        <ResponsiveContainer width="100%" height="100%">
                            {chartView === 'global' ? (
                                <AreaChart data={chartData}>
                                    <defs>
                                        <linearGradient id="colorStudent" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                                    <Tooltip 
                                        cursor={{ stroke: 'rgba(59, 130, 246, 0.2)', strokeWidth: 2 }}
                                        contentStyle={{ borderRadius: '12px', border: '1px solid rgba(59,130,246,0.2)', background: 'rgba(255,255,255,0.95)', boxShadow: '0 10px 40px rgba(0,0,0,0.1)', fontSize: '12px' }}
                                        labelStyle={{ fontWeight: 'bold', color: '#1e293b' }}
                                    />
                                    <Area type="monotone" dataKey="present" name="Classes Present" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorStudent)" animationDuration={2000} />
                                </AreaChart>
                            ) : (
                                <BarChart data={subjectWiseData} layout="vertical" margin={{ left: 10, right: 20 }}>
                                    <defs>
                                        <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                                            <stop offset="0%" stopColor="#6366f1" />
                                            <stop offset="100%" stopColor="#3b82f6" />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={true} vertical={false} />
                                    <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} unit="%" />
                                    <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={9} fontWeight={600} tickLine={false} axisLine={false} width={80} />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '12px', border: '1px solid rgba(99,102,241,0.2)', background: 'rgba(255,255,255,0.95)', boxShadow: '0 10px 40px rgba(0,0,0,0.1)', fontSize: '12px' }}
                                        formatter={(value) => [`${value}%`, 'Attendance']}
                                    />
                                    <Bar dataKey="attendance" name="Attendance %" fill="url(#barGradient)" radius={[0, 8, 8, 0]} animationDuration={2000}>
                                        {subjectWiseData.map((entry, index) => (
                                            <Cell 
                                                key={`cell-${index}`} 
                                                fill={entry.attendance >= 75 ? '#10b981' : entry.attendance >= 60 ? '#f59e0b' : '#ef4444'} 
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            )}
                        </ResponsiveContainer>
                    </div>
                    
                    {/* Legend */}
                    <div className="flex items-center justify-center gap-4 sm:gap-6 mt-4 pt-4 border-t border-slate-100 dark:border-white/5">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                            <span className="text-[9px] font-medium text-slate-500">≥75% (Good)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                            <span className="text-[9px] font-medium text-slate-500">60-75% (Warning)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                            <span className="text-[9px] font-medium text-slate-500">&lt;60% (Critical)</span>
                        </div>
                    </div>
                </motion.div>

                {/* Side Panels - Heatmap & Streak */}
                <div className="space-y-4 sm:space-y-6">
                    {/* Heatmap Calendar */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5, duration: 0.8 }}
                        className="glass-panel p-4 sm:p-5 rounded-xl sm:rounded-2xl"
                    >
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center">
                            <Calendar className="w-3.5 h-3.5 mr-2 text-blue-500" /> 📅 Attendance Calendar
                        </h3>
                        <HeatmapCalendar />
                    </motion.div>

                    {/* Monthly Streak Card - Enhanced */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6, duration: 0.8 }}
                        className="relative group overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-tr from-orange-600 via-amber-600 to-yellow-500 p-4 sm:p-6 shadow-2xl shadow-orange-500/30"
                    >
                        <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-yellow-400/30 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-1000" />
                        <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-24 h-24 bg-orange-700/30 rounded-full blur-2xl" />
                        
                        <div className="relative z-10">
                            {/* Header */}
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2.5 bg-white/20 backdrop-blur-xl rounded-xl text-white">
                                    <Flame className="w-5 h-5" strokeWidth={2.5} />
                                </div>
                                <div className="text-right">
                                    <p className="text-[9px] font-bold text-white/70 uppercase tracking-wider">{currentMonth}</p>
                                    <p className="text-[8px] font-medium text-white/50">Monthly Goal: 30 days</p>
                                </div>
                            </div>
                            
                            {/* Streak Display with 5 Fire Symbols */}
                            <div className="mb-4">
                                <p className="text-[9px] font-bold text-white/70 uppercase tracking-widest mb-2">🔥 Monthly Streak</p>
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl sm:text-4xl font-black text-white tabular-nums">{monthlyStreak}</span>
                                    <div className="flex items-center gap-1">
                                        {Array.from({ length: 5 }, (_, i) => {
                                            const isActive = i < Math.ceil((monthlyStreak / maxStreak) * 5);
                                            return (
                                                <Flame 
                                                    key={i}
                                                    size={18}
                                                    className={`transition-all duration-300 ${
                                                        isActive 
                                                            ? 'text-yellow-300 fill-yellow-300 drop-shadow-[0_0_6px_rgba(253,224,71,0.8)]' 
                                                            : 'text-white/30'
                                                    }`}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                                <p className="text-xs font-bold text-white/80 mt-1">days this month</p>
                            </div>
                            
                            {/* Progress Bar */}
                            <div className="space-y-2">
                                <div className="flex justify-between text-[9px] font-bold text-white/70">
                                    <span>Progress</span>
                                    <span>{Math.round((monthlyStreak / maxStreak) * 100)}%</span>
                                </div>
                                <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.min((monthlyStreak / maxStreak) * 100, 100)}%` }}
                                        transition={{ duration: 1.5, delay: 0.8, ease: "easeOut" }}
                                        className="h-full bg-gradient-to-r from-yellow-300 to-white rounded-full"
                                    />
                                </div>
                            </div>
                            
                            {/* Tip */}
                            <p className="text-[9px] font-medium text-white/60 mt-4 leading-relaxed">
                                💡 Keep attending classes daily to maintain your streak! Resets at the start of each month.
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;
