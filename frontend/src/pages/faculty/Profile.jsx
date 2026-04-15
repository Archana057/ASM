import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Hash, Book, Calendar, Save, Camera, Activity, Phone, Lock, Upload, Building, Briefcase, GraduationCap } from 'lucide-react';
import { userAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const FacultyProfile = () => {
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
        collegeId: user?.collegeId || user?.facultyId || '',
        department: user?.department || '',
        position: user?.position || 'Faculty',
        qualification: user?.qualification || '',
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
            await userAPI.updateProfile(userId, updateData);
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
            {/* Profile Photo Section */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col md:flex-row items-center gap-6 sm:gap-10"
            >
                <div className="relative group">
                    <div className="w-32 h-32 sm:w-48 sm:h-48 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl transition-transform duration-700 group-hover:scale-105">
                        <div 
                            onClick={handlePhotoClick}
                            className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-400 dark:text-slate-500 text-6xl sm:text-8xl font-black overflow-hidden relative cursor-pointer border-4 border-slate-300 dark:border-slate-700"
                        >
                            {profilePhoto ? (
                                <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                user?.name?.charAt(0) || 'F'
                            )}
                            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                                <Upload size={32} className="sm:w-10 sm:h-10 text-white" />
                                <span className="text-xs sm:text-sm mt-2 font-bold text-white">Upload Photo</span>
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
                    <div className="absolute -bottom-3 -right-3 bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 p-2.5 sm:p-3 rounded-full shadow-lg ring-4 ring-slate-50 dark:ring-slate-900 cursor-pointer hover:scale-110 transition-transform" onClick={handlePhotoClick}>
                        <Camera size={18} className="sm:w-5 sm:h-5" />
                    </div>
                </div>

                <div className="space-y-3 sm:space-y-4 text-center md:text-left">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                        <Activity size={12} />
                        <span>Verified Faculty</span>
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        Faculty<br /><span className="premium-gradient-text">Profile</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-lg font-medium max-w-md leading-relaxed">
                        View your details and manage your profile settings.
                    </p>
                </div>
            </motion.div>

            <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
                {/* Read-Only Fields Section */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="glass-panel p-4 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-slate-200 dark:border-white/10"
                >
                    <div className="flex items-center gap-2 mb-4 sm:mb-6">
                        <Lock size={16} className="text-slate-400" />
                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-slate-400">Official Records (Cannot be changed)</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        {/* Full Name */}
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

                        {/* Email */}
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

                        {/* Faculty ID */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Faculty ID</label>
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

                        {/* Department */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Department</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.department}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <Building className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>

                        {/* Position */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Position</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.position}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <Briefcase className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>

                        {/* Qualification */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-4 sm:ml-6">Qualification</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={readOnlyData.qualification || 'Not specified'}
                                    readOnly
                                    className="w-full px-12 sm:px-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold text-sm cursor-not-allowed"
                                />
                                <GraduationCap className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <Lock className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Editable Fields Section */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="glass-panel p-4 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-indigo-200 dark:border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-500/5"
                >
                    <div className="flex items-center gap-2 mb-4 sm:mb-6">
                        <Activity size={16} className="text-indigo-500" />
                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Editable Information</h3>
                    </div>
                    
                    <div className="space-y-4 sm:space-y-6">
                        {/* Mobile Number */}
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
                                    className="w-full px-12 sm:px-16 py-4 sm:py-6 rounded-xl sm:rounded-2xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 dark:text-white font-bold text-sm transition-all"
                                />
                                <Phone className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={20} />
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
                </motion.div>

                {/* Submit Button */}
                <motion.button
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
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
                </motion.button>
            </form>
        </div>
    );
};

export default FacultyProfile;
