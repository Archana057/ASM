import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertTriangle, Info, BellRing, ChevronRight, Zap, ShieldCheck, Check } from 'lucide-react';
import api, { notificationAPI } from '../../services/api';
import toast from 'react-hot-toast';

const Alerts = () => {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [acknowledging, setAcknowledging] = useState(null);

    useEffect(() => {
        fetchAlerts();
    }, []);
    
    const fetchAlerts = async () => {
        try {
            const { data } = await notificationAPI.getAll();
            setAlerts(data || []);
        } catch (error) {
            console.error('Error fetching alerts:', error);
            toast.error('Failed to load notifications');
        } finally {
            setLoading(false);
        }
    };

    const handleAcknowledge = async (alertId) => {
        setAcknowledging(alertId);
        try {
            await notificationAPI.markRead(alertId);
            setAlerts(prev => prev.map(a => 
                a._id === alertId || a.id === alertId 
                    ? { ...a, read: true, acknowledged: true } 
                    : a
            ));
            toast.success('Notification acknowledged');
        } catch (error) {
            console.error('Error acknowledging alert:', error);
            toast.error('Failed to acknowledge notification');
        } finally {
            setAcknowledging(null);
        }
    };

    const getAlertStyles = (type) => {
        if (type === 'critical') return { 
            bg: 'bg-rose-500/5', 
            border: 'border-rose-500/20', 
            icon: <AlertTriangle className="text-rose-500" size={24} strokeWidth={2.5} />, 
            text: 'text-rose-600 dark:text-rose-400',
            glow: 'shadow-[0_0_30px_#f43f5e]'
        };
        if (type === 'warning') return { 
            bg: 'bg-amber-500/5', 
            border: 'border-amber-500/20', 
            icon: <BellRing className="text-amber-500" size={24} strokeWidth={2.5} />, 
            text: 'text-amber-600 dark:text-amber-400',
            glow: 'shadow-[0_0_30px_#f59e0b]'
        };
        return { 
            bg: 'bg-blue-500/5', 
            border: 'border-blue-500/20', 
            icon: <Info className="text-blue-500" size={24} strokeWidth={2.5} />, 
            text: 'text-blue-600 dark:text-blue-400',
            glow: 'shadow-[0_0_30px_#3b82f6]'
        };
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Just now';
        return new Date(dateString).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="space-y-12 pb-20 max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-500/10 dark:bg-rose-500/5 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-black uppercase tracking-widest">
                        <ShieldAlert size={12} />
                        <span>Academic Alerts</span>
                    </div>
                    <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        Academic<br /><span className="premium-gradient-text">Notifications</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-lg font-medium max-w-xl leading-relaxed">
                        Important notifications regarding your attendance status, subject warnings, and institutional updates.
                    </p>
                </div>
            </div>

            <div className="space-y-6">
                {loading ? (
                    <div className="py-24 flex items-center justify-center">
                        <div className="w-12 h-12 border-4 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
                    </div>
                ) : alerts.length > 0 ? alerts.map((alert, index) => {
                    const styles = getAlertStyles(alert.type || alert.severity || 'info');
                    return (
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            key={alert._id || alert.id || index}
                            className={`p-8 rounded-[3rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden group hover:bg-white dark:group-hover:bg-white/10 transition-all duration-700`}
                        >
                            <div className={`absolute top-0 right-0 w-64 h-64 ${styles.bg} blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2 opacity-50`} />
                            
                            <div className="flex flex-col md:flex-row items-start gap-8 relative z-10">
                                <div className={`w-16 h-16 bg-white dark:bg-white/5 rounded-3xl flex items-center justify-center border ${styles.border} ${styles.glow} group-hover:scale-110 transition-transform duration-500`}>
                                    {styles.icon}
                                </div>
                                <div className="flex-1 space-y-3">
                                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                                        <h3 className={`text-2xl font-black tracking-tight uppercase ${styles.text}`}>
                                            {alert.title}
                                        </h3>
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-400 opacity-50" />
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{formatDate(alert.createdAt || alert.date)}</span>
                                        </div>
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-300 text-lg font-medium leading-relaxed max-w-3xl">
                                        {alert.message}
                                    </p>
                                    <div className="pt-4 flex items-center gap-6">
                                        {alert.read || alert.acknowledged ? (
                                            <span className="text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-2 text-emerald-500">
                                                <Check size={14} strokeWidth={3} /> ACKNOWLEDGED
                                            </span>
                                        ) : (
                                            <button 
                                                onClick={() => handleAcknowledge(alert._id || alert.id)}
                                                disabled={acknowledging === (alert._id || alert.id)}
                                                className={`text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-2 ${styles.text} hover:scale-105 transition-transform disabled:opacity-50`}
                                            >
                                                {acknowledging === (alert._id || alert.id) ? (
                                                    <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                                ) : (
                                                    <ChevronRight size={14} strokeWidth={3} />
                                                )}
                                                ACKNOWLEDGE
                                            </button>
                                        )}
                                        <div className="h-4 w-[1px] bg-slate-200 dark:bg-white/10" />
                                        <button className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                                            VIEW DETAILS
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    );
                }) : (
                    <div className="py-24 text-center">
                        <div className="w-24 h-24 bg-slate-50 dark:bg-white/5 rounded-[3.5rem] flex items-center justify-center mx-auto mb-8 border border-white dark:border-white/5 shadow-2xl">
                            <ShieldCheck size={40} className="text-emerald-500" strokeWidth={2.5} />
                        </div>
                         <h4 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">No Active Alerts</h4>
                        <p className="text-slate-500 dark:text-slate-400 mt-3 font-medium text-lg">Your attendance and academic status are currently in good standing.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Alerts;
