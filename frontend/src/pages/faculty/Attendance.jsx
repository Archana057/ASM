import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, CheckCircle2, XCircle, Search, Save, ChevronRight, Calendar as CalendarIcon, UserCheck, UserX, ShieldCheck, Download, Filter, FileSpreadsheet, File, Building } from 'lucide-react';
import { classAPI, enrollAPI, attendanceAPI, reportAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useDepartments from '../../hooks/useDepartments';
import { isSameDepartment } from '../../utils/departments';

const FacultyAttendance = () => {
    const { user } = useAuth();
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [showDownloadOptions, setShowDownloadOptions] = useState(false);

    const [loading, setLoading] = useState(true);
    const [students, setStudents] = useState([]);
    const [classes, setClasses] = useState([]);
    const { departments, canonicalizeDepartment } = useDepartments();

    // Filter classes by department
    const filteredClasses = selectedDepartment
        ? classes.filter(c => isSameDepartment(c.department, selectedDepartment, departments))
        : classes;

    useEffect(() => {
        const fetchClasses = async () => {
            try {
                const { data } = await classAPI.getByFaculty(user._id || user.id);
                const normalizedClasses = (data || []).map((cls) => ({
                    ...cls,
                    department: canonicalizeDepartment(cls.department)
                }));
                setClasses(normalizedClasses);
                if (normalizedClasses.length > 0) {
                    setSelectedClass(normalizedClasses[0]._id);
                    setSelectedSubject(normalizedClasses[0].subject || 'General');
                    setSelectedDepartment(normalizedClasses[0].department || '');
                }
            } catch (error) {
                console.error('Error fetching classes:', error);
            }
        };
        fetchClasses();
    }, [user, canonicalizeDepartment]);

    useEffect(() => {
        if (filteredClasses.length > 0 && !filteredClasses.find(c => c._id === selectedClass)) {
            setSelectedClass(filteredClasses[0]._id);
            setSelectedSubject(filteredClasses[0].subject || 'General');
        }
    }, [selectedDepartment, filteredClasses, selectedClass]);

    useEffect(() => {
        const fetchStudents = async () => {
            if (!selectedClass) return;
            setLoading(true);
            try {
                const { data } = await enrollAPI.getClassEnrollments(selectedClass);
                setStudents(data.map(e => ({
                    id: e.studentId._id,
                    name: e.studentId.name,
                    rollNumber: e.studentId.collegeId || e.studentId.rollNumber,
                    present: null,
                    detected: false
                })));
            } catch (error) {
                console.error('Error fetching students:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchStudents();
    }, [selectedClass]);

    const toggleAttendance = (id, status) => {
        setStudents(students.map(s => s.id === id ? { ...s, present: status } : s));
    };

    const handleCommit = async () => {
        const attendanceData = students
            .filter(s => s.present !== null)
            .map(s => ({
                studentId: s.id,
                status: s.present ? 'Present' : 'Absent'
            }));

        if (attendanceData.length === 0) {
            toast.error('No attendance data to commit.');
            return;
        }

        const toastId = toast.loading('Saving attendance...');
        try {
            await attendanceAPI.markBulk({
                classId: selectedClass,
                subjectId: selectedSubject,
                records: attendanceData,
                date: new Date().toISOString(),
                method: 'manual'
            });
            toast.success('Attendance committed successfully!', { id: toastId });
        } catch (error) {
            console.error('Error committing attendance:', error);
            toast.error(error.response?.data?.message || 'Failed to commit attendance.', { id: toastId });
        }
    };

    const handleDownload = async (format = 'csv') => {
        if (!selectedClass) {
            toast.error('Select a class to download reports.');
            return;
        }
        const toastId = toast.loading(`Generating ${format.toUpperCase()} Report...`);
        try {
            const { data } = await reportAPI.getClassReport(selectedClass);
            const className = classes.find(c => c._id === selectedClass)?.name || classes.find(c => c._id === selectedClass)?.className || 'Class';
            const dateStr = new Date().toISOString().split('T')[0];

            if (format === 'csv' || format === 'excel') {
                const headers = ['Student Name', 'Roll Number', 'Email', 'Attendance Percentage', 'Total Classes', 'Present Count'];
                const rows = data.map(s => [
                    s.name,
                    s.rollNumber,
                    s.email,
                    s.percentage,
                    s.totalClasses,
                    s.presentCount
                ]);

                const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
                const blob = new Blob([csvContent], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Attendance_Report_${className.replace(/\s+/g, '_')}_${dateStr}.csv`;
                a.click();
                window.URL.revokeObjectURL(url);
            } else if (format === 'pdf') {
                const content = `
ATTENDANCE REPORT
=================
Class: ${className}
Department: ${selectedDepartment || 'N/A'}
Subject: ${selectedSubject}
Date Generated: ${new Date().toLocaleDateString()}
Faculty: ${user?.name || 'Faculty'}

STUDENT ATTENDANCE DETAILS:
---------------------------
${data.map((s, i) => `
${i + 1}. ${s.name} (${s.rollNumber})
   Email: ${s.email}
   Attendance: ${s.percentage}%
   Present: ${s.presentCount}/${s.totalClasses} classes
`).join('')}
                `;

                const blob = new Blob([content], { type: 'text/plain' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Attendance_Report_${className.replace(/\s+/g, '_')}_${dateStr}.txt`;
                a.click();
                window.URL.revokeObjectURL(url);
            }

            toast.success('Report Downloaded Successfully', { id: toastId });
            setShowDownloadOptions(false);
        } catch (error) {
            console.error('Download error:', error);
            toast.error('Failed to generate report.', { id: toastId });
        }
    };

    const filteredStudents = students.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 dark:bg-blue-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                        <ShieldCheck size={12} />
                        <span>Attendance Recording</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Record<br /><span className="premium-gradient-text">Attendance</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Record student attendance manually for your classes.
                    </p>
                </div>

                <div className="flex items-center px-6">
                    <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
                        <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Live Session</span>
                    </div>
                </div>
            </div>

            <div className="glass-panel p-6 sm:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 mb-12">
                    {/* Department Filter */}
                    <div className="flex flex-col gap-3 w-full xl:w-64">
                        <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 ml-6 flex items-center gap-2">
                            <Building size={12} /> Department
                        </label>
                        <div className="relative group">
                            <select
                                value={selectedDepartment}
                                onChange={(e) => setSelectedDepartment(e.target.value)}
                                className="w-full px-8 py-5 rounded-3xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-xs appearance-none cursor-pointer transition-all"
                            >
                                <option value="">All Departments</option>
                                {departments.map(dept => (
                                    <option key={dept} value={dept}>{dept}</option>
                                ))}
                            </select>
                            <Filter className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-500 transition-colors" size={18} />
                        </div>
                    </div>

                    {/* Class Selection */}
                    <div className="flex flex-col gap-3 w-full xl:w-72">
                        <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 ml-6">Select Class</label>
                        <div className="relative group">
                            <select
                                value={selectedClass}
                                onChange={(e) => {
                                    const cls = filteredClasses.find(c => c._id === e.target.value);
                                    setSelectedClass(e.target.value);
                                    if (cls) {
                                        setSelectedSubject(cls.subject || 'General');
                                    }
                                }}
                                className="w-full px-8 py-5 rounded-3xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-xs appearance-none cursor-pointer transition-all"
                            >
                                {filteredClasses.length === 0 && <option value="">No classes in this department</option>}
                                {filteredClasses.map(cls => (
                                    <option key={cls._id} value={cls._id}>
                                        {cls.name || cls.className} ({cls.subject})
                                    </option>
                                ))}
                            </select>
                            <ChevronRight className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-500 transition-colors rotate-90" size={20} />
                        </div>
                    </div>

                    {/* Subject Display */}
                    <div className="flex flex-col gap-3 w-full xl:w-64">
                        <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 ml-6">Subject</label>
                        <div className="relative group">
                            <select
                                value={selectedSubject}
                                onChange={(e) => setSelectedSubject(e.target.value)}
                                className="w-full px-8 py-5 rounded-3xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-xs appearance-none cursor-pointer transition-all"
                            >
                                <option value={filteredClasses.find(c => c._id === selectedClass)?.subject || 'General'}>
                                    {filteredClasses.find(c => c._id === selectedClass)?.subject || 'Select Class First'}
                                </option>
                            </select>
                            <ChevronRight className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-500 transition-colors rotate-90" size={20} />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 w-full xl:w-auto">
                        <div className="relative flex-1 group">
                            <input
                                type="text"
                                placeholder="Search student..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-14 pr-6 py-5 rounded-[2rem] bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-bold text-sm shadow-inner transition-all placeholder:text-slate-400"
                            />
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20} />
                        </div>

                        {/* Download Dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => setShowDownloadOptions(!showDownloadOptions)}
                                className="w-full sm:w-auto px-6 py-5 rounded-[2rem] bg-blue-500/10 text-blue-500 border border-blue-500/20 hover:bg-blue-500 hover:text-white transition-all flex items-center justify-center gap-3 font-black text-[10px] uppercase tracking-widest group/dl"
                                title="Download Reports"
                            >
                                <Download size={18} className="group-hover/dl:-translate-y-1 transition-transform" />
                                <span className="hidden sm:block">Download</span>
                                <ChevronRight size={14} className={`transition-transform ${showDownloadOptions ? 'rotate-90' : ''}`} />
                            </button>

                            <AnimatePresence>
                                {showDownloadOptions && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                        className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden z-50"
                                    >
                                        <button
                                            onClick={() => handleDownload('csv')}
                                            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-left"
                                        >
                                            <FileSpreadsheet size={18} className="text-emerald-500" />
                                            <div>
                                                <p className="text-sm font-bold text-slate-900 dark:text-white">Excel/CSV</p>
                                                <p className="text-[10px] text-slate-400">Spreadsheet format</p>
                                            </div>
                                        </button>
                                        <button
                                            onClick={() => handleDownload('pdf')}
                                            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-left border-t border-slate-100 dark:border-white/5"
                                        >
                                            <File size={18} className="text-rose-500" />
                                            <div>
                                                <p className="text-sm font-bold text-slate-900 dark:text-white">PDF Report</p>
                                                <p className="text-[10px] text-slate-400">Printable format</p>
                                            </div>
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                <div className="responsive-table-container">
                    <table className="w-full border-separate border-spacing-y-4">
                        <thead>
                            <tr className="text-left text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em]">
                                <th className="py-2 px-8">Roll Number</th>
                                <th className="py-2 px-8">Student Name</th>
                                <th className="py-2 px-8 text-right">Attendance Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="3" className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Loading Student List...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredStudents.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="py-20 text-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No students found</p>
                                    </td>
                                </tr>
                            ) : filteredStudents.map((student) => (
                                <tr key={student.id} className="group transition-all duration-500">
                                    <td className="py-6 px-8 bg-white/60 dark:bg-white/5 first:rounded-l-[2.5rem] last:rounded-r-[2.5rem] border-y border-white/40 dark:border-white/5 border-l group-hover:bg-white dark:group-hover:bg-white/10 transition-colors font-black text-blue-600 dark:text-blue-400 text-sm tracking-widest">
                                        {student.rollNumber}
                                    </td>
                                    <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-5">
                                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-200 to-slate-100 dark:from-white/10 dark:to-white/5 border border-white dark:border-white/5 flex items-center justify-center text-slate-500 dark:text-white font-black group-hover:scale-110 transition-transform duration-500">
                                                {student.name.charAt(0)}
                                            </div>
                                            <span className="font-black text-slate-900 dark:text-white text-lg tracking-tight uppercase">{student.name}</span>
                                        </div>
                                    </td>
                                    <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 border-r first:rounded-l-[2.5rem] last:rounded-r-[2.5rem] group-hover:bg-white dark:group-hover:bg-white/10 transition-colors text-right">
                                        <div className="flex justify-end gap-4">
                                            <button
                                                onClick={() => toggleAttendance(student.id, true)}
                                                className={`px-6 py-3 rounded-2xl transition-all duration-500 flex items-center gap-3 font-black text-[10px] uppercase tracking-widest shadow-2xl ${student.present === true ? 'bg-emerald-500 text-white shadow-emerald-500/30' : 'bg-slate-100 dark:bg-white/5 text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-500'}`}
                                            >
                                                <UserCheck size={18} strokeWidth={3} /> {student.detected ? 'Detected ✅' : (student.present === true ? 'Present' : '')}
                                            </button>
                                            <button
                                                onClick={() => toggleAttendance(student.id, false)}
                                                className={`px-6 py-3 rounded-2xl transition-all duration-500 flex items-center gap-3 font-black text-[10px] uppercase tracking-widest shadow-2xl ${student.present === false ? 'bg-rose-500 text-white shadow-rose-500/30' : 'bg-slate-100 dark:bg-white/5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500'}`}
                                            >
                                                <UserX size={18} strokeWidth={3} /> {student.present === false ? 'Absent' : ''}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col md:flex-row justify-between items-center gap-6 md:gap-8 bg-slate-100/40 dark:bg-white/5 p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] border border-white dark:border-white/10 shadow-inner overflow-hidden relative mt-8">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 blur-[100px] rounded-full" />
                    <div className="flex items-center gap-6 relative z-10">
                        <div className="flex -space-x-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-12 h-12 rounded-full border-4 border-white dark:border-slate-900 bg-slate-200 dark:bg-white/10 shadow-xl overflow-hidden">
                                    <div className="w-full h-full bg-gradient-to-tr from-blue-500/20 to-indigo-500/20" />
                                </div>
                            ))}
                        </div>
                        <div>
                            <p className="text-xl font-black text-slate-900 dark:text-white tracking-tighter tabular-nums">{students.filter(s => s.present === true).length} PRESENT</p>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Total Students Marked Present</p>
                        </div>
                    </div>
                    <button
                        onClick={handleCommit}
                        className="w-full md:w-auto flex items-center justify-center gap-4 bg-slate-900 dark:bg-white dark:text-slate-950 text-white px-14 py-6 rounded-[2.5rem] font-black uppercase tracking-[0.3em] text-[11px] shadow-2xl hover:scale-105 active:scale-95 transition-all relative group/save"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-blue-600/0 group-hover/save:translate-x-full transition-transform duration-1000" />
                        <Save size={20} className="relative z-10 group-hover/save:rotate-12 transition-transform" />
                        <span className="relative z-10">Save Attendance</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FacultyAttendance;
