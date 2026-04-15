import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Download, FileText, BookOpen, Calendar, TrendingUp, Filter, RefreshCw, AlertCircle, CheckCircle, BarChart3, PieChart } from 'lucide-react';
import api, { classAPI, reportAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import GlassCard from '../../components/GlassCard';
import toast from 'react-hot-toast';
import useDepartments from '../../hooks/useDepartments';
import { isSameDepartment } from '../../utils/departments';

const FacultyReports = () => {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('all');
    const [selectedDepartment, setSelectedDepartment] = useState('all');
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [reportStats, setReportStats] = useState(null);
    const { departments, canonicalizeDepartment } = useDepartments();

    const fetchClasses = useCallback(async () => {
        try {
            setLoading(true);
            const { data } = await classAPI.getByFaculty(user._id || user.id);
            const normalizedClasses = (data || []).map((cls) => ({
                ...cls,
                department: canonicalizeDepartment(cls.department)
            }));
            setClasses(normalizedClasses);
            
            if (normalizedClasses.length === 0 && selectedClass === 'all') {
                setSelectedClass('');
            } else if (normalizedClasses.length > 0 && !selectedClass) {
                setSelectedClass(normalizedClasses[0]._id);
            }
        } catch (error) {
            console.error('Error fetching classes:', error);
            toast.error('Failed to load classes');
        } finally {
            setLoading(false);
        }
    }, [user._id, user.id, selectedClass, canonicalizeDepartment]);

    useEffect(() => {
        fetchClasses();
    }, [fetchClasses]);

    // Fetch statistics for selected class
    useEffect(() => {
        const fetchStats = async () => {
            if (selectedClass === 'all' || !selectedClass) {
                setReportStats(null);
                return;
            }

            try {
                const { data } = await reportAPI.getClassReport(selectedClass);
                setReportStats({
                    totalStudents: data?.students?.length || 0,
                    avgAttendance: data?.avgAttendance || 0,
                    totalMarks: data?.marks?.length || 0,
                    marksAverage: data?.marksAverage || 0
                });
            } catch (error) {
                console.error('Error fetching report stats:', error);
            }
        };

        fetchStats();
    }, [selectedClass]);

    const handleDownloadReport = async (format, reportType = 'class') => {
        if (reportType === 'class' && selectedClass === 'all') {
            toast.error('Please select a specific class to download report');
            return;
        }

        setDownloading(true);
        const toastId = toast.loading(`Generating ${format.toUpperCase()} report...`);

        try {
            const endpoint = reportType === 'marks' 
                ? `/marks/download/report?format=${format}`
                : `/reports/class/${selectedClass}/download?format=${format}`;

            const response = await api.get(endpoint, {
                responseType: format === 'json' ? 'json' : 'blob'
            });

            if (format === 'json') {
                const dataStr = JSON.stringify(response.data, null, 2);
                const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
                const link = document.createElement('a');
                link.href = dataUri;
                link.download = `${reportType}-report-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            } else {
                const mimeType = format === 'pdf' 
                    ? 'application/pdf' 
                    : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                const extension = format === 'pdf' ? 'pdf' : 'xlsx';

                const blob = new Blob([response.data], { type: mimeType });
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `${reportType}-report-${new Date().toISOString().split('T')[0]}.${extension}`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            }

            toast.success(`${format.toUpperCase()} report downloaded successfully!`, { id: toastId });
        } catch (error) {
            console.error('Error downloading report:', error);
            toast.error(`Failed to download ${format.toUpperCase()} report`, { id: toastId });
        } finally {
            setDownloading(false);
        }
    };

    const getFilteredClasses = () => {
        if (selectedDepartment === 'all') return classes;
        return classes.filter((c) => isSameDepartment(c.department, selectedDepartment, departments));
    };

    const filteredClasses = getFilteredClasses();
    const selectedClassData = classes.find(c => c._id === selectedClass);

    return (
        <div className="space-y-8 pb-20 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-gradient-to-r from-emerald-500/10 to-teal-500/10 dark:from-emerald-500/5 dark:to-teal-500/5 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                        <Download size={12} />
                        <span>Report Downloads</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Reports & <br /><span className="premium-gradient-text">Downloads</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Download class reports, attendance records, and marks data in multiple formats
                    </p>
                </div>

                <button
                    onClick={fetchClasses}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-black uppercase tracking-wider text-xs md:text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                    title="Refresh classes list"
                >
                    <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                    <span>Refresh</span>
                </button>
            </div>

            {/* Filters */}
            <GlassCard className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Department</label>
                        <select
                            value={selectedDepartment}
                            onChange={(e) => {
                                setSelectedDepartment(e.target.value);
                                setSelectedClass('all');
                            }}
                            className="w-full px-5 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-sm shadow-sm transition-all"
                        >
                            <option value="all">All Departments</option>
                            {departments.map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Class</label>
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="w-full px-5 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-sm shadow-sm transition-all"
                        >
                            <option value="all">All Classes</option>
                            {filteredClasses.map(cls => (
                                <option key={cls._id} value={cls._id}>
                                    {cls.className} - {cls.subject} ({cls.department})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </GlassCard>

            {/* Class Statistics */}
            {selectedClass !== 'all' && reportStats && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Total Students</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{reportStats.totalStudents}</p>
                            </div>
                            <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-600">
                                <BookOpen size={24} />
                            </div>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Avg Attendance</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{reportStats.avgAttendance}%</p>
                            </div>
                            <div className="w-12 h-12 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-600">
                                <CheckCircle size={24} />
                            </div>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Marks Records</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{reportStats.totalMarks}</p>
                            </div>
                            <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center text-purple-600">
                                <BarChart3 size={24} />
                            </div>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Avg Marks</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{reportStats.marksAverage.toFixed(1)}</p>
                            </div>
                            <div className="w-12 h-12 bg-orange-500/10 rounded-lg flex items-center justify-center text-orange-600">
                                <TrendingUp size={24} />
                            </div>
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Report Download Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Class Reports */}
                <GlassCard className="p-8 rounded-2xl">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                            <BookOpen size={24} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white">Class Reports</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Download comprehensive class data and analytics</p>
                        </div>
                    </div>

                    {selectedClass === 'all' && (
                        <div className="mb-6 p-4 rounded-xl bg-amber-50/80 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                            <div className="flex items-start gap-3">
                                <AlertCircle size={18} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                                <p className="text-sm text-amber-800 dark:text-amber-300">Select a specific class to download its report</p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-3">
                        <button
                            onClick={() => handleDownloadReport('pdf', 'class')}
                            disabled={downloading || selectedClass === 'all'}
                            className="w-full flex items-center justify-center gap-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black uppercase tracking-wider text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                        >
                            <Download size={20} />
                            <span>Download PDF Report</span>
                        </button>
                        <button
                            onClick={() => handleDownloadReport('xlsx', 'class')}
                            disabled={downloading || selectedClass === 'all'}
                            className="w-full flex items-center justify-center gap-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black uppercase tracking-wider text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                        >
                            <Download size={20} />
                            <span>Download Excel Report</span>
                        </button>
                        <button
                            onClick={() => handleDownloadReport('csv', 'class')}
                            disabled={downloading || selectedClass === 'all'}
                            className="w-full flex items-center justify-center gap-3 bg-slate-900 dark:bg-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black uppercase tracking-wider text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                        >
                            <Download size={20} />
                            <span>Download CSV Report</span>
                        </button>
                    </div>

                    {selectedClassData && (
                        <div className="mt-8 pt-8 border-t border-slate-200 dark:border-slate-700">
                            <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3">Current Selection</p>
                            <div className="space-y-2 text-sm">
                                <p className="text-slate-900 dark:text-white"><span className="font-semibold">Class:</span> {selectedClassData.className}</p>
                                <p className="text-slate-900 dark:text-white"><span className="font-semibold">Subject:</span> {selectedClassData.subject}</p>
                                <p className="text-slate-900 dark:text-white"><span className="font-semibold">Department:</span> {selectedClassData.department}</p>
                                <p className="text-slate-900 dark:text-white"><span className="font-semibold">Faculty:</span> {selectedClassData.facultyId?.name || 'N/A'}</p>
                            </div>
                        </div>
                    )}
                </GlassCard>

                {/* Marks Reports */}
                <GlassCard className="p-8 rounded-2xl">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600">
                            <PieChart size={24} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white">Marks Reports</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Download marks and assessment records</p>
                        </div>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">Download all marks data from your classes in your preferred format</p>

                    <div className="space-y-3">
                        <button
                            onClick={() => handleDownloadReport('pdf', 'marks')}
                            disabled={downloading}
                            className="w-full flex items-center justify-center gap-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black uppercase tracking-wider text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                        >
                            <Download size={20} />
                            <span>Download PDF</span>
                        </button>
                        <button
                            onClick={() => handleDownloadReport('xlsx', 'marks')}
                            disabled={downloading}
                            className="w-full flex items-center justify-center gap-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black uppercase tracking-wider text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                        >
                            <Download size={20} />
                            <span>Download Excel</span>
                        </button>
                        <button
                            onClick={() => handleDownloadReport('csv', 'marks')}
                            disabled={downloading}
                            className="w-full flex items-center justify-center gap-3 bg-slate-900 dark:bg-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black uppercase tracking-wider text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                        >
                            <Download size={20} />
                            <span>Download CSV</span>
                        </button>
                        <button
                            onClick={() => handleDownloadReport('json', 'marks')}
                            disabled={downloading}
                            className="w-full flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-black uppercase tracking-wider text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                        >
                            <Download size={20} />
                            <span>Download JSON</span>
                        </button>
                    </div>
                </GlassCard>
            </div>

            {/* Tips */}
            <GlassCard className="p-6 bg-blue-50/50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <div className="space-y-3">
                    <h4 className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <FileText size={18} className="text-blue-600 dark:text-blue-400" />
                        Report Download Tips
                    </h4>
                    <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-2 ml-7">
                        <li>• <strong>PDF</strong>: Best for printing and official documentation</li>
                        <li>• <strong>Excel</strong>: Use for data analysis and further processing</li>
                        <li>• <strong>CSV</strong>: Universal format compatible with all systems</li>
                        <li>• <strong>JSON</strong>: Structured data format for integration with other systems</li>
                    </ul>
                </div>
            </GlassCard>
        </div>
    );
};

export default FacultyReports;
