import React, { useState, useEffect } from 'react';
import { Award, TrendingUp, Download, Calendar } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import GlassCard from '../../components/GlassCard';
import MarksTable from '../../components/MarksTable';
import toast from 'react-hot-toast';
import { useRealtimeMarks, useRefetchOnUpdate } from '../../utils/socketHooks';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip as RechartsTooltip } from 'recharts';

const StudentMarks = () => {
    const { user } = useAuth();
    const [marks, setMarks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statistics, setStatistics] = useState(null);
    const [gradeDistribution, setGradeDistribution] = useState([]);
    const { marksUpdate } = useRealtimeMarks();

    useEffect(() => {
        fetchMarks();
    }, []);

    const normalizeMarkRecord = (mark) => ({
        ...mark,
        studentId: mark.studentId || {
            name: user?.name || '--',
            email: user?.email || '--',
            rollNumber: user?.rollNumber || user?.collegeId || '--'
        },
        subject:
            mark.subject ||
            mark.classId?.subject ||
            mark.classId?.subjectId?.name ||
            mark.classId?.className ||
            mark.classId?.name ||
            'Subject Not Assigned',
        obtainedMarks: Number(mark.obtainedMarks ?? 0),
        totalMarks: Number(mark.totalMarks ?? 0),
        percentage:
            Number(mark.percentage) ||
            ((Number(mark.totalMarks) || 0) > 0
                ? (Number(mark.obtainedMarks || 0) / Number(mark.totalMarks)) * 100
                : 0)
    });

    const fetchMarks = async () => {
        try {
            setLoading(true);
            const { data } = await api.get(`marks/student/${user._id}`);
            const normalizedData = (Array.isArray(data) ? data : []).map(normalizeMarkRecord);
            setMarks(normalizedData);
            calculateStatistics(normalizedData);
            calculateGradeDistribution(normalizedData);
        } catch (error) {
            console.error('Error fetching marks:', error);
            toast.error('Failed to load marks');
        } finally {
            setLoading(false);
        }
    };

    const calculateStatistics = (marksData) => {
        if (!marksData || marksData.length === 0) {
            setStatistics({
                totalExams: 0,
                averagePercentage: 0,
                overallGrade: '--',
                totalObtainedMarks: 0,
                totalMaximumMarks: 0
            });
            return;
        }

        const totalExams = marksData.length;
        const avgPercentage = (marksData.reduce((sum, m) => sum + m.percentage, 0) / totalExams).toFixed(1);
        let overallGrade = 'F';
        const avgPercentageNum = parseFloat(avgPercentage);
        if (avgPercentageNum >= 90) overallGrade = 'A';
        else if (avgPercentageNum >= 80) overallGrade = 'B';
        else if (avgPercentageNum >= 70) overallGrade = 'C';
        else if (avgPercentageNum >= 60) overallGrade = 'D';

        const totalObtainedMarks = marksData.reduce((sum, m) => sum + Number(m.obtainedMarks || 0), 0);
        const totalMaximumMarks = marksData.reduce((sum, m) => sum + Number(m.totalMarks || 0), 0);

        setStatistics({
            totalExams,
            averagePercentage: avgPercentage,
            overallGrade,
            totalObtainedMarks,
            totalMaximumMarks
        });
    };

    const calculateGradeDistribution = (marksData) => {
        const gradeCount = { A: 0, B: 0, C: 0, D: 0, F: 0 };
        marksData.forEach(m => {
            gradeCount[m.grade]++;
        });

        const distribution = [
            { name: 'Grade A', value: gradeCount.A, color: '#3b82f6' },
            { name: 'Grade B', value: gradeCount.B, color: '#8b5cf6' },
            { name: 'Grade C', value: gradeCount.C, color: '#06b6d4' },
            { name: 'Grade D', value: gradeCount.D, color: '#ec4899' },
            { name: 'Grade F', value: gradeCount.F, color: '#ef4444' }
        ].filter(item => item.value > 0);

        setGradeDistribution(distribution);
    };

    const handleDownloadReport = async (format) => {
        try {
            const response = await api.get(`marks/download/report?format=${format}`, {
                responseType: format === 'json' ? 'json' : 'blob'
            });

            if (format === 'json') {
                const dataStr = JSON.stringify(response.data, null, 2);
                const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
                const link = document.createElement('a');
                link.href = dataUri;
                link.download = `my-marks-${new Date().toISOString().split('T')[0]}.json`;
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
                link.download = `my-marks-${new Date().toISOString().split('T')[0]}.${extension}`;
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

    useRefetchOnUpdate(fetchMarks, marksUpdate, 500);

    return (
        <div className="space-y-6 sm:space-y-8 pb-20 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 sm:gap-8 pb-2 sm:pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-purple-500/10 dark:from-blue-500/5 dark:to-purple-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                        <Award size={12} />
                        <span>My Academic Performance</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        My <br /><span className="premium-gradient-text">Marks</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        View your academic performance and download reports
                    </p>
                </div>

                <div className="grid grid-cols-1 xs:grid-cols-3 gap-2 w-full md:w-auto bg-white/40 dark:bg-white/5 p-1.5 rounded-xl border border-white/20 backdrop-blur-sm">
                    <button
                        onClick={() => handleDownloadReport('pdf')}
                        className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg font-bold uppercase tracking-wider text-xs shadow-lg hover:scale-105 active:scale-95 transition-all"
                    >
                        <Download size={14} />
                        PDF
                    </button>
                    <button
                        onClick={() => handleDownloadReport('xlsx')}
                        className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-bold uppercase tracking-wider text-xs shadow-lg hover:scale-105 active:scale-95 transition-all"
                    >
                        <Download size={14} />
                        Excel
                    </button>
                    <button
                        onClick={() => handleDownloadReport('csv')}
                        className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-white dark:text-slate-900 text-white px-4 py-2.5 rounded-lg font-bold uppercase tracking-wider text-xs shadow-lg hover:scale-105 active:scale-95 transition-all"
                    >
                        <Download size={14} />
                        CSV
                    </button>
                </div>
            </div>

            {/* Statistics Cards */}
            {statistics && (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                    <GlassCard className="p-6 bg-gradient-to-br from-blue-50/70 to-indigo-50/40 dark:from-blue-500/10 dark:to-indigo-500/5 border border-blue-200/40 dark:border-blue-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Total Exams</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.totalExams}</p>
                            </div>
                            <Calendar size={24} className="text-blue-500" />
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6 bg-gradient-to-br from-cyan-50/70 to-sky-50/40 dark:from-cyan-500/10 dark:to-sky-500/5 border border-cyan-200/40 dark:border-cyan-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Average %</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.averagePercentage}%</p>
                            </div>
                            <TrendingUp size={24} className="text-emerald-500" />
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6 bg-gradient-to-br from-violet-50/70 to-fuchsia-50/40 dark:from-violet-500/10 dark:to-fuchsia-500/5 border border-violet-200/40 dark:border-violet-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Overall Grade</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.overallGrade}</p>
                            </div>
                            <Award size={24} className="text-purple-500" />
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6 bg-gradient-to-br from-emerald-50/70 to-teal-50/40 dark:from-emerald-500/10 dark:to-teal-500/5 border border-emerald-200/40 dark:border-emerald-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Total Obtained</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.totalObtainedMarks}</p>
                            </div>
                            <div className="text-2xl">✅</div>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6 bg-gradient-to-br from-amber-50/70 to-orange-50/40 dark:from-amber-500/10 dark:to-orange-500/5 border border-amber-200/40 dark:border-amber-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Total Maximum</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white">{statistics.totalMaximumMarks}</p>
                            </div>
                            <div className="text-2xl">🎯</div>
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {/* Grade Distribution */}
                {gradeDistribution.length > 0 && (
                    <GlassCard className="p-4 sm:p-6 lg:p-8 rounded-2xl lg:col-span-1">
                        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6">Grade Distribution</h2>
                        <div className="h-64 sm:h-72 lg:h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={gradeDistribution}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={2}
                                        dataKey="value"
                                    >
                                        {gradeDistribution.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip
                                        contentStyle={{ 
                                            borderRadius: '1rem', 
                                            border: 'none', 
                                            backgroundColor: 'rgba(255,255,255,0.9)',
                                            backdropFilter: 'blur(10px)'
                                        }}
                                    />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassCard>
                )}

                {/* Marks Table */}
                <GlassCard className="p-4 sm:p-6 lg:p-8 rounded-2xl lg:col-span-2">
                    <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6">All Marks Records</h2>
                    <MarksTable
                        marks={marks}
                        loading={loading}
                        currentUser={user}
                    />
                </GlassCard>
            </div>
        </div>
    );
};

export default StudentMarks;
