import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings as SettingsIcon, Bell, Lock, Globe, User, Shield, Zap, ChevronRight, Binary, Save, GraduationCap, Plus, X } from 'lucide-react';
import { useAuth } from "../../context/AuthContext";
import { settingsAPI, userAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { isSameDepartment, toCanonicalDepartment } from '../../utils/departments';

const Settings = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('General');
    const [isSyncing, setIsSyncing] = useState(false);
    const [loading, setLoading] = useState(true);
    
    const [systemSettings, setSystemSettings] = useState({
        collegeName: '',
        attendanceThreshold: 75,
        academicYear: '2023-24',
        semester: 1,
        autoArchiving: false,
        departments: [],
        sections: []
    });

    const [profileData, setProfileData] = useState({
        name: user?.name || '',
        email: user?.email || ''
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const { data } = await settingsAPI.get();
                setSystemSettings({
                    ...data,
                    departments: (data?.departments || []).reduce((acc, department) => {
                        const canonicalDepartment = toCanonicalDepartment(department, acc);
                        if (!canonicalDepartment) return acc;
                        if (acc.some((existingDepartment) => isSameDepartment(existingDepartment, canonicalDepartment, acc))) {
                            return acc;
                        }
                        return [...acc, canonicalDepartment];
                    }, [])
                });
            } catch (error) {
                console.error('Error fetching settings:', error);
                toast.error('Failed to load system settings');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleSystemChange = (e) => {
        const { name, value, type, checked } = e.target;
        setSystemSettings(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleProfileChange = (e) => {
        const { name, value } = e.target;
        setProfileData(prev => ({ ...prev, [name]: value }));
    };

    const handleSaveSettings = async () => {
        setIsSyncing(true);
        const toastId = toast.loading('Saving settings...');
        try {
            await settingsAPI.update(systemSettings);
            toast.success('System settings updated successfully', { id: toastId });
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update settings', { id: toastId });
        } finally {
            setIsSyncing(false);
        }
    };

    const handleSaveProfile = async () => {
        const toastId = toast.loading('Updating profile...');
        try {
            await userAPI.updateProfile(user.id || user._id, profileData);
            toast.success('Profile updated successfully', { id: toastId });
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update profile', { id: toastId });
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-12 pb-20 max-w-5xl mx-auto">
             <div className="flex flex-col md:flex-row justify-between md:items-end gap-8 pb-4">
                <div className="space-y-2">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-500/10 dark:bg-slate-500/5 border border-slate-500/20 text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest">
                        <Zap size={12} />
                        <span>System Configuration</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none md:leading-tight">
                        System<br /><span className="premium-gradient-text">Settings</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm md:text-lg font-medium max-w-xl leading-relaxed">
                        Configure institutional parameters, management structures, and system security protocols.
                    </p>
                </div>
            </div>

            <div className="glass-panel rounded-[2rem] md:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 overflow-hidden">
                <div className="flex flex-wrap border-b border-white/40 dark:border-white/5 bg-slate-900 dark:bg-white/5 p-2 gap-2">
                    {['General', 'Academic', 'Security', 'Data'].map((tab) => (
                        <button 
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex-1 min-w-[100px] py-4 md:py-5 text-center font-black text-[9px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] rounded-xl md:rounded-[2rem] transition-all duration-300 ${activeTab === tab ? 'text-white dark:text-white bg-blue-600/20 shadow-xl border border-blue-500/30' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                <div className="p-6 md:p-12 space-y-12 relative overflow-hidden min-h-[500px]">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/5 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />

                    <AnimatePresence mode="wait">
                        {activeTab === 'General' && (
                            <motion.div
                                key="general"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-12"
                            >
                                {/* Institutional Settings */}
                                <div className="flex flex-col lg:flex-row items-start gap-8 pb-12 border-b border-white/40 dark:border-white/5 relative z-10">
                                    <div className="w-16 h-16 bg-white dark:bg-white/10 rounded-3xl flex items-center justify-center text-blue-500 border border-white dark:border-white/10 shadow-xl">
                                        <GraduationCap size={28} strokeWidth={2.5} />
                                    </div>
                                    <div className="flex-1 space-y-8 w-full">
                                        <div>
                                            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">Institutional Details</h3>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Configure global identity for the attendance portal.</p>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">College Name</label>
                                                <input 
                                                    type="text" 
                                                    name="collegeName"
                                                    value={systemSettings.collegeName} 
                                                    onChange={handleSystemChange}
                                                    className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest transition-all" 
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">Attendance Threshold (%)</label>
                                                <input 
                                                    type="number" 
                                                    name="attendanceThreshold"
                                                    value={systemSettings.attendanceThreshold} 
                                                    onChange={handleSystemChange}
                                                    className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest transition-all" 
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">Academic Year</label>
                                                <input 
                                                    type="text" 
                                                    name="academicYear"
                                                    value={systemSettings.academicYear} 
                                                    onChange={handleSystemChange}
                                                    className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest transition-all" 
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">Current Semester</label>
                                                <input 
                                                    type="number" 
                                                    name="semester"
                                                    value={systemSettings.semester} 
                                                    onChange={handleSystemChange}
                                                    className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest transition-all" 
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Profile Settings */}
                                <div className="flex flex-col lg:flex-row items-start gap-8 relative z-10">
                                    <div className="w-16 h-16 bg-white dark:bg-white/10 rounded-3xl flex items-center justify-center text-slate-400 border border-white dark:border-white/10 shadow-xl">
                                        <User size={28} strokeWidth={2.5} />
                                    </div>
                                    <div className="flex-1 space-y-8 w-full">
                                        <div className="flex justify-between items-end">
                                            <div>
                                                <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">My Profile</h3>
                                                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Update your administrative account details.</p>
                                            </div>
                                            <button onClick={handleSaveProfile} className="px-6 py-3 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all">Update Profile</button>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">Full Name</label>
                                                <input type="text" name="name" value={profileData.name} onChange={handleProfileChange} className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest transition-all" />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">Email Address</label>
                                                <input type="email" name="email" value={profileData.email} onChange={handleProfileChange} className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest transition-all" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                        {activeTab === 'Academic' && (
                            <motion.div
                                key="academic"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-12"
                            >
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                    {/* Departments Management */}
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Departments</h3>
                                            <button 
                                                onClick={() => {
                                                    const dept = prompt('Enter new department name:');
                                                    if (dept) {
                                                        setSystemSettings((prev) => {
                                                            const canonicalDept = toCanonicalDepartment(dept, prev.departments);
                                                            if (!canonicalDept) return prev;
                                                            const alreadyExists = prev.departments.some((existingDept) =>
                                                                isSameDepartment(existingDept, canonicalDept, prev.departments)
                                                            );
                                                            if (alreadyExists) return prev;
                                                            return {
                                                                ...prev,
                                                                departments: [...prev.departments, canonicalDept]
                                                            };
                                                        });
                                                    }
                                                }}
                                                className="p-2 bg-blue-600/10 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                            >
                                                <Plus size={18} />
                                            </button>
                                        </div>
                                        <div className="flex flex-wrap gap-3">
                                            {systemSettings.departments.map((dept, i) => (
                                                <div key={i} className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-2xl group shadow-sm">
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">{dept}</span>
                                                    <button 
                                                        onClick={() => setSystemSettings(prev => ({ ...prev, departments: prev.departments.filter((_, idx) => idx !== i) }))}
                                                        className="text-rose-500 opacity-0 group-hover:opacity-100 transition-all"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Sections Management */}
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Sections</h3>
                                            <button 
                                                onClick={() => {
                                                    const sec = prompt('Enter new section name:');
                                                    if (sec) setSystemSettings(prev => ({ ...prev, sections: [...prev.sections, sec] }));
                                                }}
                                                className="p-2 bg-blue-600/10 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                            >
                                                <Plus size={18} />
                                            </button>
                                        </div>
                                        <div className="flex flex-wrap gap-3">
                                            {systemSettings.sections.map((sec, i) => (
                                                <div key={i} className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-2xl group shadow-sm">
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">{sec}</span>
                                                    <button 
                                                        onClick={() => setSystemSettings(prev => ({ ...prev, sections: prev.sections.filter((_, idx) => idx !== i) }))}
                                                        className="text-rose-500 opacity-0 group-hover:opacity-100 transition-all"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === 'Security' && (
                            <motion.div
                                key="security"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-12"
                            >
                                <div className="flex flex-col lg:flex-row items-start gap-8">
                                    <div className="w-16 h-16 bg-white dark:bg-white/10 rounded-3xl flex items-center justify-center text-rose-500 border border-white dark:border-white/10 shadow-xl">
                                        <Lock size={28} strokeWidth={2.5} />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">Access Security</h3>
                                        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed max-w-2xl">
                                            Update your password regularly to maintain institutional integrity. 
                                            Passwords should be at least 8 characters long and include special symbols.
                                        </p>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-10">
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">New Password</label>
                                                <input type="password" placeholder="••••••••" className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-rose-500/10 dark:text-white font-black text-sm tracking-widest transition-all" />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 ml-4">Confirm New Password</label>
                                                <input type="password" placeholder="••••••••" className="w-full px-8 py-5 rounded-[2rem] bg-slate-50/50 dark:bg-white/5 border border-white dark:border-white/10 outline-none focus:ring-4 focus:ring-rose-500/10 dark:text-white font-black text-sm tracking-widest transition-all" />
                                            </div>
                                        </div>
                                        <button className="mt-10 px-10 py-5 bg-rose-600 text-white rounded-[2rem] font-black text-[11px] uppercase tracking-[0.3em] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-rose-600/20">Update Security Password</button>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === 'Data' && (
                            <motion.div
                                key="data"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-12"
                            >
                                <div className="flex flex-col lg:flex-row items-start gap-8">
                                    <div className="w-16 h-16 bg-white dark:bg-white/10 rounded-3xl flex items-center justify-center text-blue-500 border border-white dark:border-white/10 shadow-xl">
                                        <Binary size={28} strokeWidth={2.5} />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">Automated Data Handling</h3>
                                        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed max-w-2xl">
                                            Enable automated archiving to move old attendance records to long-term storage, keeping the live system performant.
                                        </p>
                                        <div className="mt-8 flex items-center justify-between p-8 bg-slate-100/50 dark:bg-white/5 rounded-[2.5rem] border border-white/50 dark:border-white/10">
                                            <div>
                                                <p className="font-bold text-slate-900 dark:text-white tracking-tight">Auto-Archiving Protocol</p>
                                                <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest mt-1">Move records older than 180 days</p>
                                            </div>
                                            <button 
                                                onClick={() => setSystemSettings(prev => ({ ...prev, autoArchiving: !prev.autoArchiving }))}
                                                className={`w-16 h-8 rounded-full transition-all flex items-center p-1 ${systemSettings.autoArchiving ? 'bg-blue-600' : 'bg-slate-300 dark:bg-white/10'}`}
                                            >
                                                <motion.div 
                                                    animate={{ x: systemSettings.autoArchiving ? 32 : 0 }}
                                                    className="w-6 h-6 bg-white rounded-full shadow-lg" 
                                                />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="bg-slate-900 dark:bg-white/5 p-6 md:p-8 px-6 md:px-12 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-blue-400">
                             <Shield size={20} />
                        </div>
                        <p className="text-[9px] md:text-[10px] font-black tracking-[0.1em] md:tracking-[0.2em] text-white/40 dark:text-slate-500 uppercase">Administrator Authorization Required</p>
                    </div>
                    <button 
                        onClick={handleSaveSettings}
                        disabled={isSyncing}
                        className="w-full md:w-auto flex items-center justify-center gap-4 bg-blue-600 text-white px-8 md:px-14 py-4 md:py-6 rounded-2xl md:rounded-[2.5rem] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] text-[10px] md:text-[11px] shadow-2xl hover:scale-105 active:scale-95 transition-all group/btn relative overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 group-hover/btn:translate-x-full transition-transform duration-1000" />
                        {isSyncing ? <Zap size={18} className="animate-spin" /> : <Save size={18} strokeWidth={3} className="relative z-10" />}
                        <span className="relative z-10">{isSyncing ? 'Synchronizing...' : 'Save Settings'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Settings;
