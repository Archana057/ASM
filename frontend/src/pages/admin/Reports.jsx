import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, TrendingDown, TrendingUp, Filter, Download, FileText, Calendar as CalendarIcon, ChevronRight, PieChart as PieChartIcon, Activity, Database, Zap, FileSpreadsheet } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Legend, Cell, PieChart, Pie } from 'recharts';
import api from '../../services/api';
import GlassCard from '../../components/GlassCard';
import { downloadCSV } from '../../utils/csvExport';
import toast from 'react-hot-toast';
import useDepartments from '../../hooks/useDepartments';
import { toCanonicalDepartment } from '../../utils/departments';

const AdminReports = () => {
    const [isGenerating, setIsGenerating] = useState(false);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        startDate: '',
        endDate: '',
        department: ''
    });
    const { departments } = useDepartments();

    // Fetch stats with filter parameters
    const fetchStats = async (filterParams = {}) => {
        try {
            setLoading(true);
            const params = {};
            if (filterParams.startDate) params.startDate = filterParams.startDate;
            if (filterParams.endDate) params.endDate = filterParams.endDate;
            if (filterParams.department) params.department = filterParams.department;
            
            const { data } = await api.get('/analytics/institution', { params });
            // Validate data structure
            const validatedStats = {
                avgAttendance: Number(data?.avgAttendance || 0),
                departmentTrends: Array.isArray(data?.departmentTrends) ? data.departmentTrends : [],
                monthlyTrends: Array.isArray(data?.monthlyTrends) ? data.monthlyTrends : []
            };
            setStats(validatedStats);
        } catch (error) {
            console.error('Error fetching institutional reports stats:', error);
            // Set default empty state on error
            setStats({
                avgAttendance: 0,
                departmentTrends: [],
                monthlyTrends: []
            });
            toast.error('Failed to fetch report data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats(filters);
    }, []);

    // Handle filter changes
    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    // Apply filters
    const handleApplyFilters = () => {
        fetchStats(filters);
        setShowFilters(false);
    };

    // Reset filters
    const handleResetFilters = () => {
        setFilters({ startDate: '', endDate: '', department: '' });
        fetchStats({});
    };

    // Derived Data
    const departmentData = stats?.departmentTrends?.map(d => ({
        name: toCanonicalDepartment(d.dept, departments),
        present: d.attendance,
        absent: 100 - d.attendance
    })) || [];
    const availableDepartments =
        departments.length > 0
            ? departments
            : [...new Set(departmentData.map((item) => item.name).filter(Boolean))];

    const monthlyData = stats?.monthlyTrends || [];

    // Download report in specified format with filters
    const handleDownloadReport = async (format = 'pdf') => {
        setIsGenerating(true);
        const toastId = toast.loading(`Generating ${format.toUpperCase()} report...`);
        
        try {
            const params = { format };
            if (filters.startDate) params.startDate = filters.startDate;
            if (filters.endDate) params.endDate = filters.endDate;
            if (filters.department) params.department = filters.department;

            const response = await api.get('/reports/institution/download', {
                params,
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
            console.error('Error generating report:', error);
            toast.error(error.response?.data?.message || 'Failed to generate report. Please try again.', { id: toastId });
        } finally {
            setIsGenerating(false);
        }
    };

    // Legacy CSV download for backward compatibility
    const handleGenerateCSV = async () => {
        setIsGenerating(true);
        const toastId = toast.loading('Generating CSV report...');
        try {
            const params = {};
            if (filters.startDate) params.startDate = filters.startDate;
            if (filters.endDate) params.endDate = filters.endDate;
            if (filters.department) params.department = filters.department;

            const { data } = await api.get('/analytics/institution/detailed', { params });
            
            // Validate and sanitize data
            const csvData = (Array.isArray(data) ? data : []).map(row => ({
                'Department': row.dept || 'N/A',
                'Total Students': Number(row.totalStudents || 0),
                'Present Days': Number(row.presentDays || 0),
                'Total Days': Number(row.totalDays || 0),
                'Attendance %': `${Number(row.attendance || 0)}%`,
                'Risk Status': Number(row.attendance || 0) < 75 ? 'HIGH' : 'LOW'
            })).filter(row => row); // Filter out any invalid entries

            if (csvData.length === 0) {
                toast.warning('No data available for the selected filters', { id: toastId });
                return;
            }

            downloadCSV(csvData, `Institutional_Attendance_Report_${new Date().toISOString().split('T')[0]}`);
            toast.success("CSV Report downloaded successfully", { id: toastId });
        } catch (error) {
            console.error('Error generating CSV:', error);
            toast.error(error.response?.data?.message || "Failed to generate CSV report.", { id: toastId });
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="space-y-8 sm:space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 sm:gap-8 pb-2 sm:pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-purple-500/10 dark:from-blue-500/5 dark:to-purple-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                        <Database size={12} />
                        <span>Admin Reports Center</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Academic<br /><span className="premium-gradient-text">Reports</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Generate and download detailed attendance reports in PDF, Excel, or CSV format.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2 sm:gap-3 w-full md:w-auto">
                    {/* Filter Button */}
                    <button 
                        onClick={() => setShowFilters(!showFilters)}
                        className={`w-full xs:w-auto flex items-center justify-center gap-2 px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl font-black uppercase tracking-wider text-[10px] md:text-[11px] shadow-xl hover:scale-105 active:scale-95 transition-all border ${showFilters ? 'bg-blue-600 text-white border-blue-500' : 'bg-white dark:bg-white/5 dark:text-white text-slate-900 border-slate-100 dark:border-white/10'}`}
                    >
                        <Filter size={16} className={`${showFilters ? 'rotate-180' : ''} transition-transform duration-500`} />
                        <span>{showFilters ? 'Hide' : 'Filter'}</span>
                    </button>
                    
                    {/* Download Buttons */}
                    <div className="grid grid-cols-1 xs:grid-cols-3 gap-2 w-full md:w-auto bg-white/40 dark:bg-white/5 p-1.5 rounded-xl border border-white/20 backdrop-blur-sm">
                        <button
                            onClick={() => handleDownloadReport('pdf')}
                            disabled={isGenerating}
                            className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 md:px-5 py-3 md:py-3.5 rounded-lg md:rounded-xl font-black uppercase tracking-wider text-[10px] md:text-[11px] shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <FileText size={16} />
                            <span>PDF</span>
                        </button>
                        <button
                            onClick={() => handleDownloadReport('xlsx')}
                            disabled={isGenerating}
                            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 md:px-5 py-3 md:py-3.5 rounded-lg md:rounded-xl font-black uppercase tracking-wider text-[10px] md:text-[11px] shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <FileSpreadsheet size={16} />
                            <span>Excel</span>
                        </button>
                        <button
                            onClick={handleGenerateCSV}
                            disabled={isGenerating}
                            className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-white dark:text-slate-900 text-white px-4 md:px-5 py-3 md:py-3.5 rounded-lg md:rounded-xl font-black uppercase tracking-wider text-[10px] md:text-[11px] shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                        >
                            {isGenerating ? (
                                <div className="w-4 h-4 border-2 border-slate-400 border-t-blue-500 rounded-full animate-spin" />
                            ) : (
                                <Download size={16} />
                            )}
                            <span>CSV</span>
                        </button>
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {showFilters && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mb-8"
                    >
                        <div className="glass-panel p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-[2.5rem] bg-white/40 dark:bg-white/5 border border-white/20 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Start Date</label>
                                    <input 
                                        type="date" 
                                        name="startDate"
                                        value={filters.startDate}
                                        onChange={handleFilterChange}
                                        className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs font-bold" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">End Date</label>
                                    <input 
                                        type="date" 
                                        name="endDate"
                                        value={filters.endDate}
                                        onChange={handleFilterChange}
                                        className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs font-bold" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Department</label>
                                    <select 
                                        name="department"
                                        value={filters.department}
                                        onChange={handleFilterChange}
                                        className="w-full px-6 py-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 text-xs font-bold appearance-none"
                                    >
                                        <option value="">All Departments</option>
                                        {availableDepartments.map((department) => (
                                            <option key={department} value={department}>{department}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="flex gap-3 justify-end">
                                <button
                                    onClick={handleResetFilters}
                                    className="px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold uppercase hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                                >
                                    Reset
                                </button>
                                <button
                                    onClick={handleApplyFilters}
                                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold uppercase hover:bg-blue-700 transition-colors"
                                >
                                    Apply Filters
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10">
                {/* Attendance Trend */}
                <div className="glass-panel p-6 sm:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />

                    <div className="flex justify-between items-center mb-12 relative z-10">
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">Attendance Trends</h3>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">Overall Attendance Percentage</p>
                        </div>
                        <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-600 shadow-xl border border-blue-500/20">
                            <TrendingUp size={28} strokeWidth={2.5} />
                        </div>
                    </div>

                    <div className="h-64 sm:h-72 lg:h-80 w-full relative z-10">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={monthlyData}>
                                <defs>
                                    <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} opacity={0.3} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 900}} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 900}} domain={[0, 100]} />
                                <RechartsTooltip
                                    contentStyle={{ borderRadius: '2rem', border: 'none', backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)' }}
                                    itemStyle={{ fontWeight: 900, textTransform: 'uppercase', fontSize: '10px' }}
                                />
                                <Area type="monotone" dataKey="attendance" stroke="#3b82f6" strokeWidth={6} fillOpacity={1} fill="url(#colorTrend)" animationDuration={2000} />
                                <Area type="monotone" dataKey="target" stroke="#94a3b8" strokeWidth={2} strokeDasharray="12 12" fillOpacity={0} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Department Distribution */}
                <div className="glass-panel p-6 sm:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />

                    <div className="flex justify-between items-center mb-12 relative z-10">
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">Department Statistics</h3>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">Average Attendance by Department</p>
                        </div>
                        <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-600 shadow-xl border border-indigo-500/20">
                            <BarChart3 size={28} strokeWidth={2.5} />
                        </div>
                    </div>

                    <div className="h-64 sm:h-72 lg:h-80 w-full relative z-10">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={departmentData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} opacity={0.3} />
                                <XAxis dataKey="name" hide />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 900}} />
                                <RechartsTooltip
                                    cursor={{fill: 'rgba(99, 102, 241, 0.05)'}}
                                    contentStyle={{ borderRadius: '2rem', border: 'none', shadow: 'xl' }}
                                    itemStyle={{ fontWeight: 900, textTransform: 'uppercase', fontSize: '10px' }}
                                />
                                <Bar dataKey="present" name="Present %" fill="#6366f1" radius={[15, 15, 0, 0]} barSize={45} />
                                <Bar dataKey="absent" name="Absent %" fill="#f43f5e" radius={[15, 15, 0, 0]} barSize={45} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Quick Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {[
                    { title: 'Average Attendance', value: `${stats?.avgAttendance || 0}%`, icon: Activity, color: 'emerald' },
                    {
                        title: 'Low Attendance Dept.',
                        value:
                            toCanonicalDepartment(
                                stats?.departmentTrends?.sort((a, b) => a.attendance - b.attendance)[0]?.dept,
                                departments
                            ) || 'N/A',
                        icon: Zap,
                        color: 'rose'
                    },
                    { title: 'System Status', value: 'Operational', icon: FileText, color: 'blue' }
                ].map((card, i) => (
                    <div key={i} className="glass-panel p-4 sm:p-6 md:p-8 rounded-2xl md:rounded-[3rem] border border-white/40 dark:border-white/5 shadow-xl bg-white/40 dark:bg-white/5 flex items-center gap-4 sm:gap-6 group hover:translate-y-[-8px] transition-all duration-500">
                        <div className={`w-12 h-12 md:w-16 md:h-16 bg-${card.color}-500/10 text-${card.color}-600 rounded-[1.2rem] md:rounded-[1.5rem] flex items-center justify-center border border-${card.color}-500/20 group-hover:scale-110 transition-transform shadow-lg`}>
                            <card.icon className="w-6 h-6 md:w-[30px] md:h-[30px]" strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] text-slate-400 mb-1">{card.title}</p>
                            <p className="text-lg md:text-xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">{card.value}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AdminReports;
