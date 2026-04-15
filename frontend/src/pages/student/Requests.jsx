import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Plus, Send, Clock, CheckCircle2, XCircle, AlertCircle, ChevronDown, Calendar, Hash, CalendarDays } from 'lucide-react';
import { requestAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useRealtimeRequests, useRefetchOnUpdate } from '../../utils/socketHooks';
import toast from 'react-hot-toast';
import GlassCard from '../../components/GlassCard';

const Requests = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const { isConnected } = useSocket();
    const { requestUpdate } = useRealtimeRequests();
    
    const [formData, setFormData] = useState({
        type: 'Medical Leave',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        reason: ''
    });

    // Calculate number of days
    const calculateDays = () => {
        const start = new Date(formData.startDate);
        const end = new Date(formData.endDate);
        const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
        return diff > 0 ? diff : 1;
    };

    const fetchRequests = useCallback(async () => {
        try {
            const { data } = await requestAPI.getAll();
            setRequests(data || []);
        } catch (error) {
            console.error('Error fetching requests:', error);
            toast.error('Unable to load your applications');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    useRefetchOnUpdate(fetchRequests, requestUpdate, 500);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.reason.trim()) {
            toast.error('Please write a reason for your leave');
            return;
        }

        const days = calculateDays();
        if (days > 14) {
            toast.error('Leave cannot be more than 14 days at once');
            return;
        }
        
        setSubmitting(true);
        const toastId = toast.loading('Sending your application...');
        try {
            await requestAPI.create({
                ...formData,
                days: days,
                date: formData.startDate
            });
            toast.success('Application sent successfully! Your faculty will be notified.', { id: toastId });
            setIsMenuOpen(false);
            setFormData({
                type: 'Medical Leave',
                startDate: new Date().toISOString().split('T')[0],
                endDate: new Date().toISOString().split('T')[0],
                reason: ''
            });
            fetchRequests();
        } catch (error) {
            console.error('Error submitting application:', error);
            toast.error(error.response?.data?.message || 'Could not send application. Please try again.', { id: toastId });
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusIcon = (status) => {
        if (status === 'Approved') return <CheckCircle2 size={16} />;
        if (status === 'Rejected') return <XCircle size={16} />;
        return <Clock size={16} />;
    };

    const getStatusStyles = (status) => {
        if (status === 'Approved') return 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20';
        if (status === 'Rejected') return 'bg-red-500/10 text-red-600 border border-red-500/20';
        return 'bg-amber-500/10 text-amber-600 border border-amber-500/20';
    };

    const getStatusText = (status) => {
        if (status === 'Approved') return 'Approved ✓';
        if (status === 'Rejected') return 'Rejected';
        return 'Pending Review';
    };

    return (
        <div className="space-y-8 sm:space-y-12 pb-20 max-w-7xl mx-auto px-4 sm:px-0">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 sm:gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 dark:bg-blue-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                        <FileText size={12} />
                        <span>Leave Application</span>
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        Leave<br /><span className="premium-gradient-text">Applications</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-lg font-medium max-w-xl leading-relaxed">
                        Apply for leave and track your application status here.
                    </p>
                </div>
                <button 
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="flex items-center justify-center gap-3 sm:gap-4 bg-slate-900 dark:bg-white dark:text-slate-950 text-white px-6 sm:px-10 py-4 sm:py-5 rounded-xl sm:rounded-2xl font-black uppercase tracking-wider sm:tracking-[0.2em] text-[10px] sm:text-[11px] shadow-2xl transition-all active:scale-95 group relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-tr from-blue-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <Plus size={18} strokeWidth={3} className={`relative z-10 transition-transform duration-700 ${isMenuOpen ? 'rotate-45' : ''}`} />
                    <span className="relative z-10">{isMenuOpen ? 'Close' : 'New Application'}</span>
                </button>
            </div>

            {/* Application Form */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <div className="glass-panel p-6 sm:p-12 rounded-2xl sm:rounded-[3.5rem] border border-white/40 dark:border-white/5 relative shadow-2xl bg-white/40 dark:bg-white/5">
                            <div className="absolute top-0 right-6 sm:right-14 -mt-4">
                                <div className="px-4 sm:px-6 py-2 bg-blue-600 text-white rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-600/20">
                                    New Application
                                </div>
                            </div>
                            
                            <h3 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white mb-6 sm:mb-10 tracking-tighter uppercase flex items-center gap-3">
                                <Send className="text-blue-500" size={22} /> Fill Application Details
                            </h3>
                            
                            <form className="space-y-6 sm:space-y-10" onSubmit={handleSubmit}>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                                    {/* Leave Type */}
                                    <div className="space-y-2 sm:space-y-3 lg:col-span-2">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Leave Type</label>
                                        <div className="relative group">
                                            <select 
                                                value={formData.type}
                                                onChange={(e) => setFormData({...formData, type: e.target.value})}
                                                className="w-full px-6 sm:px-8 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-bold text-xs sm:text-sm appearance-none cursor-pointer transition-all"
                                            >
                                                <option value="Medical Leave">Medical Leave (Sick Leave)</option>
                                                <option value="Attendance Correction">Attendance Correction</option>
                                                <option value="Personal Leave">Personal Leave</option>
                                                <option value="Emergency">Emergency Leave</option>
                                                <option value="Event/Function">Event / College Function</option>
                                                <option value="Health Issue">Health Issue</option>
                                                <option value="Other">Other Reason</option>
                                            </select>
                                            <ChevronDown className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-500 transition-colors" size={18} />
                                        </div>
                                    </div>

                                    {/* Start Date */}
                                    <div className="space-y-2 sm:space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Start Date</label>
                                        <div className="relative group">
                                            <CalendarDays className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                                            <input 
                                                type="date" 
                                                value={formData.startDate}
                                                onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                                                className="w-full pl-12 sm:pl-14 pr-4 sm:pr-8 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-bold text-xs sm:text-sm appearance-none cursor-pointer transition-all" 
                                            />
                                        </div>
                                    </div>

                                    {/* End Date */}
                                    <div className="space-y-2 sm:space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">End Date</label>
                                        <div className="relative group">
                                            <CalendarDays className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                                            <input 
                                                type="date" 
                                                value={formData.endDate}
                                                min={formData.startDate}
                                                onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                                                className="w-full pl-12 sm:pl-14 pr-4 sm:pr-8 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-bold text-xs sm:text-sm appearance-none cursor-pointer transition-all" 
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Days Count Display */}
                                <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-500/10 rounded-xl border border-blue-200 dark:border-blue-500/20">
                                    <Clock size={18} className="text-blue-500" />
                                    <p className="text-sm font-bold text-blue-700 dark:text-blue-300">
                                        Total Days: <span className="text-lg">{calculateDays()}</span> {calculateDays() === 1 ? 'Day' : 'Days'}
                                    </p>
                                </div>

                                {/* Reason */}
                                <div className="space-y-2 sm:space-y-3">
                                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Reason for Leave</label>
                                    <textarea 
                                        rows="4" 
                                        value={formData.reason}
                                        onChange={(e) => setFormData({...formData, reason: e.target.value})}
                                        placeholder="Please write the reason for your leave clearly..." 
                                        className="w-full px-6 sm:px-8 py-4 sm:py-6 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-medium text-sm resize-none transition-all placeholder:text-slate-400"
                                    ></textarea>
                                </div>

                                {/* Info Note */}
                                <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-500/10 rounded-xl border border-amber-200 dark:border-amber-500/20">
                                    <AlertCircle size={18} className="text-amber-500 mt-0.5 flex-shrink-0" />
                                    <p className="text-xs text-amber-700 dark:text-amber-300">
                                        Your faculty will receive a notification about this application. Please provide genuine reasons only.
                                    </p>
                                </div>

                                {/* Buttons */}
                                <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-6 pt-4">
                                    <button 
                                        type="button" 
                                        onClick={() => setIsMenuOpen(false)} 
                                        disabled={submitting} 
                                        className="px-6 sm:px-10 py-4 sm:py-5 rounded-xl sm:rounded-2xl text-[10px] sm:text-[11px] font-black uppercase tracking-[0.15em] text-slate-400 hover:text-rose-500 transition-all disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        type="submit" 
                                        disabled={submitting} 
                                        className="flex items-center justify-center gap-3 sm:gap-4 bg-blue-600 hover:bg-blue-700 text-white px-8 sm:px-14 py-4 sm:py-5 rounded-xl sm:rounded-2xl font-black uppercase tracking-wider sm:tracking-[0.2em] text-[10px] sm:text-[11px] shadow-2xl shadow-blue-500/30 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {submitting ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Sending...
                                            </>
                                        ) : (
                                            <>
                                                <Send size={16} strokeWidth={3} /> Send Application
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Applications List */}
            <div className="space-y-6 sm:space-y-10">
                <div className="flex items-center gap-4 sm:gap-6 px-2 sm:px-4">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] sm:tracking-[0.5em] whitespace-nowrap">Your Applications</h3>
                    <div className="h-[1px] flex-1 bg-slate-200 dark:bg-white/5 rounded-full" />
                </div>
                
                <div className="grid grid-cols-1 gap-4 sm:gap-6">
                    {loading ? (
                        [1, 2].map(i => <div key={i} className="h-32 sm:h-40 rounded-xl sm:rounded-[2.5rem] bg-slate-100 dark:bg-white/5 animate-pulse" />)
                    ) : requests.length === 0 ? (
                        <div className="py-12 sm:py-20 text-center">
                            <FileText size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
                            <p className="text-slate-400 font-bold text-sm">You haven't applied for any leave yet</p>
                            <p className="text-slate-400 text-xs mt-1">Click "New Application" to apply for leave</p>
                        </div>
                    ) : requests.map((req, index) => (
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1, duration: 0.8 }}
                            key={req._id}
                        >
                            <div className="glass-panel p-5 sm:p-8 rounded-xl sm:rounded-[2.5rem] border border-white/40 dark:border-white/5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-8 group hover:border-blue-500/30 transition-all duration-700 bg-white/40 dark:bg-white/5">
                                <div className="flex-1 space-y-4 sm:space-y-6">
                                    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                                        <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-widest shadow-xl">
                                            <Hash size={10} strokeWidth={3} />
                                            {req._id.slice(-6).toUpperCase()}
                                        </div>
                                        <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-full text-[8px] sm:text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                            <Calendar size={10} />
                                            {new Date(req.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </div>
                                        <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 bg-blue-500/5 border border-blue-500/10 rounded-full text-[8px] sm:text-[9px] font-black text-blue-500 uppercase tracking-widest">
                                            <Clock size={10} />
                                            {req.days || 1} {(req.days || 1) === 1 ? 'Day' : 'Days'}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white group-hover:text-blue-500 transition-colors uppercase tracking-tighter">{req.type}</h4>
                                        <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium mt-2 sm:mt-3 leading-relaxed max-w-3xl">{req.reason}</p>
                                    </div>
                                </div>
                                
                                <div className={`px-6 sm:px-10 py-3 sm:py-5 rounded-xl sm:rounded-2xl flex items-center gap-3 sm:gap-4 font-black text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-[0.2em] shadow-2xl transition-all duration-500 group-hover:scale-105 ${getStatusStyles(req.status)}`}>
                                    <div className="p-1.5 rounded-lg bg-current/10">
                                        {getStatusIcon(req.status)}
                                    </div>
                                    {getStatusText(req.status)}
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Requests;
