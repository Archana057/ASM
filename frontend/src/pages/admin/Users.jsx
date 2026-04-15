import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users as UsersIcon, Search, Plus, MoreVertical, Edit2, Trash2, Mail, GraduationCap, X, Check, Shield, Filter, UserCheck, UserPlus, Fingerprint, ChevronRight } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import GlassCard from '../../components/GlassCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import useDepartments from '../../hooks/useDepartments';
import { toCanonicalDepartment } from '../../utils/departments';

const AdminUsers = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState('All');
    
    // Unified State Pattern
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        role: 'Student',
        department: '',
        collegeId: '',
        password: 'password123'
    });
    const { departments } = useDepartments();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const res = await api.get('/users');
            setUsers(
                (res.data || []).map((user) => ({
                    ...user,
                    department: toCanonicalDepartment(user.department, departments)
                }))
            );
        } catch (err) {
            console.error("Error fetching users", err);
            toast.error("Failed to fetch users.");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const toastId = toast.loading(`${isEditing ? 'Updating' : 'Creating'} user...`);
        try {
            if (isEditing) {
                await api.put(`/users/${currentUser._id}`, {
                    ...formData,
                    department: toCanonicalDepartment(formData.department, departments)
                });
                toast.success('User updated successfully!', { id: toastId });
            } else {
                await api.post('/users', {
                    ...formData,
                    department: toCanonicalDepartment(formData.department, departments)
                });
                toast.success('User created successfully!', { id: toastId });
            }
            setIsModalOpen(false);
            fetchUsers();
            resetForm();
        } catch (error) {
            console.error('Error saving user:', error);
            toast.error(error.response?.data?.message || 'Failed to save user.', { id: toastId });
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this user? This action is irreversible.')) {
            const toastId = toast.loading('Deleting user...');
            try {
                await api.delete(`/users/${id}`);
                toast.success('User deleted successfully!', { id: toastId });
                fetchUsers();
            } catch (error) {
                console.error('Error deleting user:', error);
                toast.error('Failed to delete user.', { id: toastId });
            }
        }
    };

    const handleEditClick = (user) => {
        setIsEditing(true);
        setCurrentUser(user);
        setFormData({
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department || '',
            collegeId: user.collegeId || '',
            password: '' // Don't send password on edit unless changed
        });
        setIsModalOpen(true);
    };

    const handleCreateClick = () => {
        setIsEditing(false);
        setCurrentUser(null);
        setFormData({ 
            name: '', 
            email: '', 
            role: 'Student', 
            department: '', 
            collegeId: '',
            password: 'password123'
        });
        setIsModalOpen(true);
    };

    const resetForm = () => {
        setFormData({ name: '', email: '', role: 'Student', department: '', collegeId: '', password: 'password123' });
        setIsEditing(false);
        setCurrentUser(null);
    };

    const filteredUsers = users.filter(user => {
        const nameMatch = user.name?.toLowerCase().includes(searchTerm.toLowerCase());
        const emailMatch = user.email?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSearch = nameMatch || emailMatch;
        const matchesRole = roleFilter === 'All' || user.role === roleFilter;
        const hasDepartment = user.department && user.department.trim() !== '';
        return matchesSearch && matchesRole && hasDepartment;
    });

    return (
        <div className="space-y-6 sm:space-y-8 lg:space-y-12 pb-10 sm:pb-20 max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row justify-between lg:items-end gap-4 sm:gap-6 lg:gap-8 pb-2 sm:pb-4">
                <div className="space-y-1 sm:space-y-2">
                    <div className="inline-flex items-center space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-purple-500/10 dark:bg-purple-500/5 border border-purple-500/20 text-purple-600 dark:text-purple-400 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">
                        <Shield className="w-3 h-3" />
                        <span>Admin Access</span>
                    </div>
                    <h1 className="text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                        User<br /><span className="premium-gradient-text">Management</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm lg:text-lg font-medium max-w-xl leading-relaxed">
                        Manage student and faculty accounts, assign roles, and update departmental details.
                    </p>
                </div>

                <button
                    onClick={handleCreateClick}
                    className="flex items-center justify-center gap-2 sm:gap-4 bg-slate-900 dark:bg-white dark:text-slate-950 text-white px-4 sm:px-6 lg:px-10 py-3 sm:py-4 lg:py-5 rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] lg:tracking-[0.3em] text-[9px] sm:text-[10px] lg:text-[11px] shadow-2xl hover:scale-105 active:scale-95 transition-all group/btn relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-blue-600/0 group-hover/btn:translate-x-full transition-transform duration-1000" />
                    <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 relative z-10" />
                    <span className="relative z-10">Add User</span>
                </button>
            </div>

            <div className="glass-panel p-3 sm:p-6 lg:p-10 rounded-xl sm:rounded-2xl lg:rounded-[3.5rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 relative overflow-hidden">
                <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 sm:gap-6 lg:gap-8 mb-6 sm:mb-8 lg:mb-12">
                    <div className="relative w-full lg:w-[500px] group">
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 sm:pl-14 lg:pl-16 pr-4 sm:pr-8 py-3 sm:py-4 lg:py-5 rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-bold text-xs sm:text-sm shadow-inner transition-all placeholder:text-slate-400"
                        />
                        <Search className="absolute left-3 sm:left-5 lg:left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                    </div>

                    <div className="flex bg-slate-100 dark:bg-white/5 rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] p-1 sm:p-1.5 lg:p-2 border border-slate-200/50 dark:border-white/5 shadow-inner overflow-x-auto">
                        {['All', 'Student', 'Faculty', 'Admin'].map(role => (
                            <button
                                key={role}
                                onClick={() => setRoleFilter(role)}
                                className={`flex-shrink-0 px-3 sm:px-5 lg:px-8 py-2 sm:py-2.5 lg:py-3.5 rounded-lg sm:rounded-xl lg:rounded-[2rem] text-[8px] sm:text-[9px] lg:text-[10px] font-black uppercase tracking-widest transition-all duration-500 ${roleFilter === role
                                        ? 'bg-white dark:bg-white/10 text-blue-600 dark:text-white shadow-2xl'
                                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                                    }`}
                            >
                                {role}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-3 sm:space-y-4 lg:space-y-6">
                        {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-16 sm:h-20 lg:h-24 rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] bg-slate-100 dark:bg-white/5 animate-pulse" />)}
                    </div>
                ) : (
                    <>
                        {/* Mobile Card View */}
                        <div className="block lg:hidden space-y-3">
                            {filteredUsers.map((user, index) => (
                                <motion.div
                                    key={user._id}
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-white/20 dark:border-white/5"
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-white text-sm shadow-lg ${
                                                user.role === 'Admin' ? 'bg-purple-500' : user.role === 'Faculty' ? 'bg-blue-500' : 'bg-emerald-500'
                                            }`}>
                                                {user.name?.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{user.name}</h4>
                                                <p className="text-[10px] text-slate-500 truncate max-w-[150px]">{user.email}</p>
                                            </div>
                                        </div>
                                        <span className={`px-2 py-1 rounded-full text-[8px] font-black uppercase tracking-wide ${
                                            user.role === 'Admin' ? 'bg-purple-500/10 text-purple-500' : 
                                            user.role === 'Faculty' ? 'bg-blue-500/10 text-blue-500' : 
                                            'bg-emerald-500/10 text-emerald-500'
                                        }`}>
                                            {user.role}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{user.department}</p>
                                            <div className="flex items-center gap-1">
                                                <span className={`w-1.5 h-1.5 rounded-full ${user.isBiometricRegistered ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                                                <span className="text-[8px] font-bold text-slate-400">{user.isBiometricRegistered ? 'Bio Verified' : 'No Bio'}</span>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => handleEditClick(user)} className="p-2 rounded-lg bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white transition-all">
                                                <Edit2 className="w-3.5 h-3.5" />
                                            </button>
                                            <button onClick={() => handleDelete(user._id)} className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden lg:block responsive-table-container">
                            <table className="w-full border-separate border-spacing-y-4">
                                <thead>
                                    <tr className="text-left text-[10px] lg:text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] lg:tracking-[0.3em]">
                                        <th className="py-2 px-4 lg:px-8">User Details</th>
                                        <th className="py-2 px-4 lg:px-8">Role</th>
                                        <th className="py-2 px-4 lg:px-8">Department</th>
                                        <th className="py-2 px-4 lg:px-8 text-center">Account Status</th>
                                        <th className="py-2 px-4 lg:px-8 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.map((user, index) => (
                                        <motion.tr
                                            layout
                                            initial={{ opacity: 0, scale: 0.98 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: index * 0.05 }}
                                            key={user._id}
                                            className="group transition-all duration-500"
                                    >
                                        <td className="py-6 px-8 bg-white/60 dark:bg-white/5 first:rounded-l-[2.5rem] last:rounded-r-[2.5rem] border-y border-white/40 dark:border-white/5 border-l group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <div className="flex items-center gap-5">
                                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500/10 to-indigo-500/10 p-0.5 border border-blue-500/20 group-hover:scale-110 transition-transform duration-500">
                                                    <div className="w-full h-full rounded-[0.9rem] bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 font-black text-xl">
                                                        {user.name?.charAt(0)}
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900 dark:text-white text-lg tracking-tight uppercase leading-none mb-1">{user.name}</p>
                                                    <p className="text-[10px] text-slate-400 font-black tracking-widest uppercase">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <span className={`inline-flex items-center gap-2.5 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-xl border ${user.role === 'Student' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                                                    user.role === 'Faculty' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                                                        'bg-purple-500/10 text-purple-600 border-purple-500/20'
                                                }`}>
                                                <Shield size={12} strokeWidth={3} /> {user.role}
                                            </span>
                                        </td>
                                        <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <div className="flex flex-col">
                                                <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest">{user.department}</p>
                                                <p className="text-[9px] font-black text-blue-500 uppercase tracking-[0.2em] mt-1">{user.collegeId || '-'}</p>
                                            </div>
                                        </td>
                                        <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 group-hover:bg-white dark:group-hover:bg-white/10 transition-colors">
                                            <div className="flex items-center justify-center">
                                                <button
                                                    onClick={async () => {
                                                        const toastId = toast.loading('Updating account status...');
                                                        try {
                                                            await api.put(`/users/${user._id}`, { isActive: !user.isActive });
                                                            toast.success('Account status updated.', { id: toastId });
                                                            fetchUsers();
                                                        } catch (err) {
                                                            console.error("Error toggling status", err);
                                                            toast.error('Failed to update status.', { id: toastId });
                                                        }
                                                    }}
                                                    className={`inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-xl border transition-all duration-500 hover:scale-110 ${
                                                        user.isActive !== false
                                                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 shadow-emerald-500/10'
                                                        : 'bg-rose-500/10 text-rose-600 border-rose-500/20 shadow-rose-500/10 grayscale'
                                                    }`}
                                                >
                                                    <div className={`w-2 h-2 rounded-full ${user.isActive !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'} `} />
                                                    {user.isActive !== false ? 'ACCOUNT ACTIVE' : 'ACCOUNT DISABLED'}
                                                </button>
                                            </div>
                                        </td>
                                        <td className="py-6 px-8 bg-white/60 dark:bg-white/5 border-y border-white/40 dark:border-white/5 border-r first:rounded-l-[2.5rem] last:rounded-r-[2.5rem] group-hover:bg-white dark:group-hover:bg-white/10 transition-colors text-right">
                                            <div className="flex justify-end gap-3 scale-90 group-hover:scale-100 transition-all duration-500">
                                                <button
                                                    onClick={() => handleEditClick(user)}
                                                    className="w-11 h-11 flex items-center justify-center text-blue-500 hover:bg-slate-900 dark:hover:bg-white hover:text-white dark:hover:text-slate-950 bg-blue-500/10 rounded-2xl transition-all duration-500 shadow-xl border border-blue-500/20"
                                                >
                                                    <Edit2 size={18} strokeWidth={2.5} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(user._id)}
                                                    className="w-11 h-11 flex items-center justify-center text-rose-500 hover:bg-slate-900 dark:hover:bg-white hover:text-white dark:hover:text-slate-950 bg-rose-500/10 rounded-2xl transition-all duration-500 shadow-xl border border-rose-500/20"
                                                >
                                                    <Trash2 size={18} strokeWidth={2.5} />
                                                </button>
                                            </div>
                                        </td>
                                    </motion.tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    </>
                )}
            </div>

            {/* Edit Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 lg:p-10">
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
                            className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-2xl sm:rounded-3xl lg:rounded-[4rem] p-4 sm:p-8 lg:p-12 relative z-10 shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-white/20 dark:border-white/5 overflow-hidden max-h-[90vh] overflow-y-auto"
                        >
                            <div className="absolute top-0 right-0 w-32 sm:w-64 h-32 sm:h-64 bg-blue-600/5 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />

                            <button onClick={() => setIsModalOpen(false)} className="absolute top-3 sm:top-6 lg:top-8 right-3 sm:right-6 lg:right-8 p-2 sm:p-3 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl sm:rounded-2xl transition-all">
                                <X className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7" />
                            </button>

                            <div className="mb-6 sm:mb-8 lg:mb-10">
                                <div className="inline-flex items-center space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 text-[9px] sm:text-[10px] font-black uppercase tracking-widest mb-3 sm:mb-4">
                                    <Fingerprint className="w-3 h-3" />
                                    <span>User {isEditing ? 'Editing' : 'Registration'}</span>
                                </div>
                                <h2 className="text-xl sm:text-2xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-widest">
                                    {isEditing ? 'EDIT' : 'CREATE'}<br /><span className="text-blue-600 italic">NEW USER</span>
                                </h2>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6 lg:space-y-8 relative z-10">
                                <div className="space-y-2 sm:space-y-3">
                                    <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 ml-3 sm:ml-6">Full Name</label>
                                    <input
                                        type="text"
                                        placeholder="Full Name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                        className="form-input w-full"
                                    />
                                </div>
                                <div className="space-y-2 sm:space-y-3">
                                    <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 ml-3 sm:ml-6">Email Address</label>
                                    <input
                                        type="email"
                                        placeholder="email@example.com"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        required
                                        className="w-full px-8 py-5 rounded-[2.5rem] bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest shadow-inner transition-all"
                                    />
                                </div>
                                {!isEditing && (
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 ml-6">Password</label>
                                        <input
                                            type="password"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            required
                                            className="w-full px-8 py-5 rounded-[2.5rem] bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest shadow-inner transition-all"
                                        />
                                    </div>
                                )}
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 ml-6">Role</label>
                                    <div className="relative group">
                                        <select
                                            value={formData.role}
                                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                            className="w-full px-8 py-5 rounded-[2.5rem] bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 outline-none focus:ring-4 focus:ring-blue-500/10 dark:text-white font-black text-sm tracking-widest appearance-none cursor-pointer transition-all"
                                        >
                                            <option value="Student">Student</option>
                                            <option value="Faculty">Faculty</option>
                                            <option value="Admin">Admin</option>
                                        </select>
                                        <ChevronRight className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-500 transition-colors rotate-90" size={24} />
                                    </div>
                                </div>
                                <div className="pt-6">
                                    <button
                                        type="submit"
                                        className="w-full bg-slate-900 dark:bg-white dark:text-slate-950 text-white font-black py-6 rounded-[3rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-4 uppercase tracking-[0.4em] text-xs border border-white/10"
                                    >
                                        <Check size={24} strokeWidth={3} /> {isEditing ? 'Update User' : 'Add User'}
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

export default AdminUsers;
