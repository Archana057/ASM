import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BookOpen, Plus, Download, Filter, TrendingUp, Award, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import GlassCard from '../../components/GlassCard';
import MarksTable from '../../components/MarksTable';
import MarksEntryModal from '../../components/MarksEntryModal';
import toast from 'react-hot-toast';
import { useRealtimeMarks, useRefetchOnUpdate } from '../../utils/socketHooks';

const FacultyMarks = () => {
    const [marks, setMarks] = useState([]);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [selectedMark, setSelectedMark] = useState(null);
    const [selectedClass, setSelectedClass] = useState('all');
    const [classes, setClasses] = useState([]);
    const [statistics, setStatistics] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [fetchError, setFetchError] = useState(false);

    const retryCountRef = useRef(0);
    const retryTimeoutRef = useRef(null);
    const MAX_RETRIES = 3;

    const { marksUpdate } = useRealtimeMarks();

    const calculateStatistics = (marksData) => {
        if (!marksData || marksData.length === 0) {
            setStatistics({ avgMarks: 0, highestMarks: 0, totalEntries: 0, averagePercentage: 0 });
            return;
        }
        const totalEntries = marksData.length;
        const avgMarks = (marksData.reduce((sum, m) => sum + m.obtainedMarks, 0) / totalEntries).toFixed(1);
        const highestMarks = Math.max(...marksData.map(m => m.obtainedMarks));
        const avgPercentage = (marksData.reduce((sum, m) => sum + m.percentage, 0) / totalEntries).toFixed(1);
        setStatistics({ avgMarks, highestMarks, totalEntries, averagePercentage: avgPercentage });
    };

    const fetchData = useCallback(async (isRetry = false) => {
        if (!isRetry) setLoading(true);
        setIsRefreshing(true);
        setFetchError(false);

        try {
            const { data: classesData } = await api.get('classes/faculty/my-classes');
            setClasses(classesData);

            const { data: marksData } = await api.get('marks/faculty/my-classes');
            setMarks(marksData);

            const { data: studentsData } = await api.get('users/students');
            setStudents(studentsData);

            calculateStatistics(marksData);
            retryCountRef.current = 0;

            if (!isRetry) {
                toast.success('Marks data loaded successfully');
            }
        } catch (error) {
            console.error('Error fetching marks:', error);

            if (retryCountRef.current < MAX_RETRIES) {
                const retryDelay = 2000 * (retryCountRef.current + 1);
                retryCountRef.current += 1;
                toast.error(`Failed to load. Retrying in ${retryDelay / 1000}s...`);
                retryTimeoutRef.current = setTimeout(() => {
                    fetchData(true);
                }, retryDelay);
            } else {
                setFetchError(true);
                toast.error('Failed to load marks data. Please try again later.');
            }
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        return () => {
            if (retryTimeoutRef.current) {
                clearTimeout(retryTimeoutRef.current);
            }
        };
    }, [fetchData]);

    useRefetchOnUpdate(fetchData, marksUpdate, 500);

    const handleAddMarks = () => {
        setSelectedMark(null);
        setShowModal(true);
    };

    const handleEditMarks = (mark) => {
        setSelectedMark(mark);
        setShowModal(true);
    };

    const handleSubmitMarks = async (formData) => {
        try {
            if (selectedMark) {
                await api.put(`marks/${selectedMark._id}`, {
                    obtainedMarks: formData.obtainedMarks,
                    remarks: formData.remarks
                });
            } else {
                await api.post('marks', formData);
            }
            await fetchData();
            toast.success('Marks saved successfully');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save marks');
            throw error;
        }
    };

    const handleDeleteMarks = async (markId) => {
        if (window.confirm('Are you sure you want to delete this mark entry?')) {
            try {
                await api.delete(`marks/${markId}`);
                await fetchData();
                toast.success('Mark entry deleted');
            } catch (error) {
                toast.error('Failed to delete mark entry');
            }
        }
    };

    const handleDownloadReport = async (format) => {
        try {
            const response = await api.get(`marks/download/report?format=${format}`, {
                responseType: format === 'json' ? 'json' : 'blob'
            });

            if (format === 'json') {
                const dataStr = JSON.stringify(response.data, null, 2);
                const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
                const link = document.createElement('a');
                link.href = dataUri;
                link.download = `marks-report-${new Date().toISOString().split('T')[0]}.json`;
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
                link.download = `marks-report-${new Date().toISOString().split('T')[0]}.${extension}`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            }
            toast.success(`Report downloaded as ${format.toUpperCase()}`);
        } catch (error) {
            toast.error(`Failed to download ${format} report`);
        }
    };

    const filteredMarks = selectedClass === 'all'
        ? marks
        : marks.filter(m => m.classId._id === selectedClass);

    return (
        <div className="space-y-6 sm:space-y-8 pb-20 max-w-7xl mx-auto">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 sm:gap-8 pb-2 sm:pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-purple-500/10 dark:from-blue-500/5 dark:to-purple-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                        <BookOpen size={12} />
                        <span>Faculty Marks Management</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Student <br /><span className="premium-gradient-text">Marks</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Manage and track student marks across your classes
                    </p>
                </div>

                <div className="flex flex-wrap gap-2 sm:gap-3 w-full md:w-auto">
                    <button
                        onClick={() => fetchData()}
                        disabled={isRefreshing}
                        className="w-full xs:w-auto flex items-center justify-center gap-2 bg-slate-600 hover:bg-slate-700 disabled:opacity-50 text-white px-4 sm:px-6 py-3 rounded-xl font-black uppercase tracking-wider text-xs md:text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                    >
                        <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                        <span>Refresh</span>
                    </button>

                    <button
                        onClick={handleAddMarks}
                        className="w-full xs:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 py-3 rounded-xl font-black uppercase tracking-wider text-xs md:text-sm shadow-lg hover:scale-105 active:scale-95 transition-all"
                    >
                        <Plus size={18} />
                        <span>Add Marks</span>
                    </button>

                    <div className="grid grid-cols-1 xs:grid-cols-3 gap-2 w-full md:w-auto bg-white/40 dark:bg-white/5 p-1.5 rounded-xl border border-white/20 backdrop-blur-sm">
                        <button onClick={() => handleDownloadReport('pdf')} className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg font-bold uppercase tracking-wider text-xs shadow-lg hover:scale-105 active:scale-95 transition-all">
                            <Download size={14} /> PDF
                        </button>
                        <button onClick={() => handleDownloadReport('xlsx')} className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-bold uppercase tracking-wider text-xs shadow-lg hover:scale-105 active:scale-95 transition-all">
                            <Download size={14} /> Excel
                        </button>
                        <button onClick={() => handleDownloadReport('csv')} className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-white dark:text-slate-900 text-white px-4 py-2.5 rounded-lg font-bold uppercase tracking-wider text-xs shadow-lg hover:scale-105 active:scale-95 transition-all">
                            <Download size={14} /> CSV
                        </button>
                    </div>
                </div>
            </div>

            {/* Error Alert */}
            {fetchError && (
                <GlassCard className="p-4 bg-red-50/80 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                    <div className="flex items-start gap-4">
                        <AlertCircle size={20} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <p className="font-semibold text-red-900 dark:text-red-200">Failed to load data</p>
                            <p className="text-sm text-red-800 dark:text-red-300 mt-1">
                                Could not load marks data after {MAX_RETRIES} attempts.
                                <button
                                    onClick={() => { retryCountRef.current = 0; fetchData(); }}
                                    className="ml-2 underline font-bold"
                                >
                                    Try again
                                </button>
                            </p>
                        </div>
                    </div>
                </GlassCard>
            )}

            {/* Statistics Cards */}
            {statistics && (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Total Entries</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.totalEntries}</p>
                            </div>
                            <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-600">
                                <BookOpen size={24} />
                            </div>
                        </div>
                    </GlassCard>
                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Average Marks</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.avgMarks}</p>
                            </div>
                            <div className="w-12 h-12 bg-indigo-500/10 rounded-lg flex items-center justify-center text-indigo-600">
                                <TrendingUp size={24} />
                            </div>
                        </div>
                    </GlassCard>
                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Avg Percentage</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.averagePercentage}%</p>
                            </div>
                            <div className="w-12 h-12 bg-violet-500/10 rounded-lg flex items-center justify-center text-violet-600">
                                <Award size={24} />
                            </div>
                        </div>
                    </GlassCard>
                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Highest Marks</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.highestMarks}</p>
                            </div>
                            <div className="w-12 h-12 bg-cyan-500/10 rounded-lg flex items-center justify-center text-cyan-600">
                                <Award size={24} />
                            </div>
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Class Filter */}
            {classes.length > 1 && (
                <GlassCard className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                        <Filter size={20} className="text-slate-600 dark:text-slate-400" />
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                        >
                            <option value="all">All Classes</option>
                            {classes.map(cls => (
                                <option key={cls._id} value={cls._id}>
                                    {cls.className} - {cls.subject}
                                </option>
                            ))}
                        </select>
                    </div>
                </GlassCard>
            )}

            {/* Marks Table */}
            <GlassCard className="p-4 sm:p-6 lg:p-8 rounded-2xl">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mb-6">Marks Records</h2>
                <MarksTable
                    marks={filteredMarks}
                    onEdit={handleEditMarks}
                    onDelete={handleDeleteMarks}
                    loading={loading}
                />
            </GlassCard>

            {/* Marks Entry Modal */}
            <MarksEntryModal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false);
                    setSelectedMark(null);
                }}
                onSubmit={handleSubmitMarks}
                mark={selectedMark}
                students={students}
                classes={classes}
                selectedClass={selectedClass}
            />
        </div>
    );
};

export default FacultyMarks;
