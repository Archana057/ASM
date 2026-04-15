import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users, Clock, ArrowRight, ShieldCheck, Zap, ChevronRight, Binary, Wifi, WifiOff, User, GraduationCap, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { classAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useRealtimeEnrollment, useRealtimeClasses, useRefetchOnUpdate } from '../../utils/socketHooks';

const FacultyClasses = () => {
    const { user } = useAuth();
    const { isConnected } = useSocket();
    const [classesData, setClassesData] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Real-time hooks
    const { enrollmentUpdate } = useRealtimeEnrollment();
    const { classUpdate } = useRealtimeClasses();

    const fetchClasses = useCallback(async () => {
        try {
            // Fetch only classes assigned to this faculty member
            const { data } = await classAPI.getByFaculty(user._id || user.id);
            setClassesData(data);
        } catch (error) {
            console.error('Error fetching faculty classes:', error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (user) {
            fetchClasses();
        }
    }, [user, fetchClasses]);
    
    // Refetch on real-time updates
    useRefetchOnUpdate(fetchClasses, enrollmentUpdate, 1000);
    useRefetchOnUpdate(fetchClasses, classUpdate, 1000);

    return (
        <div className="space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 dark:bg-blue-500/5 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest">
                            <Binary size={12} />
                            <span>My Lectures</span>
                        </div>
                        <div className={`inline-flex items-center space-x-1.5 px-2 py-1 rounded-full text-[9px] font-bold ${
                            isConnected 
                                ? 'bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400' 
                                : 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
                        }`}>
                            {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                            <span>{isConnected ? 'Live' : 'Offline'}</span>
                        </div>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Assigned<br /><span className="premium-gradient-text">Lectures</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Manage your lectures, view enrolled students, and record attendance.
                    </p>
                </div>

                {/* Faculty Info Card */}
                <div className="glass-card p-4 sm:p-6 min-w-[250px]">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-xl">
                            {user?.name?.charAt(0) || 'F'}
                        </div>
                        <div>
                            <p className="font-black text-slate-900 dark:text-white text-lg">{user?.name || 'Faculty'}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{user?.department || 'Department'}</p>
                            <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">{user?.position || 'Faculty'}</p>
                        </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-200 dark:border-white/10 flex justify-between">
                        <div className="text-center">
                            <p className="text-2xl font-black text-slate-900 dark:text-white">{classesData.length}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Classes</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-black text-slate-900 dark:text-white">
                                {classesData.reduce((sum, cls) => sum + (cls.students?.length || 0), 0)}
                            </p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Students</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-10 mt-10">
                {loading ? (
                    [1, 2].map(i => (
                        <div key={i} className="h-80 rounded-[2.5rem] sm:rounded-[3.5rem] bg-slate-100 dark:bg-white/5 animate-pulse" />
                    ))
                ) : classesData.length === 0 ? (
                    <div className="col-span-full py-20 text-center">
                        <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
                            <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No lectures assigned</p>
                        <p className="text-sm text-slate-400 mt-2">Contact admin to get classes assigned</p>
                    </div>
                ) : classesData.map((cls, index) => (
                    <motion.div 
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        key={cls._id}
                        className="group"
                    >
                        <div className="glass-panel p-6 sm:p-8 lg:p-10 rounded-[2rem] sm:rounded-[2.5rem] md:rounded-[3rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden flex flex-col group-hover:bg-white dark:group-hover:bg-white/10 transition-all duration-700">
                            <div className="absolute top-0 right-0 w-48 sm:w-64 h-48 sm:h-64 bg-blue-500/5 blur-[80px] sm:blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-500/10 transition-colors" />
                            
                            <div className="flex justify-between items-start mb-6 sm:mb-8 lg:mb-10 relative z-10">
                                <span className="px-4 sm:px-5 py-1.5 sm:py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] rounded-xl sm:rounded-2xl shadow-xl">
                                    {cls.department || 'CORE'}
                                </span>
                                <div className="p-3 sm:p-4 bg-blue-500/10 rounded-xl sm:rounded-2xl text-blue-600 border border-blue-500/20 group-hover:scale-110 transition-transform">
                                    <BookOpen size={20} className="sm:w-6 sm:h-6" strokeWidth={2.5} />
                                </div>
                            </div>
                            
                            <h3 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white leading-tight mb-2 group-hover:text-blue-600 transition-colors relative z-10 tracking-tight uppercase">
                                {cls.name || cls.className}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 sm:mb-8">{cls.subject}</p>
                            
                            <div className="space-y-3 sm:space-y-4 lg:space-y-5 flex-1 relative z-10">
                                {/* Faculty Name */}
                                <div className="flex items-center gap-4 sm:gap-5 p-4 sm:p-5 lg:p-6 rounded-xl sm:rounded-2xl lg:rounded-[1.5rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/5 group/item transition-all">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center text-slate-400 group-hover/item:text-blue-500 transition-all shadow-sm">
                                        <User size={18} className="sm:w-5 sm:h-5" strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 mb-0.5 sm:mb-1">Faculty</p>
                                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-wide">{user?.name || 'Faculty Name'}</p>
                                    </div>
                                </div>

                                {/* Students Enrolled */}
                                <div className="flex items-center gap-4 sm:gap-5 p-4 sm:p-5 lg:p-6 rounded-xl sm:rounded-2xl lg:rounded-[1.5rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/5 group/item transition-all">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center text-slate-400 group-hover/item:text-blue-500 transition-all shadow-sm">
                                        <Users size={18} className="sm:w-5 sm:h-5" strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 mb-0.5 sm:mb-1">Students Enrolled</p>
                                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-wide">{cls.students?.length || 0} Students</p>
                                    </div>
                                </div>

                                {/* Semester */}
                                <div className="flex items-center gap-4 sm:gap-5 p-4 sm:p-5 lg:p-6 rounded-xl sm:rounded-2xl lg:rounded-[1.5rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/5 group/item transition-all">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center text-slate-400 group-hover/item:text-blue-500 transition-all shadow-sm">
                                        <Calendar size={18} className="sm:w-5 sm:h-5" strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 mb-0.5 sm:mb-1">Semester</p>
                                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-wide uppercase">{cls.semester || 'Current'} Semester</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 sm:mt-8 lg:mt-10 pt-6 sm:pt-8 border-t border-white/40 dark:border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group/btn relative z-10">
                                <div>
                                    <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 mb-1">Status</p>
                                    <div className="flex items-center gap-2 sm:gap-3">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]" />
                                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-wider sm:tracking-widest">ACTIVE</span>
                                    </div>
                                </div>
                                <Link to="/faculty/attendance" className="w-full sm:w-auto flex items-center justify-center gap-3 sm:gap-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-5 sm:px-6 md:px-8 py-3 sm:py-4 md:py-5 rounded-xl sm:rounded-2xl md:rounded-[2rem] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] md:tracking-[0.3em] text-[9px] sm:text-[10px] shadow-2xl hover:scale-105 active:scale-95 transition-all group/link">
                                    <span>Mark Attendance</span>
                                    <ChevronRight size={14} className="sm:w-4 sm:h-4 group-hover/link:translate-x-2 transition-transform duration-500" strokeWidth={3} />
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default FacultyClasses;
