import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertTriangle, Info, BellRing, ChevronRight, CheckCircle2, Check, Bell, Inbox } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const Notifications = () => {
    const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();
    const { user } = useAuth();
    const [filter, setFilter] = useState('all'); // all, unread

    const filteredNotifications = filter === 'unread' 
        ? notifications.filter(n => !n.isRead) 
        : notifications;

    const getNotificationStyles = (type) => {
        const t = type?.toLowerCase();
        if (t === 'alert' || t === 'error' || t === 'critical') return { 
            bg: 'bg-rose-500/5', 
            border: 'border-rose-500/20', 
            icon: <AlertTriangle className="text-rose-500" size={24} strokeWidth={2.5} />, 
            text: 'text-rose-600 dark:text-rose-400',
            glow: 'shadow-[0_0_30px_#f43f5e20]'
        };
        if (t === 'warning') return { 
            bg: 'bg-amber-500/5', 
            border: 'border-amber-500/20', 
            icon: <BellRing className="text-amber-500" size={24} strokeWidth={2.5} />, 
            text: 'text-amber-600 dark:text-amber-400',
            glow: 'shadow-[0_0_30px_#f59e0b20]'
        };
        if (t === 'success') return { 
            bg: 'bg-emerald-500/5', 
            border: 'border-emerald-500/20', 
            icon: <CheckCircle2 className="text-emerald-500" size={24} strokeWidth={2.5} />, 
            text: 'text-emerald-600 dark:text-emerald-400',
            glow: 'shadow-[0_0_30px_#10b98120]'
        };
        return { 
            bg: 'bg-blue-500/5', 
            border: 'border-blue-500/20', 
            icon: <Info className="text-blue-500" size={24} strokeWidth={2.5} />, 
            text: 'text-blue-600 dark:text-blue-400',
            glow: 'shadow-[0_0_30px_#3b82f620]'
        };
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Just now';
        const date = new Date(dateString);
        return date.toLocaleDateString(undefined, { 
            month: 'short', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    };

    return (
        <div className="space-y-8 sm:space-y-12 pb-20 max-w-5xl mx-auto px-4 sm:px-0">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 sm:gap-8 pb-4">
                <div className="space-y-3">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                        <Bell size={12} />
                        <span>Real-time Updates</span>
                    </div>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                        Activity<br /><span className="premium-gradient-text">Notifications</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-base sm:text-lg font-medium max-w-xl leading-relaxed">
                        Stay updated with real-time alerts regarding your account, academic status, and system updates.
                    </p>
                </div>
                
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => markAllAsRead()}
                        className="px-4 py-2 sm:px-6 sm:py-3 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-[10px] sm:text-xs font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-white/10 transition-all shadow-sm"
                    >
                        Mark All Read
                    </button>
                    <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-2xl border border-slate-200 dark:border-white/10">
                        <button 
                            onClick={() => setFilter('all')}
                            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'all' ? 'bg-white dark:bg-white/10 text-indigo-600 dark:text-white shadow-sm' : 'text-slate-400'}`}
                        >
                            All
                        </button>
                        <button 
                            onClick={() => setFilter('unread')}
                            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'unread' ? 'bg-white dark:bg-white/10 text-indigo-600 dark:text-white shadow-sm' : 'text-slate-400'}`}
                        >
                            Unread
                        </button>
                    </div>
                </div>
            </div>

            {/* Notifications List */}
            <div className="space-y-4 sm:space-y-6">
                {loading ? (
                    <div className="py-24 flex flex-col items-center justify-center space-y-4">
                        <div className="w-12 h-12 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
                        <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Loading Feed...</p>
                    </div>
                ) : filteredNotifications.length > 0 ? (
                    <AnimatePresence mode="popLayout">
                        {filteredNotifications.map((notification, index) => {
                            const styles = getNotificationStyles(notification.type);
                            return (
                                <motion.div 
                                    layout
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                                    key={notification._id || index}
                                    className={`p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] border ${notification.isRead ? 'border-slate-100 dark:border-white/5 bg-white/40 dark:bg-white/5' : 'border-indigo-500/30 bg-white dark:bg-white/10 shadow-xl shadow-indigo-500/5'} relative overflow-hidden group transition-all duration-500`}
                                >
                                    <div className="flex items-start gap-4 sm:gap-6 relative z-10">
                                        <div className={`shrink-0 w-12 h-12 sm:w-14 sm:h-14 bg-white dark:bg-white/5 rounded-2xl sm:rounded-[1.25rem] flex items-center justify-center border ${styles.border} ${styles.glow} group-hover:scale-110 transition-transform duration-500`}>
                                            {styles.icon}
                                        </div>
                                        <div className="flex-1 space-y-2 sm:space-y-3">
                                            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                                                <h3 className={`text-lg sm:text-xl font-black tracking-tight uppercase ${styles.text}`}>
                                                    {notification.title}
                                                </h3>
                                                <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">{formatDate(notification.createdAt)}</span>
                                            </div>
                                            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base font-medium leading-relaxed">
                                                {notification.message}
                                            </p>
                                            <div className="pt-2 flex items-center gap-4 sm:gap-6">
                                                {!notification.isRead && (
                                                    <button 
                                                        onClick={() => markAsRead(notification._id)}
                                                        className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 text-indigo-600 dark:text-indigo-400 hover:scale-105 transition-transform"
                                                    >
                                                        <Check size={14} strokeWidth={3} /> MARK AS READ
                                                    </button>
                                                )}
                                                {notification.isRead && (
                                                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 text-slate-400">
                                                        READ
                                                    </span>
                                                )}
                                                <div className="h-4 w-[1px] bg-slate-200 dark:bg-white/10" />
                                                <button className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                                                    DELETE
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                ) : (
                    <div className="py-24 text-center">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-slate-50 dark:bg-white/5 rounded-[2.5rem] sm:rounded-[3rem] flex items-center justify-center mx-auto mb-6 sm:mb-8 border border-white dark:border-white/5 shadow-xl">
                            <Inbox size={32} className="text-slate-300" strokeWidth={2} />
                        </div>
                         <h4 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">Inbox Clear</h4>
                        <p className="text-slate-500 dark:text-slate-400 mt-2 sm:mt-3 font-medium text-base sm:text-lg">No {filter === 'unread' ? 'unread' : ''} notifications matching your filter.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Notifications;
