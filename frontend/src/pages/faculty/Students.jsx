import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, TrendingUp, MoreVertical, ShieldAlert, Mail, Bell, Activity, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useRealtimeAttendance, useRealtimeEnrollment, useRefetchOnUpdate } from '../../utils/socketHooks';

const FacultyStudents = () => {
    const navigate = useNavigate();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showFilterMenu, setShowFilterMenu] = useState(false);
    const [riskFilter, setRiskFilter] = useState('All');
    const [attendanceFilter, setAttendanceFilter] = useState('All');
    const [activeMenuStudentId, setActiveMenuStudentId] = useState(null);

    // Real-time hooks for data updates
    const { attendanceUpdate } = useRealtimeAttendance();
    const { enrollmentUpdate } = useRealtimeEnrollment();

    const fetchStudents = useCallback(async () => {
        try {
            const { data } = await api.get('/analytics/faculty');
            const studentMonitoringData = Array.isArray(data?.studentMonitoringData) ? data.studentMonitoringData : [];
            setStudents(studentMonitoringData.map((s, index) => ({
                id: s.id || s._id || s.studentId?._id || `student-${index}`,
                name: s.name || s.studentId?.name || 'Unknown Student',
                rollNumber: String(s.roll || s.rollNumber || s.collegeId || s.studentId?.rollNumber || s.studentId?.collegeId || 'N/A'),
                attendance: Number.isFinite(Number(s.attendance)) ? Number(s.attendance) : 0,
                risk: String(s.risk || 'Low').toLowerCase().replace(/^\w/, c => c.toUpperCase()),
                email: s.email || s.studentId?.email || ''
            })));
        } catch (error) {
            console.error('Error fetching students monitoring:', error);
            toast.error('Failed to load student attendance register');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);

    // Refetch on real-time updates
    useRefetchOnUpdate(fetchStudents, attendanceUpdate, 1000);
    useRefetchOnUpdate(fetchStudents, enrollmentUpdate, 1000);

    const filteredStudents = students.filter(student => {
        const normalizedSearch = searchTerm.trim().toLowerCase();
        const matchesSearch = !normalizedSearch ||
            (student.name || '').toLowerCase().includes(normalizedSearch) ||
            (student.rollNumber || '').toLowerCase().includes(normalizedSearch);
        const matchesRisk = riskFilter === 'All' || student.risk === riskFilter;
        const matchesAttendance =
            attendanceFilter === 'All' ||
            (attendanceFilter === 'Below 75%' && student.attendance < 75) ||
            (attendanceFilter === '75% and above' && student.attendance >= 75);
        return matchesSearch && matchesRisk && matchesAttendance;
    });

    const handleSendAlert = (student) => {
        toast.success(`Risk alert dispatched to ${student.name}`);
    };

    const handleViewStatistics = (student) => {
        navigate(`/faculty/reports?student=${encodeURIComponent(student.id)}`);
    };

    const handleSendEmail = (student) => {
        if (!student.email) {
            toast.error('Student email not available');
            return;
        }
        const subject = encodeURIComponent('Attendance Notice');
        const body = encodeURIComponent(`Hi ${student.name},\n\nYour current attendance is ${student.attendance}%. Please ensure regular attendance.`);
        window.location.href = `mailto:${student.email}?subject=${subject}&body=${body}`;
    };

    const clearFilters = () => {
        setRiskFilter('All');
        setAttendanceFilter('All');
    };

    return (
        <div className="space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 dark:bg-blue-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                        <Activity size={12} />
                        <span>Student Register</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Student<br /><span className="premium-gradient-text">Attendance Register</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        View student attendance records and identify students with attendance shortage.
                    </p>
                </div>
            </div>

            <div className="glass-panel p-6 sm:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                <div className="flex flex-col lg:flex-row justify-between items-center gap-8 mb-12">
                     <div className="relative w-full lg:w-[500px] group">
                        <input 
                            type="text" 
                            placeholder="Search by student name or roll number..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-16 pr-8 py-5 rounded-[2.5rem] bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-bold text-sm shadow-inner transition-all placeholder:text-slate-400"
                        />
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={24} />
                    </div>

                    <div className="relative flex bg-slate-100 dark:bg-white/5 rounded-[2.5rem] p-2 border border-slate-200/50 dark:border-white/5 shadow-inner">
                        <button
                            onClick={() => setShowFilterMenu(prev => !prev)}
                            className="flex items-center gap-3 px-8 py-4 bg-white dark:bg-white/10 text-slate-900 dark:text-white rounded-[2.5rem] text-[10px] font-black uppercase tracking-widest shadow-2xl border border-slate-100 dark:border-white/5 transition-all"
                        >
                            <Filter size={18} />
                            <span>Attendance Filters</span>
                        </button>
                        <AnimatePresence>
                            {showFilterMenu && (
                                <motion.div
                                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                                    className="absolute right-0 top-full mt-3 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xl z-20"
                                >
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Risk Level</label>
                                    <select
                                        value={riskFilter}
                                        onChange={(e) => setRiskFilter(e.target.value)}
                                        className="w-full mb-4 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-700 dark:text-white text-sm font-bold"
                                    >
                                        <option value="All">All Risks</option>
                                        <option value="High">High Risk</option>
                                        <option value="Medium">Medium Risk</option>
                                        <option value="Low">Low Risk</option>
                                    </select>

                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Attendance</label>
                                    <select
                                        value={attendanceFilter}
                                        onChange={(e) => setAttendanceFilter(e.target.value)}
                                        className="w-full mb-4 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-slate-700 dark:text-white text-sm font-bold"
                                    >
                                        <option value="All">All</option>
                                        <option value="Below 75%">Below 75%</option>
                                        <option value="75% and above">75% and above</option>
                                    </select>

                                    <button
                                        onClick={clearFilters}
                                        className="w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-blue-600 bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 transition-colors"
                                    >
                                        Clear Filters
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                <div className="responsive-table-container">
                    <table className="w-full border-separate border-spacing-y-4">
                        <thead>
                            <tr className="text-left text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em]">
                                <th className="py-2 px-8">Student Details</th>
                                <th className="py-2 px-8">Attendance Progress</th>
                                <th className="py-2 px-8 text-center">Status</th>
                                <th className="py-2 px-8 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                [1, 2, 3].map(i => (
                                    <tr key={i}><td colSpan="4" className="h-20 bg-slate-100 dark:bg-white/5 animate-pulse rounded-2xl mb-4"></td></tr>
                                ))
                            ) : filteredStudents.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="py-20 text-center">
                                        <p className="text-slate-400 font-black uppercase tracking-widest text-xs">No students found.</p>
                                    </td>
                                </tr>
                            ) : filteredStudents.map((student, index) => (
                                <motion.tr 
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: index * 0.05 }}
                                    key={student.id} 
                                    className="group transition-all duration-500"
                                >
                                    <td className="py-6 px-8 bg-white/60 dark:bg-white/5 first:rounded-l-[2.5rem] last:rounded-r-[2.5rem] border-y border-white/40 dark:border-white/5 border-l group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-5">
                                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500/10 to-indigo-500/10 p-0.5 border border-blue-500/20 group-hover:scale-110 transition-transform duration-500">
                                                <div className="w-full h-full rounded-[0.9rem] bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 font-black text-xl">
                                                    {student.name.charAt(0)}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="font-black text-slate-900 dark:text-white text-lg tracking-tight uppercase leading-none mb-1">{student.name}</div>
                                                <div className="text-[10px] text-slate-400 font-black tracking-widest uppercase">{student.rollNumber}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                        <div className="flex flex-col gap-3 min-w-[240px]">
                                            <div className="flex justify-between items-end">
                                                <span className={`text-xs font-black tracking-widest flex items-center gap-2 ${student.attendance >= 80 ? 'text-emerald-500' : student.attendance >= 70 ? 'text-amber-500' : 'text-rose-500'}`}>
                                                    <Activity size={12} strokeWidth={3} />
                                                    {student.attendance}% ATTENDANCE
                                                </span>
                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">THRESHOLD: 75%</span>
                                            </div>
                                            <div className="w-full h-2.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/40 dark:border-white/5">
                                                <motion.div 
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${student.attendance}%` }}
                                                    transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                                                    className={`h-full rounded-full ${
                                                        student.attendance >= 80 ? 'bg-emerald-500 shadow-[0_0_12px_#10b981]' : 
                                                        student.attendance >= 70 ? 'bg-amber-500 shadow-[0_0_12px_#f59e0b]' : 
                                                        'bg-rose-500 shadow-[0_0_12px_#f43f5e]'
                                                    }`}
                                                ></motion.div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors text-center">
                                        <span className={`inline-flex items-center gap-3 px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-xl border ${
                                            student.risk === 'High' ? 'bg-rose-500/10 text-rose-600 border-rose-500/20 shadow-rose-500/10' : 
                                            student.risk === 'Low' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 shadow-emerald-500/10' : 
                                            'bg-amber-500/10 text-amber-600 border-amber-500/20 shadow-amber-500/10'
                                        }`}>
                                            {student.risk === 'High' ? <ShieldAlert size={14} strokeWidth={3} /> : <ShieldCheck size={14} strokeWidth={3} />}
                                            {student.risk} RISK
                                        </span>
                                    </td>
                                    <td className="relative py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 border-r first:rounded-l-[2.5rem] last:rounded-r-[2.5rem] group-hover:bg-white dark:group-hover:bg-white/10 transition-colors text-right">
                                        <div className="flex justify-end gap-3 scale-90 group-hover:scale-100 transition-all duration-500">
                                            <button 
                                                onClick={() => handleSendAlert(student)}
                                                className="w-11 h-11 flex items-center justify-center text-amber-600 hover:bg-slate-900 dark:hover:bg-white hover:text-white dark:hover:text-slate-950 bg-amber-500/10 rounded-2xl transition-all duration-500 shadow-xl border border-amber-500/20"
                                                title="Send Warning Alert"
                                            >
                                                <Bell size={18} strokeWidth={2.5} />
                                            </button>
                                            <button
                                                onClick={() => handleViewStatistics(student)}
                                                className="w-11 h-11 flex items-center justify-center text-blue-500 hover:bg-slate-900 dark:hover:bg-white hover:text-white dark:hover:text-slate-950 bg-blue-500/10 rounded-2xl transition-all duration-500 shadow-xl border border-blue-500/20"
                                                title="View Statistics"
                                            >
                                                <TrendingUp size={18} strokeWidth={2.5} />
                                            </button>
                                            <button
                                                onClick={() => setActiveMenuStudentId(activeMenuStudentId === student.id ? null : student.id)}
                                                className="w-11 h-11 flex items-center justify-center text-slate-400 hover:bg-slate-900 dark:hover:bg-white hover:text-white dark:hover:text-slate-950 bg-slate-100 dark:bg-white/5 rounded-2xl transition-all duration-500 shadow-xl border border-white/10"
                                                title="More Actions"
                                            >
                                                <MoreVertical size={18} strokeWidth={2.5} />
                                            </button>
                                        </div>
                                        <AnimatePresence>
                                            {activeMenuStudentId === student.id && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -6 }}
                                                    className="absolute right-8 top-[4.8rem] w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-20 overflow-hidden"
                                                >
                                                    <button
                                                        onClick={() => {
                                                            handleSendEmail(student);
                                                            setActiveMenuStudentId(null);
                                                        }}
                                                        className="w-full px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-2"
                                                    >
                                                        <Mail size={14} />
                                                        Send Email
                                                    </button>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default FacultyStudents;
