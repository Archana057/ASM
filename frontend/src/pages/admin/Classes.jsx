import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users as UsersIcon, Plus, Calendar, ChevronRight, MoreHorizontal, GraduationCap, Clock, Sparkles, Binary, Zap, X, Check, Edit2, Trash2 } from 'lucide-react';
import api, { classAPI, userAPI, settingsAPI } from '../../services/api';
import GlassCard from '../../components/GlassCard';
import { isSameDepartment, sanitizeDepartmentList, toCanonicalDepartment } from '../../utils/departments';

const AdminClasses = () => {
    const navigate = useNavigate();
    const [classesData, setClassesData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [facultyList, setFacultyList] = useState([]);
    const [settings, setSettings] = useState({ departments: [], sections: [] });
    const [newClass, setNewClass] = useState({ className: '', subject: '', department: '', semester: '', section: '', facultyId: '' });
    const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState('all');

    useEffect(() => {
        fetchClasses();
        fetchFaculty();
        fetchSettings();
    }, []);

    useEffect(() => {
        if (!settings.departments?.length) return;
        setClassesData((prevClasses) =>
            prevClasses.map((cls) => ({
                ...cls,
                department: toCanonicalDepartment(cls.department, settings.departments)
            }))
        );
    }, [settings.departments]);

    const fetchSettings = async () => {
        try {
            const { data } = await settingsAPI.get();
            setSettings({
                ...data,
                departments: sanitizeDepartmentList(data?.departments),
                sections: Array.isArray(data?.sections) ? data.sections : []
            });
        } catch (error) {
            console.error('Error fetching settings:', error);
        }
    };

    const fetchFaculty = async () => {
        try {
            const { data } = await userAPI.getAll(); // Using /users which filters by role if needed or returns all
            setFacultyList(data.filter(u => u.role === 'Faculty'));
        } catch (error) {
            console.error('Error fetching faculty:', error);
        }
    };

    const fetchClasses = async () => {
        try {
            setLoading(true);
            const { data } = await classAPI.getAll();
            setClassesData(
                (data || []).map((cls) => ({
                    ...cls,
                    department: toCanonicalDepartment(cls.department, settings.departments)
                }))
            );
        } catch (error) {
            console.error('Error fetching classes:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateClass = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...newClass,
                department: toCanonicalDepartment(newClass.department, settings.departments)
            };
            if (newClass._id) {
                await classAPI.update(newClass._id, payload);
            } else {
                await classAPI.create(payload);
            }
            
            setIsModalOpen(false);
            setNewClass({ className: '', subject: '', department: '', semester: '', section: '', facultyId: '' });
            fetchClasses();
        } catch (error) {
            console.error('Error saving class:', error);
            alert(error.response?.data?.message || 'Error saving class');
        }
    };

    const handleDeleteClass = async (id) => {
        if (!window.confirm('Are you sure you want to delete this lecture?')) return;
        try {
            await classAPI.delete(id);
            fetchClasses();
        } catch (error) {
            console.error('Error deleting lecture:', error);
            alert(error.response?.data?.message || 'Error deleting lecture');
        }
    };

    const handleEditClass = (cls) => {
        setNewClass({
            _id: cls._id,
            className: cls.className,
            subject: cls.subject,
            department: toCanonicalDepartment(cls.department, settings.departments),
            semester: cls.semester,
            section: cls.section || '',
            facultyId: cls.facultyId?._id || cls.facultyId || ''
        });
        setIsModalOpen(true);
    };

    // Filter classes by department
    const filteredClasses = selectedDepartmentFilter === 'all' 
        ? classesData 
        : classesData.filter((cls) =>
              isSameDepartment(cls.department, selectedDepartmentFilter, settings.departments)
          );

    return (
        <div className="space-y-12 pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                        <Binary size={12} />
                        <span>Lecture Management</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        Academic<br /><span className="premium-gradient-text">Lecture Management</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Create and manage academic lectures, assign subjects to teaching staff, and monitor student enrolment status.
                    </p>
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center justify-center gap-4 bg-slate-900 dark:bg-white dark:text-slate-950 text-white px-6 md:px-10 py-4 md:py-5 rounded-2xl md:rounded-[2.5rem] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] text-[10px] md:text-[11px] shadow-2xl hover:scale-105 active:scale-95 transition-all group/btn relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/0 via-emerald-600/10 to-emerald-600/0 group-hover/btn:translate-x-full transition-transform duration-1000" />
                    <Plus size={18} md:size={20} className="relative z-10" />
                    <span className="relative z-10">Create Class</span>
                </button>
            </div>

            {/* Department Filter */}
            <GlassCard className="p-6">
                <div className="flex items-center gap-4">
                    <span className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">Filter by Department:</span>
                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={() => setSelectedDepartmentFilter('all')}
                            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                                selectedDepartmentFilter === 'all'
                                    ? 'bg-emerald-600 text-white shadow-lg'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            All Departments
                        </button>
                        {settings.departments.map(dept => (
                            <button
                                key={dept}
                                onClick={() => setSelectedDepartmentFilter(dept)}
                                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                                    selectedDepartmentFilter === dept
                                        ? 'bg-emerald-600 text-white shadow-lg'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                            >
                                {dept}
                            </button>
                        ))}
                    </div>
                </div>
            </GlassCard>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-10">
                {loading ? (
                    [1, 2, 3, 4].map(i => (
                        <div key={i} className="h-96 rounded-[3.5rem] bg-slate-100 dark:bg-white/5 animate-pulse" />
                    ))
                ) : (filteredClasses.length === 0 ? (
                    <div className="col-span-full py-20 text-center">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            {classesData.length === 0 ? 'No classes found.' : 'No classes found for this department.'}
                        </p>
                    </div>
                ) : filteredClasses.map((cls, index) => (
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        key={cls._id}
                        className="group"
                    >
                        <div className="glass-panel p-6 sm:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden h-full flex flex-col group-hover:bg-white dark:group-hover:bg-white/10 transition-all duration-700">
                            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 blur-[80px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-emerald-500/10 transition-colors" />

                            <div className="flex justify-between items-start mb-10 relative z-10">
                                <div className="flex items-center gap-3">
                                    <span className="px-5 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl">
                                        {cls.department || 'CORE'}
                                    </span>
                                    <span className="px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                        Semester {cls.semester || '0'}
                                    </span>
                                </div>
                                <button className="w-12 h-12 flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/10 rounded-2xl transition-all shadow-sm">
                                    <MoreHorizontal size={24} />
                                </button>
                            </div>

                            <h3 className="text-3xl font-black text-slate-900 dark:text-white leading-tight mb-10 group-hover:text-emerald-600 transition-colors relative z-10 tracking-tight">{cls.className}</h3>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 flex-1 relative z-10">
                                <div className="p-6 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/5 group/stat hover:bg-white dark:hover:bg-white/10 transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center text-slate-400 group-hover/stat:text-emerald-500 group-hover/stat:scale-110 transition-all shadow-sm">
                                            <GraduationCap size={22} strokeWidth={2.5} />
                                        </div>
                                        <div>
                                            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 mb-1">Assigned Faculty</p>
                                            <p className="text-sm font-black text-slate-900 dark:text-white tracking-tight">{cls.facultyId?.name || 'Unassigned'}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/5 group/stat hover:bg-white dark:hover:bg-white/10 transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center text-slate-400 group-hover/stat:text-blue-500 group-hover/stat:scale-110 transition-all shadow-sm">
                                            <Clock size={22} strokeWidth={2.5} />
                                        </div>
                                        <div>
                                            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 mb-1">Subject</p>
                                            <p className="text-sm font-black text-slate-900 dark:text-white tracking-tight">{cls.subject || 'General'}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/5 group/stat hover:bg-white dark:hover:bg-white/10 transition-all sm:col-span-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center text-slate-400 group-hover/stat:text-purple-500 group-hover/stat:scale-110 transition-all shadow-sm">
                                                <UsersIcon size={22} strokeWidth={2.5} />
                                            </div>
                                            <div>
                                                <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 mb-1">Current Enrollment</p>
                                                <p className="text-sm font-black text-slate-900 dark:text-white tracking-tight tabular-nums">{cls.students?.length || 0} Students Enrolled</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-10 pt-8 border-t border-white/40 dark:border-white/5 flex justify-between items-center group/btn relative z-10">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping opacity-75" />
                                        <div className="absolute inset-0 w-3 h-3 rounded-full bg-emerald-500" />
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">Class Active</span>
                                </div>
                                <button 
                                    onClick={() => navigate('/admin/reports')}
                                    className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.4em] text-emerald-600 dark:text-emerald-400 hover:text-slate-900 dark:hover:text-white transition-all"
                                >
                                    <span className="relative pb-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[2px] after:bg-emerald-500 after:transition-all group-hover/btn:after:w-full">
                                        VIEW REPORTS
                                    </span>
                                    <ChevronRight size={16} strokeWidth={3} className="group-hover/btn:translate-x-2 transition-transform duration-500" />
                                </button>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => handleEditClass(cls)}
                                        className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-xl transition-all"
                                        title="Edit Class"
                                    >
                                        <Edit2 size={18} />
                                    </button>
                                    <button 
                                        onClick={() => handleDeleteClass(cls._id)}
                                        className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"
                                        title="Delete Class"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )))}
            </div>

            {/* Establishment Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-10">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
                            onClick={() => setIsModalOpen(false)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 30 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 30 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[2.5rem] md:rounded-[4rem] p-6 sm:p-12 relative z-10 shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-white/20 dark:border-white/5 overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-600/5 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />

                            <button onClick={() => setIsModalOpen(false)} className="absolute top-8 right-8 p-3 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-2xl transition-all">
                                <X size={28} />
                            </button>

                            <div className="mb-10">
                                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[10px] font-black uppercase tracking-widest mb-4">
                                    <Sparkles size={12} />
                                    <span>Create Class</span>
                                </div>
                                <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-widest flex items-center gap-4">
                                    CREATE<br /><span className="text-emerald-600 italic">NEW CLASS</span>
                                </h2>
                            </div>

                            <form onSubmit={handleCreateClass} className="space-y-4 relative z-10">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Class Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g., CS-Section-A"
                                        value={newClass.className}
                                        onChange={(e) => setNewClass({...newClass, className: e.target.value})}
                                        required
                                        className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-xs shadow-inner transition-all"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Department</label>
                                        <select
                                            value={newClass.department}
                                            onChange={(e) => setNewClass({...newClass, department: e.target.value})}
                                            required
                                            className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-xs shadow-inner transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Select</option>
                                            {settings.departments.map(d => (
                                                <option key={d} value={d}>{d}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Semester</label>
                                        <input
                                            type="number"
                                            placeholder="1"
                                            value={newClass.semester}
                                            onChange={(e) => setNewClass({...newClass, semester: e.target.value})}
                                            required
                                            className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-xs shadow-inner transition-all"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Section</label>
                                        <select
                                            value={newClass.section}
                                            onChange={(e) => setNewClass({...newClass, section: e.target.value})}
                                            required
                                            className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-xs shadow-inner transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Select</option>
                                            {settings.sections.map(s => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Faculty</label>
                                        <select
                                            value={newClass.facultyId}
                                            onChange={(e) => setNewClass({...newClass, facultyId: e.target.value})}
                                            className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-xs shadow-inner transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="">Select</option>
                                            {facultyList.map(f => (
                                                <option key={f._id} value={f._id}>{f.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400 ml-4">Subject</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Artificial Intelligence"
                                        value={newClass.subject}
                                        onChange={(e) => setNewClass({...newClass, subject: e.target.value})}
                                        required
                                        className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white font-semibold text-xs shadow-inner transition-all"
                                    />
                                </div>
                                <div className="pt-2 flex gap-3">
                                    <button
                                        type="submit"
                                        className="flex-1 bg-slate-900 dark:bg-white dark:text-slate-950 text-white font-black py-3 rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 uppercase tracking-[0.25em] text-[9px] border border-white/10"
                                    >
                                        <Check size={18} strokeWidth={3} /> Create
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="flex-1 bg-slate-200 dark:bg-white/10 dark:text-white text-slate-900 font-black py-3 rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all uppercase tracking-[0.25em] text-[9px]"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminClasses;
