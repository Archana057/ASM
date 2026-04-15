import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, GraduationCap, TrendingUp, AlertTriangle, BookOpen, Clock, Activity, Zap, Map } from 'lucide-react';
import api from '../../services/api';
import GlassCard from '../../components/GlassCard';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

const HODDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [deptInfo, setDeptInfo] = useState({ name: 'Your Department', facultyCount: 0, studentCount: 0 });

    useEffect(() => {
        const fetchHODData = async () => {
            try {
                // Fetch departmental analytics
                const { data } = await api.get('/analytics/faculty'); // Reusing faculty analytics contextually
                setStats(data);
                
                // Get user's department from profile
                const { data: profile } = await api.get('/auth/me');
                setDeptInfo({
                    name: profile.department || 'General Department',
                    facultyCount: 12, // Mock or fetch if endpoint exists
                    studentCount: data.totalStudents || 0
                });
            } catch (error) {
                console.error('Error fetching HOD data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchHODData();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-12 pb-20 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                        <Map size={12} />
                        <span>HOD Executive Suite</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        {deptInfo.name.split(' ').map((word, i) => i === 0 ? word : <><br /><span className="premium-gradient-text" key={i}>{word}</span></>)}
                        <br /><span className="premium-gradient-text">Management</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Comprehensive departmental oversight, real-time student monitoring, and academic performance analytics.
                    </p>
                </div>

                <div className="flex gap-4">
                     <div className="glass-panel px-8 py-5 rounded-[2rem] border border-white/40 dark:border-white/5 shadow-xl bg-white/40 dark:bg-white/5 flex items-center gap-6 group hover:translate-y-[-8px] transition-all duration-500">
                        <div className="w-12 h-12 bg-indigo-500/10 text-indigo-600 rounded-2xl flex items-center justify-center border border-indigo-500/20 shadow-lg">
                            <Users size={24} strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Faculty Size</p>
                            <p className="text-xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">{deptInfo.facultyCount}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Performance Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 glass-panel p-10 rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />
                    
                    <div className="flex justify-between items-center mb-12 relative z-10">
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">Departmental Attendance Index</h3>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">7-Day Rolling Trend</p>
                        </div>
                        <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-600 shadow-xl border border-indigo-500/20">
                            <Activity size={28} strokeWidth={2.5} />
                        </div>
                    </div>

                    <div className="h-80 w-full relative z-10">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats?.attendanceTrend || []}>
                                <defs>
                                    <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} opacity={0.3} />
                                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 900}} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 900}} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '2rem', border: 'none', backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)' }}
                                    itemStyle={{ fontWeight: 900, textTransform: 'uppercase', fontSize: '10px' }}
                                />
                                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={6} fillOpacity={1} fill="url(#colorTrend)" animationDuration={2000} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="space-y-8">
                    {[
                        { title: 'Total Enrolled', value: deptInfo.studentCount, icon: GraduationCap, color: 'blue' },
                        { title: 'Average Attendance', value: stats?.attendanceIndex || '0%', icon: TrendingUp, color: 'emerald' },
                        { title: 'Critical Watchlist', value: stats?.studentMonitoringData?.filter(s => s.risk === 'High').length || 0, icon: AlertTriangle, color: 'rose' }
                    ].map((card, i) => (
                        <div key={i} className="glass-panel p-8 rounded-[2.5rem] border border-white/40 dark:border-white/5 shadow-xl bg-white/40 dark:bg-white/5 flex items-center gap-6 group hover:translate-y-[-8px] transition-all duration-500">
                            <div className={`w-16 h-16 bg-${card.color}-500/10 text-${card.color}-600 rounded-2xl flex items-center justify-center border border-${card.color}-500/20 group-hover:scale-110 transition-transform shadow-lg`}>
                                <card.icon size={28} strokeWidth={2.5} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-1">{card.title}</p>
                                <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">{card.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Critical Watchlist Table */}
            <div className="glass-panel p-10 rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                <div className="flex justify-between items-center mb-10">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase flex items-center gap-4">
                            <Zap className="text-amber-500" />
                            Academic Warning Watchlist
                        </h3>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">Students below minimum attendance threshold ({deptInfo.name})</p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-100 dark:border-white/5">
                                <th className="text-left py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">Student Name</th>
                                <th className="text-left py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">College ID</th>
                                <th className="text-left py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">Attendance</th>
                                <th className="text-left py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">Status</th>
                                <th className="text-right py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats?.studentMonitoringData || []).slice(0, 5).map((student, i) => (
                                <tr key={i} className="border-b border-slate-100 dark:border-white/5 group hover:bg-slate-50/50 dark:hover:bg-white/5 transition-all">
                                    <td className="py-6 px-4">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-black text-xs">
                                                {student.name.charAt(0)}
                                            </div>
                                            <span className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">{student.name}</span>
                                        </div>
                                    </td>
                                    <td className="py-6 px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">{student.roll}</td>
                                    <td className="py-6 px-4">
                                        <div className="flex flex-col gap-2">
                                            <span className="text-sm font-black text-slate-900 dark:text-white uppercase">{student.attendance}</span>
                                            <div className="w-24 h-1.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full rounded-full ${student.risk === 'High' ? 'bg-rose-500' : student.risk === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                    style={{ width: student.attendance }}
                                                />
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-6 px-4">
                                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                                            student.risk === 'High' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 
                                            student.risk === 'Medium' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 
                                            'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                        }`}>
                                            {student.risk} RISK
                                        </span>
                                    </td>
                                    <td className="py-6 px-4 text-right">
                                        <button className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest hover:underline">Notify Faculty</button>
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

export default HODDashboard;
