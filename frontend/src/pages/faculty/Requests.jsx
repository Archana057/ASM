import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, CheckCircle2, XCircle, Clock, Search, Filter, MessageSquare, ShieldCheck, Activity, Wifi, WifiOff } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useRealtimeRequests, useRefetchOnUpdate } from '../../utils/socketHooks';
import toast from 'react-hot-toast';

const FacultyRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState('Pending');
    const { isConnected } = useSocket();
    const { requestUpdate } = useRealtimeRequests();

    const fetchRequests = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/requests');
            setRequests(data);
        } catch (error) {
            console.error('Error fetching applications:', error);
            toast.error('Failed to load leave applications.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    // Refetch on real-time updates (new requests from students)
    useRefetchOnUpdate(fetchRequests, requestUpdate, 500);

    const handleReview = async (id, status) => {
        const toastId = toast.loading(`${status === 'Approved' ? 'Approving' : 'Rejecting'} application...`);
        try {
            await api.put(`/requests/${id}`, { status });
            toast.success(`Application ${status.toLowerCase()} successfully!`, { id: toastId });
            fetchRequests();
        } catch (error) {
            console.error('Error reviewing application:', error);
            toast.error(error.response?.data?.message || 'Action failed.', { id: toastId });
        }
    };

    const getStatusStyles = (status) => {
        if (status === 'Approved') return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
        if (status === 'Rejected') return 'bg-red-500/10 text-red-600 border-red-500/20';
        return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    };

    const filteredRequests = requests.filter(req => {
        const matchesSearch = req.studentId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                             req.studentId?.rollNumber?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filter === 'All' || req.status === filter;
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                        <ShieldCheck size={12} />
                        <span>Leave Application Portal</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Leave<br /><span className="premium-gradient-text">Applications</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Review and approve student leave applications and attendance exemptions.
                    </p>
                </div>
                
                <div className="flex flex-wrap bg-slate-100 dark:bg-white/5 rounded-[1.5rem] md:rounded-[2.5rem] p-1.5 border border-slate-200/50 dark:border-white/5 shadow-inner">
                    {['Pending', 'Approved', 'Rejected', 'All'].map((f) => (
                        <button 
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`flex-1 md:flex-none px-4 md:px-8 py-2 md:py-3 rounded-xl md:rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all duration-500 ${filter === f ? 'bg-white dark:bg-white/10 text-indigo-600 dark:text-white shadow-2xl' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="glass-panel p-6 sm:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                <div className="flex items-center gap-6 mb-12">
                    <div className="relative flex-1 group">
                        <input 
                            type="text" 
                            placeholder="Filter by student name or roll number..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-16 pr-8 py-5 rounded-[2.5rem] bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-indigo-500/10 dark:text-white font-bold text-sm shadow-inner transition-all placeholder:text-slate-400"
                        />
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={24} />
                    </div>
                </div>

                <div className="space-y-6">
                    {loading ? (
                        [1, 2, 3].map(i => <div key={i} className="h-40 rounded-[2.5rem] bg-slate-100 dark:bg-white/5 animate-pulse" />)
                    ) : filteredRequests.length === 0 ? (
                        <div className="py-24 text-center">
                            <div className="w-24 h-24 bg-slate-50 dark:bg-white/5 rounded-[3rem] flex items-center justify-center mx-auto mb-8 border border-white dark:border-white/5 shadow-2xl">
                                <Filter size={40} className="text-slate-300 dark:text-slate-600" />
                            </div>
                            <h4 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">No requests found</h4>
                            <p className="text-slate-500 dark:text-slate-400 mt-3 font-medium text-lg">Try adjusting your filters or search terms.</p>
                        </div>
                    ) : (
                        <AnimatePresence mode="popLayout">
                            {filteredRequests.map((req, index) => (
                                <motion.div 
                                    layout
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ delay: index * 0.05, duration: 0.8 }}
                                    key={req._id}
                                    className="glass-panel p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-white/40 dark:border-white/5 flex flex-col lg:flex-row lg:items-center justify-between gap-8 group hover:border-indigo-500/30 transition-all duration-700 bg-white/40 dark:bg-white/5"
                                >
                                    <div className="flex-1 space-y-6">
                                        <div className="flex flex-wrap items-center gap-4">
                                            <div className="flex items-center gap-3 px-5 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl">
                                                <Activity size={14} strokeWidth={3} className="text-indigo-500" />
                                                {req.studentId?.name}
                                            </div>
                                            <div className="px-5 py-2 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                                {req.studentId?.rollNumber}
                                            </div>
                                            <div className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusStyles(req.status)}`}>
                                                {req.status}
                                            </div>
                                        </div>
                                        
                                        <div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <FileText className="text-indigo-500" size={18} />
                                                <h4 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">{req.type}</h4>
                                            </div>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed max-w-3xl">{req.reason}</p>
                                        </div>

                                        <div className="flex items-center gap-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                            <div className="flex items-center gap-2">
                                                <Clock size={14} /> Applied Date: {new Date(req.createdAt).toLocaleDateString()}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MessageSquare size={14} /> Duration: {req.days || 1} Day(s)
                                            </div>
                                        </div>
                                    </div>

                                    {req.status === 'Pending' && (
                                        <div className="flex gap-4">
                                            <button 
                                                onClick={() => handleReview(req._id, 'Approved')}
                                                className="px-8 py-4 rounded-2xl bg-emerald-500 text-white font-black text-[10px] uppercase tracking-widest shadow-2xl shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
                                            >
                                                <CheckCircle2 size={18} strokeWidth={3} /> Approve
                                            </button>
                                            <button 
                                                onClick={() => handleReview(req._id, 'Rejected')}
                                                className="px-8 py-4 rounded-2xl bg-rose-500 text-white font-black text-[10px] uppercase tracking-widest shadow-2xl shadow-rose-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
                                            >
                                                <XCircle size={18} strokeWidth={3} /> Reject
                                            </button>
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FacultyRequests;
