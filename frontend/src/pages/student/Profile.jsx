import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Hash, Book, Calendar, Users, Save, Camera, ShieldCheck, Activity, Phone, Lock, Upload } from 'lucide-react';
import { userAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const StudentProfile = () => {
    const { user, updateProfile } = useAuth();
    const [loading, setLoading] = useState(false);
    const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || null);
    const fileInputRef = useRef(null);
    
    const [formData, setFormData] = useState({
        mobileNumber: user?.mobileNumber || '',
    });

    // Read-only fields from user data
    const readOnlyData = {
        name: user?.name || '',
        email: user?.email || '',
        collegeId: user?.collegeId || '',
        department: user?.department || '',
        year: user?.year || '',
        section: user?.section || '',
    };

    useEffect(() => {
        if (user) {
            setFormData({
                mobileNumber: user.mobileNumber || '',
            });
            setProfilePhoto(user.profilePhoto || null);
        }
    }, [user]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handlePhotoClick = () => {
        fileInputRef.current?.click();
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error('Photo size should be less than 5MB');
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfilePhoto(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const userId = user?._id || user?.id;
        if (!userId) {
            toast.error('User ID not found. Please login again.');
            return;
        }
        setLoading(true);
        const toastId = toast.loading('Updating your profile...');
        try {
            const updateData = {
                mobileNumber: formData.mobileNumber,
                profilePhoto: profilePhoto
            };
            const { data } = await userAPI.updateProfile(userId, updateData);
            const updatedUser = { ...user, ...updateData };
            updatedUser.id = updatedUser._id || updatedUser.id;
            updatedUser._id = updatedUser.id;
            localStorage.setItem('user', JSON.stringify(updatedUser));
            await updateProfile(updateData);
            toast.success('Profile updated successfully!', { id: toastId });
        } catch (error) {
            console.error('Update error:', error);
            toast.error(error.response?.data?.message || 'Failed to update profile', { id: toastId });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 sm:space-y-12 pb-20 px-4 sm:px-0">
            {/* Modern Profile Card Header */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600/10 via-indigo-500/5 to-purple-600/10 dark:from-blue-600/5 dark:via-indigo-500/5 dark:to-purple-600/10 p-8 sm:p-12 border border-blue-500/20 dark:border-blue-500/10"
            >
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-20 bg-blue-500 -mr-48 -mt-48" />
                <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full blur-3xl opacity-15 bg-purple-500 -ml-36 -mb-36" />
                
                <div className="relative z-10 flex flex-col md:flex-row gap-8 md:items-start md:justify-between">
                    {/* Left Side - Profile Info */}
                    <div className="flex-1 space-y-6">
                        <div>
                            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-blue-500/20 dark:bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-widest mb-4">
                                <Activity size={14} />
                                <span>Student Profile</span>
                            </div>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight mb-2">
                                {user?.name || 'Student'}
                            </h1>
                            <p className="text-lg text-slate-600 dark:text-slate-300 font-medium">
                                {readOnlyData.department} • Year {readOnlyData.year || 'N/A'}
                            </p>
                        </div>

                        {/* Quick Stats */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="bg-white/40 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-white/60 dark:border-white/10 text-center">
                                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Roll Number</p>
                                <p className="text-lg font-black text-slate-900 dark:text-white">{readOnlyData.collegeId}</p>
                            </div>
                            <div className="bg-white/40 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-white/60 dark:border-white/10 text-center">
                                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Section</p>
                                <p className="text-lg font-black text-slate-900 dark:text-white">{readOnlyData.section || 'N/A'}</p>
                            </div>
                            <div className="bg-white/40 dark:bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-white/60 dark:border-white/10 text-center">
                                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Status</p>
                                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">Active</p>
                            </div>
                        </div>
                    </div>

                    {/* Right Side - Avatar Circle */}
                    <div className="relative md:w-40 md:h-40 w-32 h-32 flex-shrink-0 mx-auto md:mx-0 group">
                        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-slate-900 to-slate-700 p-1 shadow-2xl">
                            <div
                                onClick={handlePhotoClick}
                                className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 rounded-full flex items-center justify-center text-white text-5xl md:text-6xl font-black overflow-hidden relative cursor-pointer transition-transform group-hover:scale-105"
                            >
                                {profilePhoto ? (
                                    <>
                                        <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-slate-900/20 to-transparent" />
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-500 to-purple-600">
                                        <span className="text-5xl md:text-6xl font-black drop-shadow-lg">{user?.name?.charAt(0) || 'S'}</span>
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-black/30 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                                    <Camera size={24} />
                                    <span className="text-xs mt-2 font-bold">Update</span>
                                </div>
                            </div>
                        </div>
                        <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-3 rounded-full shadow-xl ring-4 ring-white dark:ring-slate-900 group-hover:scale-110 transition-transform">
                            <ShieldCheck size={20} />
                        </div>
                    </div>
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                />
            </motion.div>

            <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
                {/* Read-Only Fields Section */}
                <div className="glass-panel p-4 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-slate-200 dark:border-white/10">
                    <div className="flex items-center gap-2 mb-4 sm:mb-6">
                        <Lock size={16} className="text-slate-400" />
                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-slate-400">College Records (Cannot be changed)</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        {/* Full Name - Read Only */}
                        <div className="space-y-2 col-span-full">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Full Name</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.name}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <User className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>

                        {/* Email - Read Only */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Email Address</label>
                            <div className="relative">
                                <input
                                    type="email"
                                    value={readOnlyData.email}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <Mail className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>

                        {/* Roll Number - Read Only */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Roll Number</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.collegeId}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <Hash className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>

                        {/* Branch/Department - Read Only */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Branch / Department</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.department}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <Book className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>

                        {/* Year - Read Only */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Year</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.year}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <Calendar className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>

                        {/* Section - Read Only */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Section</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.section}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <Users className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Editable Fields Section */}
                <div className="glass-panel p-4 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-500/5">
                    <div className="flex items-center gap-2 mb-4 sm:mb-6">
                        <Activity size={16} className="text-emerald-500" />
                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Editable Information</h3>
                    </div>
                    
                    <div className="space-y-4 sm:space-y-6">
                        {/* Mobile Number - Editable */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-4 sm:ml-6">Mobile Number</label>
                            <div className="relative group">
                                <input
                                    type="tel"
                                    name="mobileNumber"
                                    value={formData.mobileNumber}
                                    onChange={handleChange}
                                    placeholder="Enter your 10-digit mobile number"
                                    pattern="[0-9]{10}"
                                    maxLength={10}
                                    className="w-full px-12 sm:px-16 py-4 sm:py-6 rounded-xl sm:rounded-2xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 dark:text-white font-bold text-sm transition-all"
                                />
                                <Phone className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={20} />
                            </div>
                            <p className="text-[10px] text-slate-400 ml-4 sm:ml-6">This number will be used for important notifications</p>
                        </div>

                        {/* Photo Upload Info */}
                        <div className="flex items-center gap-3 p-3 sm:p-4 bg-blue-50 dark:bg-blue-500/10 rounded-xl border border-blue-200 dark:border-blue-500/20">
                            <Upload size={18} className="text-blue-500 flex-shrink-0" />
                            <p className="text-xs text-blue-600 dark:text-blue-400">
                                Click on your profile photo above to upload a new picture (Max 5MB)
                            </p>
                        </div>
                    </div>
                </div>

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-slate-900 dark:bg-white dark:text-slate-950 text-white font-black py-5 sm:py-6 rounded-2xl sm:rounded-[2rem] shadow-[0_20px_40px_rgba(0,0,0,0.2)] hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 sm:gap-4 uppercase tracking-[0.3em] text-[10px] sm:text-xs border border-white/10 group/btn"
                >
                    {loading ? (
                        <div className="w-5 h-5 sm:w-6 sm:h-6 border-4 border-slate-400 border-t-white dark:border-t-slate-900 rounded-full animate-spin" />
                    ) : (
                        <>
                            <Save size={20} strokeWidth={3} className="group-hover/btn:rotate-12 transition-transform" /> 
                            Save Changes
                        </>
                    )}
                </button>
            </form>
        </div>
    );
};

export default StudentProfile;
