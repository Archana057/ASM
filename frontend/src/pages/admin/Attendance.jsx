import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, Trash2, Edit3, Calendar, BookOpen, User, CheckCircle2, XCircle, Clock, ShieldAlert, Download, Building, FileSpreadsheet, FileText } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import useDepartments from '../../hooks/useDepartments';
import { isSameDepartment, toCanonicalDepartment } from '../../utils/departments';

const AdminAttendance = () => {
    const [attendance, setAttendance] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterClass, setFilterClass] = useState('All');
    const [filterDepartment, setFilterDepartment] = useState('All');
    const [classes, setClasses] = useState([]);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [exporting, setExporting] = useState(false);
    const { departments, canonicalizeDepartment } = useDepartments();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [attendanceRes, classesRes] = await Promise.all([
                    api.get('/attendance'),
                    api.get('/classes')
                ]);
                const normalizedClasses = (classesRes.data || []).map((cls) => ({
                    ...cls,
                    department: canonicalizeDepartment(cls.department)
                }));
                setClasses(normalizedClasses);
                setAttendance(
                    (attendanceRes.data || []).map((record) => ({
                        ...record,
                        classId: record.classId
                            ? {
                                  ...record.classId,
                                  department: canonicalizeDepartment(record.classId.department)
                              }
                            : record.classId
                    }))
                );
            } catch (error) {
                console.error('Error fetching data:', error);
                toast.error('Failed to load attendance records');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [canonicalizeDepartment]);

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this record?')) return;
        try {
            await api.delete(`/attendance/${id}`);
            setAttendance(attendance.filter(a => a._id !== id));
            toast.success('Record deleted successfully');
        } catch (error) {
            toast.error('Failed to delete record');
        }
    };

    const handleStatusChange = async (id, newStatus) => {
        try {
            await api.put(`/attendance/${id}`, { status: newStatus });
            setAttendance(attendance.map(a => a._id === id ? { ...a, status: newStatus } : a));
            toast.success(`Status updated to ${newStatus}`);
        } catch (error) {
            toast.error('Failed to update status');
        }
    };

    const handleExport = async (format) => {
        setExporting(true);
        const toastId = toast.loading(`Generating ${format.toUpperCase()} export...`);
        setShowExportMenu(false);
        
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
            link.download = `attendance-export-${new Date().toISOString().split('T')[0]}.${extension}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            
            toast.success(`${format.toUpperCase()} export downloaded!`, { id: toastId });
        } catch (error) {
            console.error('Export error:', error);
            toast.error('Failed to export attendance', { id: toastId });
        } finally {
            setExporting(false);
        }
    };

    // Filter classes by department first
    const filteredClasses = filterDepartment === 'All'
        ? classes 
        : classes.filter(c => isSameDepartment(c.department, filterDepartment, departments));

    const filteredAttendance = attendance.filter(a => {
        const matchesSearch = 
            (a.studentId?.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
            (a.studentId?.collegeId?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
            (a.studentId?.rollNumber?.toLowerCase() || '').includes(searchTerm.toLowerCase());
        const matchesClass = filterClass === 'All' || a.classId?._id === filterClass;
        const matchesDepartment =
            filterDepartment === 'All' ||
            isSameDepartment(a.classId?.department, filterDepartment, departments);
        return matchesSearch && matchesClass && matchesDepartment;
    });

    const availableDepartments =
        departments.length > 0
            ? departments
            : [...new Set(classes.map((c) => toCanonicalDepartment(c.department)).filter(Boolean))];

    return (
        <div className="space-y-8 sm:space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row justify-between lg:items-end gap-6 sm:gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 dark:bg-blue-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                        <ShieldAlert size={12} />
                        <span>Attendance Management</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                        Attendance<br /><span className="premium-gradient-text">Records</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm lg:text-lg font-medium max-w-xl leading-relaxed">
                        View and manage attendance logs across the system. Filter by department and update records.
                    </p>
                </div>

                <div className="flex gap-2 sm:gap-3 relative">
                    {/* Export Dropdown */}
                    <div className="relative">
                        <button 
                            onClick={() => setShowExportMenu(!showExportMenu)}
                            disabled={exporting}
                            className="flex items-center justify-center gap-2 sm:gap-3 bg-slate-900 dark:bg-white dark:text-slate-950 text-white px-4 sm:px-6 lg:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black uppercase tracking-wider text-[9px] sm:text-[10px] shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <Download size={16} className="group-hover:translate-y-0.5 transition-transform" />
                            <span className="hidden sm:inline">Export</span>
                        </button>
                        
                        <AnimatePresence>
                            {showExportMenu && (
                                <motion.div 
                                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                    className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50"
                                >
                                    <button 
                                        onClick={() => handleExport('pdf')}
                                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-left"
                                    >
                                        <FileText size={18} className="text-red-500" />
                                        <div>
                                            <p className="text-sm font-bold text-slate-900 dark:text-white">PDF Report</p>
                                            <p className="text-[10px] text-slate-400">Printable format</p>
                                        </div>
                                    </button>
                                    <button 
                                        onClick={() => handleExport('xlsx')}
                                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-left border-t border-slate-100 dark:border-slate-700"
                                    >
                                        <FileSpreadsheet size={18} className="text-emerald-500" />
                                        <div>
                                            <p className="text-sm font-bold text-slate-900 dark:text-white">Excel File</p>
                                            <p className="text-[10px] text-slate-400">Spreadsheet format</p>
                                        </div>
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            <div className="glass-panel p-4 sm:p-6 lg:p-10 rounded-2xl sm:rounded-[2rem] lg:rounded-[3rem] border border-white/40 dark:border-white/5 shadow-xl">
                {/* Filters Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 sm:mb-12">
                    {/* Search */}
                    <div className="relative group sm:col-span-2 lg:col-span-1">
                        <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-4 block">Search</label>
                        <input 
                            type="text" 
                            placeholder="Search student..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 sm:pl-14 pr-4 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 dark:text-white font-bold text-sm transition-all placeholder:text-slate-400"
                        />
                        <Search className="absolute left-4 sm:left-5 bottom-3 sm:bottom-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                    </div>

                    {/* Department Filter */}
                    <div className="space-y-2">
                        <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4 flex items-center gap-2">
                            <Building size={12} /> Department
                        </label>
                        <select 
                            value={filterDepartment}
                            onChange={(e) => {
                                setFilterDepartment(e.target.value);
                                setFilterClass('All');
                            }}
                            className="w-full px-4 sm:px-6 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold text-sm appearance-none cursor-pointer transition-all"
                        >
                            <option value="All">All Departments</option>
                            {availableDepartments.map(dept => (
                                <option key={dept} value={dept}>{dept}</option>
                            ))}
                        </select>
                    </div>

                    {/* Class Filter */}
                    <div className="space-y-2">
                        <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4">Class</label>
                        <select 
                            value={filterClass}
                            onChange={(e) => setFilterClass(e.target.value)}
                            className="w-full px-4 sm:px-6 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white font-bold text-sm appearance-none cursor-pointer transition-all"
                        >
                            <option value="All">All Classes</option>
                            {filteredClasses.map(cls => (
                                <option key={cls._id} value={cls._id}>{cls.className || cls.name} - {cls.subject}</option>
                            ))}
                        </select>
                    </div>

                    {/* Stats */}
                    <div className="flex gap-3 items-end">
                        <div className="flex-1 px-4 py-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
                            <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400">{filteredAttendance.length}</p>
                            <p className="text-[8px] sm:text-[9px] font-bold text-blue-500 uppercase tracking-wider">Records</p>
                        </div>
                        <div className="flex-1 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                            <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                                {filteredAttendance.filter(a => a.status === 'Present').length}
                            </p>
                            <p className="text-[8px] sm:text-[9px] font-bold text-emerald-500 uppercase tracking-wider">Present</p>
                        </div>
                    </div>
                </div>

                <div className="responsive-table-container">
                    <table className="w-full border-separate border-spacing-y-2 sm:border-spacing-y-3">
                        <thead>
                            <tr className="text-left text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider sm:tracking-widest">
                                <th className="py-2 px-4 sm:px-6">Date</th>
                                <th className="py-2 px-4 sm:px-6">Student</th>
                                <th className="py-2 px-4 sm:px-6 hidden md:table-cell">Class</th>
                                <th className="py-2 px-4 sm:px-6">Status</th>
                                <th className="py-2 px-4 sm:px-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="py-16 sm:py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-8 h-8 sm:w-10 sm:h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400">Loading Records...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredAttendance.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="py-16 sm:py-20 text-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No records found</p>
                                    </td>
                                </tr>
                            ) : filteredAttendance.map((record) => (
                                <tr key={record._id} className="group transition-all duration-300">
                                    <td className="py-3 sm:py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 first:rounded-l-xl sm:first:rounded-l-2xl border-y border-slate-100 dark:border-slate-800 border-l group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-bold text-xs">
                                            <Calendar size={14} className="text-blue-500 hidden sm:block" />
                                            {record.date ? new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'N/A'}
                                        </div>
                                    </td>
                                    <td className="py-3 sm:py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 border-y border-slate-100 dark:border-slate-800 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                        <div>
                                            <p className="font-bold text-slate-900 dark:text-white text-sm">{record.studentId?.name || 'Unknown'}</p>
                                            <p className="text-[10px] font-bold text-blue-500 mt-0.5">{record.studentId?.collegeId || record.studentId?.rollNumber || 'N/A'}</p>
                                        </div>
                                    </td>
                                    <td className="py-3 sm:py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 border-y border-slate-100 dark:border-slate-800 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors hidden md:table-cell">
                                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-medium text-xs">
                                            <BookOpen size={14} className="text-indigo-500" />
                                            <span className="truncate max-w-[150px]">{record.classId?.className || record.classId?.name || 'N/A'}</span>
                                        </div>
                                    </td>
                                    <td className="py-3 sm:py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 border-y border-slate-100 dark:border-slate-800 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                        <select 
                                            value={record.status}
                                            onChange={(e) => handleStatusChange(record._id, e.target.value)}
                                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border cursor-pointer transition-all ${
                                                record.status === 'Present' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 
                                                record.status === 'Absent' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' : 
                                                'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                            }`}
                                        >
                                            <option value="Present">Present</option>
                                            <option value="Absent">Absent</option>
                                            <option value="Late">Late</option>
                                        </select>
                                    </td>
                                    <td className="py-3 sm:py-4 px-4 sm:px-6 bg-white/60 dark:bg-white/5 border-y border-slate-100 dark:border-slate-800 border-r last:rounded-r-xl sm:last:rounded-r-2xl group-hover:bg-white dark:group-hover:bg-white/10 transition-colors text-right">
                                        <button 
                                            onClick={() => handleDelete(record._id)}
                                            className="p-2 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all"
                                            title="Delete Record"
                                        >
                                            <Trash2 size={14} strokeWidth={2.5} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminAttendance;
