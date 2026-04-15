import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, GraduationCap, Building2, TrendingUp, ArrowUpRight, ShieldAlert, FileText, Download, Activity, LayoutGrid, Wifi, WifiOff, FileSpreadsheet, Zap, RefreshCw } from 'lucide-react';
import {
    ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Cell, PieChart, Pie
} from 'recharts';
import api, { analyticsAPI, classAPI, marksAPI, reportAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useRealtimeAttendance, useRealtimeEnrollment, useRealtimeUsers, useRealtimeClasses, useRealtimeAnalytics, useRefetchOnUpdate } from '../../utils/socketHooks';
import toast from 'react-hot-toast';
import useDepartments from '../../hooks/useDepartments';
import { toCanonicalDepartment } from '../../utils/departments';

const StatCard = ({ title, value, icon: Icon, color, delay, change, trend }) => (
    <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="group relative overflow-hidden glass-card h-full"
    >
        <div className="absolute top-0 right-0 -mr-4 -mt-4 w-16 h-16 sm:w-24 sm:h-24 rounded-full opacity-10 group-hover:scale-150 transition-transform duration-700 blur-2xl" style={{ backgroundColor: color }} />

        <div className="flex flex-col h-full justify-between gap-3 sm:gap-4">
            <div className="flex items-start justify-between">
                <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-[1.25rem] transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg" style={{ backgroundColor: `${color}15`, color }}>
                    <Icon className="w-5 h-5 sm:w-[22px] sm:h-[22px]" strokeWidth={2.5} />
                </div>
                {change && (
                    <div className={`flex items-center space-x-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${trend === 'down' ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                        {trend === 'down' ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />}
                        <span>{change}%</span>
                    </div>
                )}
            </div>

            <div>
                <p className="text-slate-400 dark:text-slate-500 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mb-0.5 sm:mb-1">{title}</p>
                <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter tabular-nums">{value}</h3>
            </div>
        </div>
    </motion.div>
);

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [downloadingReport, setDownloadingReport] = useState(false);
    const [adminReports, setAdminReports] = useState({
        faculty: null,
        studentReport: null,
        marks: []
    });
    const { isConnected } = useSocket();
    const { departments } = useDepartments();
    
    // Real-time hooks
    const { attendanceUpdate } = useRealtimeAttendance();
    const { enrollmentUpdate } = useRealtimeEnrollment();
    const { userUpdate } = useRealtimeUsers();
    const { classUpdate } = useRealtimeClasses();
    const { analyticsUpdate } = useRealtimeAnalytics();

    const fetchAdminReports = useCallback(async () => {
        try {
            const [facultyResult, studentResult, classesResult] = await Promise.allSettled([
                analyticsAPI.getFacultyAnalytics(),
                reportAPI.getOverall(),
                classAPI.getAll()
            ]);

            // Validate and extract data safely
            const classes = classesResult.status === 'fulfilled' && Array.isArray(classesResult.value?.data)
                ? classesResult.value.data.filter(cls => cls && cls._id) // Filter invalid entries
                : [];

            const marksResults = await Promise.allSettled(
                classes.map((cls) => marksAPI.getByClass(cls._id)
                    .then((res) => Array.isArray(res.data) ? res.data : [])
                    .catch(() => []) // Handle individual failures
                )
            );

            const marksRecords = marksResults
                .filter((result) => result.status === 'fulfilled')
                .flatMap((result) => (Array.isArray(result.value) ? result.value : []))
                .filter(mark => mark && mark._id); // Filter invalid marks

            // Validate faculty data
            const facultyData = facultyResult.status === 'fulfilled' ? facultyResult.value?.data : null;
            
            // Validate student report data
            const studentData = studentResult.status === 'fulfilled' ? studentResult.value?.data : null;

            setAdminReports({
                faculty: facultyData,
                studentReport: studentData,
                marks: marksRecords
            });
        } catch (error) {
            console.error('Error fetching admin reports:', error);
            // Set empty state on error to prevent crashes
            setAdminReports({
                faculty: null,
                studentReport: null,
                marks: []
            });
        }
    }, []);

    const fetchStats = useCallback(async () => {
        try {
            const { data } = await reportAPI.getInstitutionStats();
            // Validate stats data structure
            const validatedStats = {
                avgAttendance: Number(data?.avgAttendance || 0),
                departmentTrends: Array.isArray(data?.departmentTrends) ? data.departmentTrends : [],
                monthlyTrends: Array.isArray(data?.monthlyTrends) ? data.monthlyTrends : []
            };
            setStats(validatedStats);
        } catch (error) {
            console.error('Error fetching institutional stats:', error);
            // Set default stats on error
            setStats({
                avgAttendance: 0,
                departmentTrends: [],
                monthlyTrends: []
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStats();
        fetchAdminReports();
    }, [fetchStats, fetchAdminReports]);

    // Refetch on real-time updates
    useRefetchOnUpdate(fetchStats, attendanceUpdate, 1000);
    useRefetchOnUpdate(fetchStats, enrollmentUpdate, 1000);
    useRefetchOnUpdate(fetchStats, userUpdate, 1000);
    useRefetchOnUpdate(fetchStats, classUpdate, 1000);
    useRefetchOnUpdate(fetchStats, analyticsUpdate, 1000);

    const totalStudentsFromReport = Number(adminReports?.studentReport?.totalStudents || 0);
    const totalFacultyFromReport = Number(
        adminReports?.faculty?.totalFaculty ||
        adminReports?.faculty?.facultyCount ||
        adminReports?.faculty?.stats?.totalFaculty ||
        0
    );
    const totalMarksRecords = Array.isArray(adminReports?.marks) ? adminReports.marks.length : 0;

    // Download institution report
    const handleDownloadReport = async (format = 'pdf') => {
        setDownloadingReport(true);
        const toastId = toast.loading(`Generating ${format.toUpperCase()} report...`);
        try {
            const response = await api.get('/reports/institution/download', {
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
            link.download = `institution-report-${new Date().toISOString().split('T')[0]}.${extension}`;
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

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 sm:gap-6 pb-2">
                <div className="space-y-1 sm:space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="inline-flex items-center space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-purple-500/10 dark:from-blue-500/5 dark:to-purple-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">
                            <Zap className="w-3 h-3" />
                            <span>Admin Control Center</span>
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
                        ADMIN<br /><span className="premium-gradient-text">DASHBOARD</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm lg:text-lg font-medium max-w-xl leading-relaxed">
                        Overview of attendance records, students, and teaching staff across all departments.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2 sm:gap-3">
                    {/* Download Reports Section */}
                    <div className="flex gap-2 bg-white/40 dark:bg-white/5 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border border-white/20 backdrop-blur-sm">
                        <button 
                            onClick={() => handleDownloadReport('pdf')}
                            disabled={downloadingReport}
                            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <FileText className="w-3.5 h-3.5" strokeWidth={2.5} />
                            <span>PDF</span>
                        </button>
                        <button 
                            onClick={() => handleDownloadReport('xlsx')}
                            disabled={downloadingReport}
                            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={2.5} />
                            <span>Excel</span>
                        </button>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex gap-2 bg-white/40 dark:bg-white/5 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border border-white/20">
                        <button 
                            onClick={() => navigate('/admin/reports')}
                            className="flex items-center justify-center px-3 sm:px-4 lg:px-5 py-2 sm:py-2.5 bg-slate-900 dark:bg-white dark:text-black text-white rounded-lg sm:rounded-xl font-bold text-[10px] sm:text-xs transition-all active:scale-95 hover:shadow-2xl hover:shadow-black/20 group"
                        >
                            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 group-hover:translate-y-0.5 transition-transform" /> 
                            <span className="whitespace-nowrap hidden sm:inline">Reports</span>
                        </button>
                        <button 
                            onClick={() => navigate('/admin/users')}
                            className="flex items-center justify-center px-3 sm:px-4 lg:px-5 py-2 sm:py-2.5 bg-blue-600 text-white rounded-lg sm:rounded-xl font-bold text-[10px] sm:text-xs transition-all active:scale-95 hover:shadow-2xl hover:shadow-blue-500/30"
                        >
                            <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5" /> 
                            <span className="whitespace-nowrap hidden sm:inline">Manage</span>
                        </button>
                        <button 
                            onClick={() => {
                                fetchStats();
                                fetchAdminReports();
                            }}
                            className="flex items-center justify-center px-3 py-2 sm:py-2.5 bg-indigo-600 text-white rounded-lg sm:rounded-xl font-bold text-[10px] sm:text-xs transition-all active:scale-95 hover:shadow-2xl hover:shadow-indigo-500/30"
                            title="Refresh Data"
                        >
                            <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Bento Grid - Core Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-6">
                <StatCard
                    title="Total Students"
                    value={stats?.totalStudents || totalStudentsFromReport || 0}
                    icon={Users}
                    color="#3b82f6"
                    delay={0.1}
                    change="5"
                />
                <StatCard
                    title="Teaching Staff"
                    value={stats?.facultyStrength || totalFacultyFromReport || 0}
                    icon={GraduationCap}
                    color="#8b5cf5"
                    delay={0.2}
                    change="2"
                />
                <StatCard title="Avg. Attendance" value={`${stats?.avgAttendance || 0}%`} icon={Activity} color="#10b981" delay={0.3} change="1.5" />
                <StatCard title="Marks Records" value={totalMarksRecords} icon={FileText} color="#0ea5e9" delay={0.4} change="4" />
                <StatCard title="Portal Alerts" value={stats?.criticalAlerts || 0} icon={ShieldAlert} color="#ef4444" delay={0.5} change="3" trend="down" />
            </div>

            {/* Secondary Layer - Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                {/* Departmental Performance */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5, duration: 0.8 }}
                    className="lg:col-span-2 glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2rem] lg:rounded-[2.5rem] relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-32 sm:w-64 h-32 sm:h-64 bg-indigo-500/5 blur-3xl -mr-10 sm:-mr-20 -mt-10 sm:-mt-20 group-hover:scale-150 transition-transform duration-1000" />

                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6 sm:mb-10 relative z-10">
                        <div className="space-y-1">
                            <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 dark:text-white flex items-center">
                                <Building2 className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 text-blue-500" /> Dept. Performance
                            </h3>
                            <p className="text-[9px] sm:text-xs text-slate-500 font-medium tracking-wide italic opacity-80">Overview of attendance and alerts by department</p>
                        </div>
                        <div className="flex gap-3 sm:gap-4 flex-wrap">
                            <div className="flex items-center space-x-1.5 sm:space-x-2 text-[9px] sm:text-[10px] font-black uppercase text-slate-400 group/label">
                                <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.4)]"></span>
                                <span>Attendance</span>
                            </div>
                            <div className="flex items-center space-x-1.5 sm:space-x-2 text-[9px] sm:text-[10px] font-black uppercase text-slate-400 group/label">
                                <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.4)]"></span>
                                <span>Low Attendance</span>
                            </div>
                        </div>
                    </div>

                    <div className="h-[200px] sm:h-[250px] lg:h-[300px] relative z-10 pr-0 sm:pr-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={(stats?.departmentTrends || []).map((trend) => ({
                                    ...trend,
                                    dept: toCanonicalDepartment(trend.dept, departments)
                                }))}
                                layout="vertical"
                                barGap={8}
                                margin={{ left: 0, right: 10 }}
                            >
                                <XAxis type="number" hide />
                                <YAxis dataKey="dept" type="category" axisLine={false} tickLine={false} fontSize={10} width={80} tick={{ fill: 'currentColor', fontWeight: 700, opacity: 0.7 }} />
                                <RechartsTooltip
                                    cursor={{fill: 'rgba(255,255,255,0.05)', radius: 10}}
                                    contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(15,23,42,0.9)', backdropBlur: '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.3)', color: '#fff', fontSize: '12px' }}
                                />
                                <Bar dataKey="attendance" fill="#3b82f6" radius={[0, 8, 8, 0]} barSize={12} animationDuration={2000} />
                                <Bar dataKey="risk" fill="#fb7185" radius={[0, 8, 8, 0]} barSize={12} animationDuration={2500} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>

                {/* Risk Distribution - Pie */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6, duration: 0.8 }}
                    className="glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2rem] lg:rounded-[2.5rem] flex flex-col items-center justify-between"
                >
                    <div className="w-full">
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 dark:text-white mb-1 sm:mb-2 tracking-tight">Attendance Categories</h3>
                        <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 sm:mb-8">Student Status Distribution</p>
                    </div>

                    <div className="h-48 sm:h-56 lg:h-64 w-full relative">
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="text-center">
                                <span className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-800 dark:text-white leading-none block">{stats?.totalStudents || 0}</span>
                                <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-widest text-slate-400">Total Students</span>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={stats?.riskDistribution || []}
                                    innerRadius="60%"
                                    outerRadius="80%"
                                    paddingAngle={10}
                                    dataKey="value"
                                    animationDuration={1500}
                                    stroke="none"
                                >
                                    {(stats?.riskDistribution || []).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <RechartsTooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="w-full space-y-2 sm:space-y-3 mt-3 sm:mt-4">
                        {(stats?.riskDistribution || []).map((item) => (
                            <div key={item.name} className="flex justify-between items-center px-2 sm:px-4 py-1.5 sm:py-2 hover:bg-white/5 rounded-lg sm:rounded-xl transition-colors group cursor-default">
                                <div className="flex items-center">
                                    <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full mr-2 sm:mr-3 shadow-lg group-hover:scale-125 transition-transform" style={{ backgroundColor: item.color, boxShadow: `0 0 10px ${item.color}40` }} />
                                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors uppercase tracking-wider">{item.name}</span>
                                </div>
                                <span className="text-[10px] sm:text-xs font-black text-slate-900 dark:text-white tracking-widest">{item.value}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>

            {/* Audit Log Section */}
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7, duration: 1 }}
                className="glass-panel rounded-2xl sm:rounded-[2rem] lg:rounded-[2.5rem] p-3 sm:p-4 lg:p-8"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-8">
                    <div className="space-y-1">
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-slate-800 dark:text-white flex items-center">
                            Recent Logged Users
                        </h3>
                    </div>
                    <button 
                        onClick={() => navigate('/admin/users')}
                        className="px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-indigo-500/10 text-indigo-500 text-[10px] sm:text-xs font-black uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all duration-300 text-center"
                    >
                        <span className="hidden xs:inline">Detailed info about</span> Logged Users
                    </button>
                </div>

                {/* Mobile Card View */}
                <div className="block sm:hidden space-y-3">
                    {(stats?.recentUsers || []).map((log, i) => (
                        <div key={i} className="p-3 bg-white/30 dark:bg-white/5 rounded-xl border border-white/20 dark:border-white/5">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                                        <Activity className="w-4 h-4" strokeWidth={3} />
                                    </div>
                                    <span className="font-bold text-sm text-slate-800 dark:text-white">{log.role}</span>
                                </div>
                                <span className="px-2 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[8px] font-black uppercase tracking-[0.1em] border border-emerald-500/20">
                                    Active
                                </span>
                            </div>
                            <div className="space-y-1 pl-10">
                                <div className="flex items-center space-x-2">
                                    <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[7px] font-black">{log.name?.charAt(0)}</div>
                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{log.name}</span>
                                </div>
                                 <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{toCanonicalDepartment(log.department, departments) || 'N/A'}</p>
                                <p className="text-[9px] font-bold text-slate-400 italic">
                                    {new Date(log.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden sm:block responsive-table-container overflow-x-auto">
                    <table className="w-full text-left border-separate border-spacing-y-2 sm:border-spacing-y-3 min-w-[600px]">
                        <thead>
                            <tr className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] sm:tracking-[0.2em]">
                                <th className="px-3 sm:px-5 pb-2">Role</th>
                                <th className="px-3 sm:px-5 pb-2">User Name</th>
                                <th className="px-3 sm:px-5 pb-2">Department</th>
                                <th className="px-3 sm:px-5 pb-2">Login time</th>
                                <th className="px-3 sm:px-5 pb-2">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats?.recentUsers || []).map((log, i) => (
                                <tr key={i} className="group transition-all duration-300">
                                    <td className="px-3 sm:px-5 py-3 sm:py-5 bg-white/30 dark:bg-white/5 first:rounded-l-xl sm:first:rounded-l-[1.5rem] last:rounded-r-xl sm:last:rounded-r-[1.5rem] border-y border-white/20 dark:border-white/5 border-l group-hover:bg-white/60 dark:group-hover:bg-white/10 transition-colors">
                                        <div className="flex items-center space-x-2 sm:space-x-3">
                                            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                                                <Activity className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
                                            </div>
                                            <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-white tracking-tight">{log.role} Activity</span>
                                        </div>
                                    </td>
                                    <td className="px-3 sm:px-5 py-3 sm:py-5 bg-white/30 dark:bg-white/5 border-y border-white/20 dark:border-white/5 group-hover:bg-white/60 dark:group-hover:bg-white/10 transition-colors">
                                        <div className="flex items-center space-x-2">
                                            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[7px] sm:text-[8px] font-black">{log.name?.charAt(0)}</div>
                                            <span className="text-[10px] sm:text-xs font-bold text-slate-500 tracking-tight">{log.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-3 sm:px-5 py-3 sm:py-5 bg-white/30 dark:bg-white/5 border-y border-white/20 dark:border-white/5 group-hover:bg-white/60 dark:group-hover:bg-white/10 transition-colors">
                                        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400">{toCanonicalDepartment(log.department, departments) || 'N/A'}</span>
                                    </td>
                                    <td className="px-3 sm:px-5 py-3 sm:py-5 bg-white/30 dark:bg-white/5 border-y border-white/20 dark:border-white/5 group-hover:bg-white/60 dark:group-hover:bg-white/10 transition-colors text-[9px] sm:text-[10px] font-bold text-slate-400 italic">
                                        {new Date(log.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                    <td className="px-3 sm:px-5 py-3 sm:py-5 bg-white/30 dark:bg-white/5 border-y border-white/20 dark:border-white/5 border-r first:rounded-l-xl sm:first:rounded-l-[1.5rem] last:rounded-r-xl sm:last:rounded-r-[1.5rem] group-hover:bg-white/60 dark:group-hover:bg-white/10 transition-colors">
                                        <span className="px-2 sm:px-4 py-1 sm:py-1.5 bg-emerald-500/10 text-emerald-500 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-[0.1em] border border-emerald-500/20">
                                            Active
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        </div>
    );
};

export default AdminDashboard;
