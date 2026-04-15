import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
    Download, FileText, TrendingUp, Filter,
    ChevronRight, Search, Users, FileSpreadsheet, CheckCircle
} from 'lucide-react';
import api, { classAPI, reportAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import useDepartments from '../../hooks/useDepartments';
import { isSameDepartment } from '../../utils/departments';
import { useRealtimeAttendance, useRealtimeEnrollment, useRefetchOnUpdate } from '../../utils/socketHooks';

const FacultyReports = () => {
    const { user } = useAuth();

    const [classes,            setClasses]            = useState([]);
    const [selectedClass,      setSelectedClass]      = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [searchTerm,         setSearchTerm]         = useState('');
    const [loading,            setLoading]            = useState(true);
    const [students,           setStudents]           = useState([]);
    const { departments, canonicalizeDepartment } = useDepartments();

    // Real-time hooks for data updates
    const { attendanceUpdate } = useRealtimeAttendance();
    const { enrollmentUpdate } = useRealtimeEnrollment();

    // ── Fetch classes ────────────────────────────────────────────────────────
    const fetchClasses = useCallback(async () => {
        try {
            setLoading(true);
            const { data } = await classAPI.getByFaculty(user._id || user.id);
            // Validate and normalize class data
            const normalizedClasses = (Array.isArray(data) ? data : [])
                .filter(cls => cls && cls._id) // Filter out invalid entries
                .map((cls) => ({
                    ...cls,
                    department: canonicalizeDepartment(cls.department || ''),
                    className: cls.className || cls.name || 'Unnamed Class'
                }));
            setClasses(normalizedClasses);
            if (normalizedClasses.length > 0 && !selectedClass) {
                setSelectedClass(normalizedClasses[0]._id);
            }
        } catch (error) {
            console.error('Error fetching classes:', error);
            toast.error('Failed to load classes');
            setClasses([]);
        } finally {
            setLoading(false);
        }
    }, [user._id, user.id, selectedClass, canonicalizeDepartment]);

    useEffect(() => { fetchClasses(); }, [fetchClasses]);

    // ── Fetch students when class changes ────────────────────────────────────
    useEffect(() => {
        const fetchStudents = async () => {
            if (!selectedClass) {
                setStudents([]);
                return;
            }
            setLoading(true);
            try {
                const { data } = await api.get(`/enrollments/class/${selectedClass}`);
                // Validate and normalize student data
                const normalizedStudents = (Array.isArray(data) ? data : [])
                    .filter(e => e && e.studentId) // Filter out invalid entries
                    .map(e => ({
                        id:         e.studentId._id || e.studentId.id,
                        name:       e.studentId.name || 'Unknown',
                        rollNumber: e.studentId.collegeId || e.studentId.rollNumber || 'N/A',
                        email:      e.studentId.email || 'N/A',
                    }))
                    .filter(s => s.id); // Final validation
                setStudents(normalizedStudents);
            } catch (error) {
                console.error('Error fetching students:', error);
                toast.error('Failed to load students for this class');
                setStudents([]);
            } finally {
                setLoading(false);
            }
        };
        fetchStudents();
    }, [selectedClass]);

    // Refetch on real-time updates
    useRefetchOnUpdate(() => fetchStudents(), attendanceUpdate, 1000);
    useRefetchOnUpdate(() => fetchStudents(), enrollmentUpdate, 1000);

    // ── Download handler ─────────────────────────────────────────────────────
    const handleDownloadReport = async (format) => {
        if (!selectedClass) {
            toast.error('Please select a class first');
            return;
        }
        const toastId = toast.loading(`Generating ${format.toUpperCase()} report...`);
        try {
            const selectedClassData = classes.find(c => c._id === selectedClass);
            const className =
                selectedClassData?.className ||
                selectedClassData?.name ||
                'Class';

            if (format === 'pdf' || format === 'xlsx') {
                const response = await api.get(`/reports/class/${selectedClass}/download`, {
                    params: { format },
                    responseType: 'blob',
                });
                const mimeType = format === 'pdf'
                    ? 'application/pdf'
                    : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                const extension = format === 'pdf' ? 'pdf' : 'xlsx';
                const blob = new Blob([response.data], { type: mimeType });
                const url  = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href     = url;
                link.download = `class-report-${className.replace(/\s+/g, '_')}-${new Date().toISOString().split('T')[0]}.${extension}`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
                toast.success(`${format.toUpperCase()} report downloaded!`, { id: toastId });

            } else if (format === 'csv') {
                const { data } = await reportAPI.getClassReport(selectedClass);
                // Validate and sanitize CSV data
                const validatedData = Array.isArray(data) ? data : [];
                if (validatedData.length === 0) {
                    toast.warning('No data available for report', { id: toastId });
                    return;
                }
                const headers = ['Roll Number', 'Student Name', 'Email', 'Total Classes', 'Present', 'Absent', 'Attendance %'];
                const rows = validatedData.map(s => [
                    s.rollNumber   || 'N/A',
                    s.name         || 'N/A',
                    s.email        || 'N/A',
                    s.totalClasses || 0,
                    s.presentCount || 0,
                    (s.totalClasses || 0) - (s.presentCount || 0),
                    s.percentage   || '0%',
                ]);
                const csvContent = [headers, ...rows].map(r => r.map(cell => `"${cell}"`).join(',')).join('\n');
                const blob = new Blob([csvContent], { type: 'text/csv' });
                const url  = window.URL.createObjectURL(blob);
                const a    = document.createElement('a');
                a.href     = url;
                a.download = `class-report-${className.replace(/\s+/g, '_')}-${new Date().toISOString().split('T')[0]}.csv`;
                a.click();
                window.URL.revokeObjectURL(url);
                toast.success('CSV report downloaded!', { id: toastId });
            }
        } catch (error) {
            console.error('Download error:', error);
            toast.error(error.response?.data?.message || 'Failed to generate report', { id: toastId });
        }
    };

    // ── Derived ──────────────────────────────────────────────────────────────
    const filteredClasses = selectedDepartment
        ? classes.filter((c) => isSameDepartment(c.department, selectedDepartment, departments))
        : classes;

    const filteredStudents = students.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.rollNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // ── Render ───────────────────────────────────────────────────────────────
    return (
        <div className="space-y-6 sm:space-y-12 pb-20 max-w-7xl mx-auto">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 sm:gap-8 pb-2 sm:pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                        <FileText size={12} />
                        <span>Reports &amp; Downloads</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Academic<br /><span className="premium-gradient-text">Reports</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Download attendance reports for your classes.
                    </p>
                </div>
            </div>

            {/* Filters */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2rem] border border-white/40 dark:border-white/5"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {/* Department */}
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4">Department</label>
                        <div className="relative">
                            <select
                                value={selectedDepartment}
                                onChange={(e) => setSelectedDepartment(e.target.value)}
                                className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white font-bold text-sm appearance-none cursor-pointer transition-all"
                            >
                                <option value="">All Departments</option>
                                {departments.map(dept => (
                                    <option key={dept} value={dept}>{dept}</option>
                                ))}
                            </select>
                            <Filter className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                        </div>
                    </div>

                    {/* Class */}
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4">Select Class</label>
                        <div className="relative">
                            <select
                                value={selectedClass}
                                onChange={(e) => setSelectedClass(e.target.value)}
                                className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white font-bold text-sm appearance-none cursor-pointer transition-all"
                            >
                                {filteredClasses.length === 0 && <option value="">No classes available</option>}
                                {filteredClasses.map(cls => (
                                    <option key={cls._id} value={cls._id}>
                                        {cls.name || cls.className} - {cls.subject}
                                    </option>
                                ))}
                            </select>
                            <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none rotate-90" size={18} />
                        </div>
                    </div>

                    {/* Search */}
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4">Search Student</label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Name or Roll No..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white font-bold text-sm transition-all placeholder:text-slate-400"
                            />
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4">Quick Stats</label>
                        <div className="flex gap-3">
                            <div className="flex-1 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{students.length}</p>
                                <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-wider">Students</p>
                            </div>
                            <div className="flex-1 px-4 py-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-center">
                                <p className="text-2xl font-black text-purple-600 dark:text-purple-400">{filteredClasses.length}</p>
                                <p className="text-[9px] font-bold text-purple-500 uppercase tracking-wider">Classes</p>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Download Cards */}
            <motion.div
                key="reports"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleDownloadReport('pdf')}
                        className="glass-card p-6 sm:p-8 group hover:border-red-500/30 transition-all text-left"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 sm:p-4 rounded-2xl bg-red-500/10 text-red-500 group-hover:scale-110 transition-transform">
                                <FileText className="w-6 h-6 sm:w-8 sm:h-8" />
                            </div>
                            <Download className="w-5 h-5 text-slate-400 group-hover:text-red-500 transition-colors" />
                        </div>
                        <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mb-2">PDF Report</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Download formatted report for printing or sharing</p>
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleDownloadReport('xlsx')}
                        className="glass-card p-6 sm:p-8 group hover:border-emerald-500/30 transition-all text-left"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 sm:p-4 rounded-2xl bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform">
                                <FileSpreadsheet className="w-6 h-6 sm:w-8 sm:h-8" />
                            </div>
                            <Download className="w-5 h-5 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                        </div>
                        <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mb-2">Excel Report</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Download attendance data in Excel spreadsheet format</p>
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleDownloadReport('csv')}
                        className="glass-card p-6 sm:p-8 group hover:border-blue-500/30 transition-all text-left sm:col-span-2 lg:col-span-1"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 sm:p-4 rounded-2xl bg-blue-500/10 text-blue-500 group-hover:scale-110 transition-transform">
                                <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8" />
                            </div>
                            <Download className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                        </div>
                        <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mb-2">CSV Report</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Universal format compatible with all systems</p>
                    </motion.button>
                </div>

                {/* Student List Preview */}
                <div className="glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2rem]">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                        <Users className="w-5 h-5 text-emerald-500" />
                        Student Overview
                    </h3>
                    <div className="responsive-table-container">
                        <table className="w-full min-w-[680px] border-separate border-spacing-y-2">
                            <thead>
                                <tr className="text-left text-[10px] sm:text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">
                                    <th className="py-2 px-4 sm:px-6">Roll No.</th>
                                    <th className="py-2 px-4 sm:px-6">Name</th>
                                    <th className="py-2 px-4 sm:px-6">Email</th>
                                    <th className="py-2 px-4 sm:px-6 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="4" className="py-12 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Loading students...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredStudents.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-12 text-center">
                                            <p className="text-slate-400">No students found</p>
                                        </td>
                                    </tr>
                                ) : filteredStudents.slice(0, 10).map((student) => (
                                    <tr key={student.id} className="group">
                                        <td className="py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 rounded-l-2xl font-black text-emerald-600 dark:text-emerald-400 text-sm">
                                            {student.rollNumber}
                                        </td>
                                        <td className="py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 font-bold text-slate-900 dark:text-white">
                                            {student.name}
                                        </td>
                                        <td className="py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 text-slate-500 dark:text-slate-400 text-sm">
                                            {student.email}
                                        </td>
                                        <td className="py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 rounded-r-2xl text-right">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold">
                                                <CheckCircle size={12} /> Active
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredStudents.length > 10 && (
                            <p className="text-center text-sm text-slate-400 mt-4">
                                Showing 10 of {filteredStudents.length} students
                            </p>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default FacultyReports;
