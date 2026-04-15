import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users, Plus, Check, Search, GraduationCap, Clock, Sparkles, Binary, ChevronRight, LayoutGrid, Wifi, WifiOff } from 'lucide-react';
import { classAPI, enrollAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useRealtimeClasses, useRealtimeEnrollment, useRefetchOnUpdate } from '../../utils/socketHooks';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const StudentEnrollment = () => {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [enrolledIds, setEnrolledIds] = useState([]);
    const [enrollingId, setEnrollingId] = useState(null);
    const { isConnected } = useSocket();
    const { classUpdate } = useRealtimeClasses();
    const { enrollmentUpdate } = useRealtimeEnrollment();

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [classesRes, enrollmentsRes] = await Promise.all([
                classAPI.getByDepartment(user.department),
                enrollAPI.getStudentEnrollments(user._id || user.id)
            ]);
            
            setClasses(classesRes.data);
            setEnrolledIds(enrollmentsRes.data.map(e => e.classId._id || e.classId));
        } catch (error) {
            console.error('Error fetching enrollment data:', error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Refetch on real-time updates (new classes, enrollment changes)
    useRefetchOnUpdate(fetchData, classUpdate, 500);
    useRefetchOnUpdate(fetchData, enrollmentUpdate, 500);

    const handleEnroll = async (classId) => {
        setEnrollingId(classId);
        const toastId = toast.loading('Enrolling...');
        try {
            await enrollAPI.enroll({ 
                studentId: user._id || user.id, 
                classId 
            });
            setEnrolledIds([...enrolledIds, classId]);
            toast.success('Enrolled successfully!', { id: toastId });
        } catch (error) {
            console.error('Enrollment error:', error);
            toast.error(error.response?.data?.message || 'Enrollment failed', { id: toastId });
        } finally {
            setEnrollingId(null);
        }
    };

    const filteredClasses = classes.filter(cls => 
        (cls.className?.toLowerCase().includes(searchTerm.toLowerCase()) ||
         cls.subject?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                        <LayoutGrid size={12} />
                        <span>Course Registration</span>
                    </div>
                    <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        Course<br /><span className="premium-gradient-text">Registration</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-lg font-medium max-w-xl leading-relaxed">
                        Register for courses in your current academic semester.
                    </p>
                </div>

                <div className="relative w-full md:w-96 group">
                    <input 
                        type="text" 
                        placeholder="Search courses..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-16 pr-8 py-5 rounded-[2.5rem] bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-indigo-500/10 dark:text-white font-bold text-sm shadow-inner transition-all placeholder:text-slate-400"
                    />
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={24} />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {loading ? (
                    [1, 2, 3].map(i => (
                        <div key={i} className="h-80 rounded-[3rem] bg-slate-100 dark:bg-white/5 animate-pulse" />
                    ))
                ) : filteredClasses.length === 0 ? (
                    <div className="col-span-full py-20 text-center">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No subjects found matching your search.</p>
                    </div>
                ) : filteredClasses.map((cls, index) => (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05, duration: 0.5 }}
                        key={cls._id}
                        className="group relative"
                    >
                        <div className={`glass-panel p-8 rounded-[3rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden h-full flex flex-col hover:bg-white dark:hover:bg-white/10 transition-all duration-500 ${enrolledIds.includes(cls._id) ? 'ring-2 ring-emerald-500/50' : ''}`}>
                            <div className="flex justify-between items-start mb-6">
                                <span className="px-4 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[9px] font-black uppercase tracking-[0.2em] rounded-xl">
                                    {cls.department}
                                </span>
                                {enrolledIds.includes(cls._id) && (
                                    <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-full text-[9px] font-black uppercase tracking-widest">
                                        <Check size={12} strokeWidth={3} /> Enrolled
                                    </span>
                                )}
                            </div>

                            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-6 group-hover:text-indigo-600 transition-colors leading-tight">{cls.className}</h3>

                            <div className="space-y-4 mb-8 flex-1">
                                <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-100/50 dark:bg-white/5 border border-white dark:border-white/5">
                                    <GraduationCap className="text-slate-400" size={20} />
                                    <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Instructor</p>
                                        <p className="text-sm font-bold text-slate-800 dark:text-white">{cls.facultyId?.name || 'Faculty Name'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-100/50 dark:bg-white/5 border border-white dark:border-white/5">
                                    <Clock className="text-slate-400" size={20} />
                                    <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Semester</p>
                                        <p className="text-sm font-bold text-slate-800 dark:text-white">Semester {cls.semester}</p>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => !enrolledIds.includes(cls._id) && !enrollingId && handleEnroll(cls._id)}
                                disabled={enrolledIds.includes(cls._id) || enrollingId === cls._id}
                                className={`w-full py-5 rounded-[2rem] font-black uppercase tracking-[0.3em] text-[10px] transition-all shadow-xl flex items-center justify-center gap-3 ${
                                    enrolledIds.includes(cls._id) 
                                    ? 'bg-slate-100 dark:bg-white/5 text-slate-400 cursor-not-allowed' 
                                    : enrollingId === cls._id
                                    ? 'bg-indigo-400 text-white cursor-not-allowed'
                                    : 'bg-indigo-600 text-white hover:scale-105 active:scale-95 group-hover:shadow-indigo-500/20'
                                }`}
                            >
                                {enrolledIds.includes(cls._id) ? (
                                    'Enrolled'
                                ) : enrollingId === cls._id ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Enrolling...
                                    </>
                                ) : (
                                    <>Enroll <Plus size={18} strokeWidth={3} /></>
                                )}
                            </button>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default StudentEnrollment;
