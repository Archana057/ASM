import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar as CalendarIcon, Filter, CheckCircle2, XCircle, Clock, ChevronRight, BookOpen, Layers, Download, TrendingUp, User, Monitor, Wifi, WifiOff, AlertCircle, Bell } from 'lucide-react';
import api, { attendanceAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { useRealtimeAttendance, useRefetchOnUpdate } from '../../utils/socketHooks';

const StudentAttendance = () => {
    const { user } = useAuth();
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [filter, setFilter] = useState('All');
    const [stats, setStats] = useState({ total: 0, present: 0, absent: 0, late: 0 });
    const [absenceNotifications, setAbsenceNotifications] = useState([]);
    const { attendanceUpdate } = useRealtimeAttendance();

    const fetchHistory = useCallback(async () => {
        try {
            const { data } = await attendanceAPI.getStudentAttendance();
            
            // Filter for only the student's department subjects
            const departmentData = (Array.isArray(data) ? data : []).filter(item => {
                const subjectDept = item.classId?.department || item.classId?.subjectId?.department;
                return !subjectDept || subjectDept === user?.department;
            });
            
            const mappedHistory = departmentData.map(item => {
                const facultyCandidates = [
                    item.markedBy?.name,
                    item.markedByName,
                    item.classId?.facultyId?.name,
                    item.facultyName
                ];
                const facultyName = facultyCandidates.find((faculty) => {
                    const normalized = String(faculty || '').trim().toLowerCase();
                    return normalized && normalized !== 'name' && normalized !== 'faculty';
                }) || 'Faculty Name';

                return {
                    date: item.date,
                    class:
                        item.classId?.subject ||
                        item.classId?.name ||
                        item.classId?.className ||
                        item.classId?.subjectId?.name ||
                        item.className ||
                        item.subject ||
                        'Subject Not Assigned',
                    subjectCode: item.classId?.subjectId?.code || item.classId?.code || item.subjectCode || '',
                    type: item.method || 'Manual',
                    mode: item.mode || (item.method === 'Biometric' ? 'Offline' : 'Online'),
                    status: item.status,
                    time: new Date(item.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
                    faculty: facultyName,
                    facultyId: item.markedBy?._id || item.classId?.facultyId?._id,
                    department: item.classId?.department || item.classId?.subjectId?.department || user?.department
                };
            });
            setHistory(mappedHistory);
            
            const total = mappedHistory.length;
            const present = mappedHistory.filter(h => h.status === 'Present').length;
            const absent = mappedHistory.filter(h => h.status === 'Absent').length;
            const late = mappedHistory.filter(h => h.status === 'Late').length;
            setStats({ total, present, absent, late });
            
            const recentAbsences = mappedHistory
                .filter(h => h.status === 'Absent')
                .slice(0, 5);
            setAbsenceNotifications(recentAbsences);
        } catch (error) {
            console.error('Error fetching attendance history:', error);
            toast.error('Failed to load attendance history');
        } finally {
            setLoading(false);
        }
    }, [user?.department]);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    useRefetchOnUpdate(fetchHistory, attendanceUpdate, 500);

    const filteredHistory = filter === 'All' ? history : history.filter(h => h.status === filter);

    const handleDownloadReport = async (format = 'pdf') => {
        const userId = user?._id || user?.id;
        if (!userId) {
            toast.error('User ID not found');
            return;
        }
        
        setDownloading(true);
        const toastId = toast.loading(`Generating ${format.toUpperCase()} report...`);
        try {
            const response = await api.get(`/reports/student/${userId}`, {
                params: { format },
                responseType: 'blob'
            });
            
            const blob = new Blob([response.data], { 
                type: format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `attendance-report-${user.name || 'student'}.${format}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            
            toast.success(`Report downloaded successfully!`, { id: toastId });
        } catch (error) {
            console.error('Download error:', error);
            toast.error(error.response?.data?.message || 'Failed to download report', { id: toastId });
        } finally {
            setDownloading(false);
        }
    };

    const attendancePercentage = stats.total > 0 ? ((stats.present / stats.total) * 100).toFixed(1) : 0;
    const isEligible = parseFloat(attendancePercentage) >= 75;

    return (
        <div className="space-y-6 sm:space-y-8 lg:space-y-12 pb-10 sm:pb-20 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col lg:flex-row justify-between lg:items-end gap-4 sm:gap-6 lg:gap-8 pb-2 sm:pb-4">
                <div className="space-y-1 sm:space-y-2">
                    <div className="inline-flex items-center space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">
                        <CalendarIcon className="w-3 h-3" />
                        <span>My Attendance</span>
                    </div>
                    <h1 className="text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                        Attendance<br /><span className="premium-gradient-text">Records</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm lg:text-base font-medium max-w-xl leading-relaxed">
                        View your attendance history for <span className="font-bold text-blue-600">{user?.department || 'your department'}</span> subjects
                    </p>
                </div>
                
                {/* Download Report Button */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button 
                        onClick={() => handleDownloadReport('pdf')}
                        disabled={downloading}
                        className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-xl sm:rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {downloading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Download className="w-4 h-4" strokeWidth={2.5} />
                        )}
                        <span>Download PDF</span>
                    </button>
                    <button 
                        onClick={() => handleDownloadReport('xlsx')}
                        disabled={downloading}
                        className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-emerald-600 text-white rounded-xl sm:rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {downloading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Download className="w-4 h-4" strokeWidth={2.5} />
                        )}
                        <span>Download Excel</span>
                    </button>
                </div>
            </div>
            
            {/* Absence Notifications Banner */}
            {absenceNotifications.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl sm:rounded-2xl p-4 sm:p-5"
                >
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-rose-100 dark:bg-rose-500/20 rounded-lg">
                            <Bell className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-bold text-rose-700 dark:text-rose-400">Recent Absences</h4>
                            <p className="text-xs text-rose-600/70 dark:text-rose-400/70 mt-1">
                                You were marked absent in {absenceNotifications.length} recent class{absenceNotifications.length > 1 ? 'es' : ''}. 
                                Contact your faculty if this is incorrect.
                            </p>
                        </div>
                    </div>
                </motion.div>
            )}
            
            {/* Stats Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <div className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl">
                    <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Total Classes</p>
                    <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                <div className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl">
                    <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">Present</p>
                    <p className="text-2xl sm:text-3xl font-black text-emerald-600">{stats.present}</p>
                </div>
                <div className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl">
                    <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">Absent</p>
                    <p className="text-2xl sm:text-3xl font-black text-rose-600">{stats.absent}</p>
                </div>
                <div className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl">
                    <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-blue-500 mb-1">Attendance %</p>
                    <p className={`text-2xl sm:text-3xl font-black ${parseFloat(attendancePercentage) >= 75 ? 'text-emerald-600' : 'text-rose-600'}`}>{attendancePercentage}%</p>
                </div>
                <div className={`glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl col-span-2 lg:col-span-1 ${isEligible ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20' : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20'}`}>
                    <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Exam Status</p>
                    <div className="flex items-center gap-2">
                        {isEligible ? (
                            <>
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                <span className="text-lg font-black text-emerald-600">Eligible</span>
                            </>
                        ) : (
                            <>
                                <AlertCircle className="w-5 h-5 text-rose-600" />
                                <span className="text-lg font-black text-rose-600">At Risk</span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="glass-panel p-3 sm:p-6 lg:p-10 rounded-xl sm:rounded-2xl lg:rounded-[2rem] border border-indigo-100/70 dark:border-indigo-500/20 shadow-2xl bg-gradient-to-br from-white/80 via-indigo-50/40 to-blue-50/30 dark:from-white/5 dark:via-indigo-500/5 dark:to-blue-500/5 relative overflow-hidden">
                <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 sm:gap-6 lg:gap-8 mb-6 sm:mb-8">
                      <div className="flex items-center space-x-3 sm:space-x-4">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-xl sm:rounded-2xl bg-slate-900 dark:bg-white flex items-center justify-center text-white dark:text-slate-950 shadow-xl">
                            <Layers className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h3 className="text-base sm:text-xl font-black text-slate-800 dark:text-white">Attendance Records</h3>
                            <p className="text-[10px] text-slate-500">{user?.department} Department Classes</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 sm:gap-2 bg-slate-100 dark:bg-white/5 rounded-xl sm:rounded-2xl p-1 sm:p-1.5 border border-slate-200/50 dark:border-white/5 shadow-inner">
                        {['All', 'Present', 'Absent', 'Late'].map((f) => (
                            <button 
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`flex-shrink-0 px-3 sm:px-5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all duration-300 ${
                                    filter === f 
                                        ? 'bg-white dark:bg-white/10 text-blue-600 dark:text-white shadow-lg' 
                                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                                }`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Mobile Card View */}
                <div className="block lg:hidden space-y-3">
                    {loading ? (
                        [1, 2, 3, 4, 5].map(i => <div key={i} className="h-32 rounded-xl bg-slate-100 dark:bg-white/5 animate-pulse" />)
                    ) : filteredHistory.length === 0 ? (
                        <div className="p-8 text-center">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No records found</p>
                        </div>
                    ) : filteredHistory.map((record, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-white/30 dark:border-white/5"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                    <p className="font-bold text-sm text-slate-900 dark:text-white">{record.class}</p>
                                    {record.subjectCode && (
                                        <p className="text-[9px] text-slate-400 font-medium">{record.subjectCode}</p>
                                    )}
                                </div>
                                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase ${
                                    record.status === 'Present' ? 'bg-emerald-500/10 text-emerald-600' :
                                    record.status === 'Late' ? 'bg-amber-500/10 text-amber-600' :
                                    'bg-rose-500/10 text-rose-600'
                                }`}>
                                    {record.status === 'Present' ? <CheckCircle2 className="w-3 h-3" /> : 
                                     record.status === 'Late' ? <Clock className="w-3 h-3" /> : 
                                     <XCircle className="w-3 h-3" />}
                                    {record.status}
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2 text-[10px]">
                                <div className="flex items-center gap-1.5 text-slate-500">
                                    <CalendarIcon className="w-3 h-3" />
                                    <span>{new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                                    <span>•</span>
                                    <span>{record.time}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-500 justify-end">
                                    {record.mode === 'Online' ? (
                                        <Wifi className="w-3 h-3 text-blue-500" />
                                    ) : (
                                        <Monitor className="w-3 h-3 text-indigo-500" />
                                    )}
                                    <span className="font-medium">{record.mode}</span>
                                </div>
                            </div>
                            
                            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[10px]">
                                <div className="flex items-center gap-1.5 text-slate-500">
                                    <User className="w-3 h-3" />
                                    <span>Marked by: <span className="font-semibold text-slate-700 dark:text-slate-300">{record.faculty}</span></span>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden lg:block responsive-table-container">
                    <table className="w-full border-separate border-spacing-y-2">
                        <thead>
                            <tr className="text-left text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                <th className="py-2 px-4">Date & Time</th>
                                <th className="py-2 px-4">Subject</th>
                                <th className="py-2 px-4">Mode</th>
                                <th className="py-2 px-4">Marked By</th>
                                <th className="py-2 px-4 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            <AnimatePresence mode="popLayout">
                                {filteredHistory.map((record, index) => (
                                    <motion.tr 
                                        layout
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ delay: index * 0.03, duration: 0.5 }}
                                        key={index} 
                                        className="group transition-all duration-300"
                                    >
                                        <td className="py-4 px-4 bg-white/60 dark:bg-white/5 first:rounded-l-xl last:rounded-r-xl border-y border-l border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/5 flex items-center justify-center text-slate-500">
                                                    <CalendarIcon size={18} strokeWidth={2} />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900 dark:text-white text-sm">
                                                        {new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                    </div>
                                                    <div className="text-[10px] font-medium text-blue-500">{record.time}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-4 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <div>
                                                <span className="font-bold text-slate-800 dark:text-white text-sm">{record.class}</span>
                                                {record.subjectCode && (
                                                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">{record.subjectCode}</p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-4 px-4 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase ${
                                                record.mode === 'Online' 
                                                    ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600' 
                                                    : 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600'
                                            }`}>
                                                {record.mode === 'Online' ? (
                                                    <Wifi className="w-3 h-3" />
                                                ) : (
                                                    <Monitor className="w-3 h-3" />
                                                )}
                                                {record.mode}
                                            </div>
                                        </td>
                                        <td className="py-4 px-4 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-white/10 flex items-center justify-center">
                                                    <User className="w-3.5 h-3.5 text-slate-500" />
                                                </div>
                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{record.faculty}</span>
                                            </div>
                                        </td>
                                        <td className="py-4 px-4 bg-white/60 dark:bg-white/5 border-y border-r border-white/40 dark:border-white/5 last:rounded-r-xl group-hover:bg-white dark:group-hover:bg-white/10 transition-colors text-right">
                                            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-bold uppercase shadow-sm border ${
                                                record.status === 'Present' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-500/20' : 
                                                record.status === 'Absent' ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-500/20' : 
                                                'bg-amber-50 dark:bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-500/20'
                                            }`}>
                                                {record.status === 'Present' && <CheckCircle2 size={14} strokeWidth={2.5} />}
                                                {record.status === 'Absent' && <XCircle size={14} strokeWidth={2.5} />}
                                                {record.status === 'Late' && <Clock size={14} strokeWidth={2.5} />}
                                                {record.status}
                                            </div>
                                        </td>
                                    </motion.tr>
                                ))}
                            </AnimatePresence>
                        </tbody>
                    </table>
                    
                    {filteredHistory.length === 0 && (
                        <div className="py-16 text-center">
                            <div className="w-20 h-20 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-slate-100 dark:border-white/5">
                                <Filter size={32} className="text-slate-300 dark:text-slate-600" />
                            </div>
                            <h4 className="text-xl font-bold text-slate-800 dark:text-white">No attendance records found</h4>
                            <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">Try adjusting your filter or check back later.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default StudentAttendance;
