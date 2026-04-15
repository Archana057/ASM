import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import {
    UserPlus, Mail, Lock, User, Briefcase, GraduationCap, ArrowRight,
    Activity, Phone, Camera, Hash, BookOpen, Users, Award, Eye, EyeOff,
    AlertCircle, CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';
import toast from 'react-hot-toast';
import { settingsAPI } from '../services/api';

// Departments list
const DEPARTMENTS = [
    'Computer Science & Engineering',
    'Information Technology',
    'Electronics & Communication Engineering',
    'Electrical Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Computer Science & AIML',
    'Computer Science & Data Science',
    'Computer Science & Networks'
];

// Year/Semester options
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const SECTIONS = ['1', '2', '3', '4', '5'];

// Faculty designations
const DESIGNATIONS = [
    'Assistant Professor',
    'Associate Professor',
    'Professor',
    'Senior Lecturer',
    'Lecturer',
    'HOD'
];

// Admin role types
const ADMIN_ROLES = ['Admin', 'Principal', 'Vice Principal', 'Dean'];

const Signup = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'Student',
        // Student fields
        rollNumber: '',
        department: '',
        year: '',
        section: '',
        mobile: '',
        profilePhoto: null,
        // Faculty fields
        employeeId: '',
        designation: '',
        // Admin fields
        adminId: '',
        roleType: 'Admin'
    });

    const [errors, setErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [departments, setDepartments] = useState([]);

    const fileInputRef = useRef(null);
    const { register } = useAuth();
    const navigate = useNavigate();

    // Fetch departments from API
    useEffect(() => {
        const fetchDepartments = async () => {
            try {
                const { data } = await settingsAPI.getDepartments();
                setDepartments(data.departments || DEPARTMENTS);
            } catch (error) {
                console.error('Failed to fetch departments:', error);
                // Fallback to default departments
                setDepartments(DEPARTMENTS);
            }
        };
        fetchDepartments();
    }, []);

    // Validation functions
    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const validatePassword = (password) => {
        return password.length >= 6;
    };

    const validateField = (name, value) => {
        const newErrors = { ...errors };

        switch (name) {
            case 'name':
                if (!value.trim()) {
                    newErrors.name = 'Full name is required';
                } else if (value.trim().length < 2) {
                    newErrors.name = 'Name must be at least 2 characters';
                } else {
                    delete newErrors.name;
                }
                break;
            case 'email':
                if (!value) {
                    newErrors.email = 'Email is required';
                } else if (!validateEmail(value)) {
                    newErrors.email = 'Please enter a valid email address';
                } else {
                    delete newErrors.email;
                }
                break;
            case 'password':
                if (!value) {
                    newErrors.password = 'Password is required';
                } else if (!validatePassword(value)) {
                    newErrors.password = 'Password must be at least 6 characters';
                } else {
                    delete newErrors.password;
                }
                // Also validate confirm password if it has a value
                if (formData.confirmPassword && value !== formData.confirmPassword) {
                    newErrors.confirmPassword = 'Passwords do not match';
                } else if (formData.confirmPassword) {
                    delete newErrors.confirmPassword;
                }
                break;
            case 'confirmPassword':
                if (!value) {
                    newErrors.confirmPassword = 'Please confirm your password';
                } else if (value !== formData.password) {
                    newErrors.confirmPassword = 'Passwords do not match';
                } else {
                    delete newErrors.confirmPassword;
                }
                break;
            case 'rollNumber':
                if (formData.role === 'Student' && !value.trim()) {
                    newErrors.rollNumber = 'Roll number is required';
                } else {
                    delete newErrors.rollNumber;
                }
                break;
            case 'department':
                if ((formData.role === 'Student' || formData.role === 'Faculty') && !value) {
                    newErrors.department = 'Department is required';
                } else {
                    delete newErrors.department;
                }
                break;
            case 'year':
                if (formData.role === 'Student' && !value) {
                    newErrors.year = 'Year/Semester is required';
                } else {
                    delete newErrors.year;
                }
                break;
            case 'section':
                if (formData.role === 'Student' && !value) {
                    newErrors.section = 'Section is required';
                } else {
                    delete newErrors.section;
                }
                break;
            case 'employeeId':
                if (formData.role === 'Faculty' && !value.trim()) {
                    newErrors.employeeId = 'Employee ID is required';
                } else {
                    delete newErrors.employeeId;
                }
                break;
            case 'mobile':
                if (value && !/^\d{10}$/.test(value.replace(/\D/g, ''))) {
                    newErrors.mobile = 'Please enter a valid 10-digit mobile number';
                } else {
                    delete newErrors.mobile;
                }
                break;
            default:
                break;
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Clear role-specific errors when role changes
        if (name === 'role') {
            setErrors({});
        } else {
            validateField(name, value);
        }
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error('Image size should be less than 5MB');
                return;
            }
            setFormData(prev => ({ ...prev, profilePhoto: file }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoPreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const validateForm = () => {
        const newErrors = {};

        // Common validations
        if (!formData.name.trim()) newErrors.name = 'Full name is required';
        if (!formData.email) newErrors.email = 'Email is required';
        else if (!validateEmail(formData.email)) newErrors.email = 'Please enter a valid email address';
        if (!formData.password) newErrors.password = 'Password is required';
        else if (!validatePassword(formData.password)) newErrors.password = 'Password must be at least 6 characters';
        if (!formData.confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
        else if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

        // Role-specific validations
        if (formData.role === 'Student') {
            if (!formData.rollNumber.trim()) newErrors.rollNumber = 'Roll number is required';
            if (!formData.department) newErrors.department = 'Department is required';
            if (!formData.year) newErrors.year = 'Year/Semester is required';
            if (!formData.section) newErrors.section = 'Section is required';
        }

        if (formData.role === 'Faculty') {
            if (!formData.employeeId.trim()) newErrors.employeeId = 'Employee ID is required';
            if (!formData.department) newErrors.department = 'Department is required';
        }

        // Mobile validation (optional but if provided, must be valid)
        if (formData.mobile && !/^\d{10}$/.test(formData.mobile.replace(/\D/g, ''))) {
            newErrors.mobile = 'Please enter a valid 10-digit mobile number';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.error('Please fix the errors before submitting');
            return;
        }

        setIsLoading(true);
        const toastId = toast.loading('Creating account...');

        try {
            // Prepare data based on role
            const submitData = {
                name: formData.name.trim(),
                email: formData.email.toLowerCase().trim(),
                password: formData.password,
                role: formData.role,
                mobile: formData.mobile || undefined
            };

            if (formData.role === 'Student') {
                submitData.rollNumber = formData.rollNumber.trim();
                submitData.department = formData.department;
                submitData.year = formData.year;
                submitData.section = formData.section;
            } else if (formData.role === 'Faculty') {
                submitData.employeeId = formData.employeeId.trim();
                submitData.department = formData.department;
                submitData.designation = formData.designation || undefined;
            } else if (formData.role === 'Admin') {
                submitData.adminId = formData.adminId || undefined;
                submitData.roleType = formData.roleType;
            }

            const user = await register(submitData);
            toast.success(`Account created successfully! Welcome, ${user.name}`, { id: toastId });

            if (user.role === 'Admin') navigate('/admin');
            else if (user.role === 'Faculty') navigate('/faculty');
            else navigate('/student');
        } catch (err) {
            const message = err.response?.data?.message || 'Registration failed. Please try again.';
            toast.error(message, { id: toastId });
        } finally {
            setIsLoading(false);
        }
    };

    // Field error display component
    const FieldError = ({ error }) => (
        <AnimatePresence>
            {error && (
                <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="text-red-500 text-[10px] xs:text-xs font-semibold mt-1 ml-3 flex items-center gap-1"
                >
                    <AlertCircle className="w-3 h-3" />
                    {error}
                </motion.p>
            )}
        </AnimatePresence>
    );

    // Label component with required indicator
    const Label = ({ children, required }) => (
        <label className="block text-[9px] xs:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.15em] sm:tracking-[0.2em] ml-3 sm:ml-4">
            {children}
            {required && <span className="text-red-500 ml-1">*</span>}
        </label>
    );

    return (
        <div className="min-h-screen min-h-[100dvh] py-6 xs:py-8 sm:py-12 lg:py-16 flex items-center justify-center p-3 xs:p-4 sm:p-6 relative overflow-hidden bg-background">
            {/* Cinematic Background Elements */}
            <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/10 rounded-full blur-[80px] sm:blur-[120px] animate-pulse" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[80px] sm:blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />

            <div className="absolute top-3 right-3 xs:top-4 xs:right-4 sm:top-6 sm:right-6 lg:top-8 lg:right-8 z-50">
                <ThemeToggle />
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-3xl z-10"
            >
                <div className="text-center mb-6 sm:mb-8 lg:mb-10">
                    <motion.div
                        initial={{ y: -20 }}
                        animate={{ y: 0 }}
                        className="inline-flex items-center justify-center p-3 sm:p-4 bg-white/40 dark:bg-white/5 backdrop-blur-3xl rounded-xl sm:rounded-2xl lg:rounded-[2rem] border border-white/40 dark:border-white/10 shadow-2xl mb-4 sm:mb-6 group"
                    >
                        <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 bg-gradient-to-tr from-emerald-500 to-blue-600 rounded-xl sm:rounded-2xl lg:rounded-[1.5rem] flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform duration-500">
                            <UserPlus size={24} className="sm:w-7 sm:h-7 lg:w-8 lg:h-8" strokeWidth={2.5} />
                        </div>
                    </motion.div>
                    <h1 className="text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-black tracking-tighter text-slate-900 dark:text-white mb-2 sm:mb-3 leading-none">
                        Create<br /><span className="premium-gradient-text text-emerald-500">Your Account</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium">
                        Join the Attendance Management System
                    </p>
                </div>

                <div className="glass-panel p-4 xs:p-5 sm:p-6 md:p-8 lg:p-10 rounded-2xl sm:rounded-[2rem] lg:rounded-[2.5rem] border border-white/40 dark:border-white/5 relative shadow-2xl">
                    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5 lg:space-y-6">

                        {/* Role Selection - Full Width */}
                        <div className="space-y-1.5 sm:space-y-2">
                            <Label required>Register as</Label>
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                {['Student', 'Faculty'].map((role) => (
                                    <motion.button
                                        key={role}
                                        type="button"
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => handleChange({ target: { name: 'role', value: role } })}
                                        className={`relative py-3 sm:py-4 px-3 sm:px-4 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm transition-all duration-300 border-2 ${
                                            formData.role === role
                                                ? 'bg-emerald-500 text-white border-emerald-500 shadow-lg shadow-emerald-500/30'
                                                : 'bg-white/50 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-emerald-300'
                                        }`}
                                    >
                                        <div className="flex flex-col items-center gap-1">
                                            {role === 'Student' && <GraduationCap className="w-5 h-5" />}
                                            {role === 'Faculty' && <Briefcase className="w-5 h-5" />}
                                            {role === 'Admin' && <Award className="w-5 h-5" />}
                                            <span>{role}</span>
                                        </div>
                                        {formData.role === role && (
                                            <CheckCircle2 className="absolute top-2 right-2 w-4 h-4" />
                                        )}
                                    </motion.button>
                                ))}
                            </div>
                        </div>

                        {/* Common Fields */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                            <div className="space-y-1.5 sm:space-y-2">
                                <Label required>Full Name</Label>
                                <div className="relative group">
                                    <User className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        onBlur={(e) => validateField('name', e.target.value)}
                                        className={`form-input ${errors.name ? 'border-red-500 focus:border-red-500' : ''}`}
                                        placeholder="John Doe"
                                    />
                                </div>
                                <FieldError error={errors.name} />
                            </div>
                            <div className="space-y-1.5 sm:space-y-2">
                                <Label required>Email Address</Label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        onBlur={(e) => validateField('email', e.target.value)}
                                        className={`form-input ${errors.email ? 'border-red-500 focus:border-red-500' : ''}`}
                                        placeholder="user@college.edu"
                                    />
                                </div>
                                <FieldError error={errors.email} />
                            </div>
                        </div>

                        {/* Password Fields */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                            <div className="space-y-1.5 sm:space-y-2">
                                <Label required>Password</Label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        onBlur={(e) => validateField('password', e.target.value)}
                                        className={`form-input pr-12 ${errors.password ? 'border-red-500 focus:border-red-500' : ''}`}
                                        placeholder="Min 6 characters"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5" />}
                                    </button>
                                </div>
                                <FieldError error={errors.password} />
                            </div>
                            <div className="space-y-1.5 sm:space-y-2">
                                <Label required>Confirm Password</Label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                    <input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        onBlur={(e) => validateField('confirmPassword', e.target.value)}
                                        className={`form-input pr-12 ${errors.confirmPassword ? 'border-red-500 focus:border-red-500' : ''}`}
                                        placeholder="Re-enter password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                                    >
                                        {showConfirmPassword ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5" />}
                                    </button>
                                </div>
                                <FieldError error={errors.confirmPassword} />
                            </div>
                        </div>

                        {/* Student-Specific Fields */}
                        <AnimatePresence mode="wait">
                            {formData.role === 'Student' && (
                                <motion.div
                                    key="student-fields"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="space-y-4 sm:space-y-5 lg:space-y-6"
                                >
                                    <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">Student Information</p>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label required>Roll Number (College ID)</Label>
                                            <div className="relative group">
                                                <Hash className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                                <input
                                                    type="text"
                                                    name="rollNumber"
                                                    value={formData.rollNumber}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('rollNumber', e.target.value)}
                                                    className={`form-input ${errors.rollNumber ? 'border-red-500 focus:border-red-500' : ''}`}
                                                    placeholder="21CS001"
                                                />
                                            </div>
                                            <FieldError error={errors.rollNumber} />
                                        </div>
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label required>Department / Branch</Label>
                                            <div className="relative">
                                                <Activity className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-emerald-500 w-4 h-4 sm:w-5 sm:h-5" />
                                                <select
                                                    name="department"
                                                    value={formData.department}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('department', e.target.value)}
                                                    className={`form-input appearance-none cursor-pointer ${errors.department ? 'border-red-500 focus:border-red-500' : ''}`}
                                                >
                                                    <option value="">Select Department</option>
                                                    {departments.map(dept => (
                                                        <option key={dept} value={dept}>{dept}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <FieldError error={errors.department} />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label required>Year / Semester</Label>
                                            <div className="relative">
                                                <BookOpen className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-emerald-500 w-4 h-4 sm:w-5 sm:h-5" />
                                                <select
                                                    name="year"
                                                    value={formData.year}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('year', e.target.value)}
                                                    className={`form-input appearance-none cursor-pointer ${errors.year ? 'border-red-500 focus:border-red-500' : ''}`}
                                                >
                                                    <option value="">Select Year</option>
                                                    {YEARS.map(year => (
                                                        <option key={year} value={year}>{year}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <FieldError error={errors.year} />
                                        </div>
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label required>Section</Label>
                                            <div className="relative">
                                                <Users className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-emerald-500 w-4 h-4 sm:w-5 sm:h-5" />
                                                <select
                                                    name="section"
                                                    value={formData.section}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('section', e.target.value)}
                                                    className={`form-input appearance-none cursor-pointer ${errors.section ? 'border-red-500 focus:border-red-500' : ''}`}
                                                >
                                                    <option value="">Select Section</option>
                                                    {SECTIONS.map(section => (
                                                        <option key={section} value={section}>Section {section}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <FieldError error={errors.section} />
                                        </div>
                                    </div>

                                    {/* Optional Fields */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label>Mobile Number (Optional)</Label>
                                            <div className="relative group">
                                                <Phone className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                                <input
                                                    type="tel"
                                                    name="mobile"
                                                    value={formData.mobile}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('mobile', e.target.value)}
                                                    className={`form-input ${errors.mobile ? 'border-red-500 focus:border-red-500' : ''}`}
                                                    placeholder="9876543210"
                                                />
                                            </div>
                                            <FieldError error={errors.mobile} />
                                        </div>
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label>Profile Photo (Optional)</Label>
                                            <div className="relative">
                                                <input
                                                    type="file"
                                                    ref={fileInputRef}
                                                    accept="image/*"
                                                    onChange={handlePhotoChange}
                                                    className="hidden"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="form-input w-full flex items-center justify-between cursor-pointer hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
                                                >
                                                    <span className="flex items-center gap-2 text-slate-400">
                                                        <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
                                                        {photoPreview ? 'Change Photo' : 'Upload Photo'}
                                                    </span>
                                                    {photoPreview && (
                                                        <img src={photoPreview} alt="Preview" className="w-8 h-8 rounded-full object-cover" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Faculty-Specific Fields */}
                        <AnimatePresence mode="wait">
                            {formData.role === 'Faculty' && (
                                <motion.div
                                    key="faculty-fields"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="space-y-4 sm:space-y-5 lg:space-y-6"
                                >
                                    <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">Faculty Information</p>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label required>Employee ID</Label>
                                            <div className="relative group">
                                                <Hash className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                                <input
                                                    type="text"
                                                    name="employeeId"
                                                    value={formData.employeeId}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('employeeId', e.target.value)}
                                                    className={`form-input ${errors.employeeId ? 'border-red-500 focus:border-red-500' : ''}`}
                                                    placeholder="FAC-2024-001"
                                                />
                                            </div>
                                            <FieldError error={errors.employeeId} />
                                        </div>
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label required>Department</Label>
                                            <div className="relative">
                                                <Activity className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-emerald-500 w-4 h-4 sm:w-5 sm:h-5" />
                                                <select
                                                    name="department"
                                                    value={formData.department}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('department', e.target.value)}
                                                    className={`form-input appearance-none cursor-pointer ${errors.department ? 'border-red-500 focus:border-red-500' : ''}`}
                                                >
                                                    <option value="">Select Department</option>
                                                    {departments.map(dept => (
                                                        <option key={dept} value={dept}>{dept}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <FieldError error={errors.department} />
                                        </div>
                                    </div>

                                    {/* Optional Faculty Fields */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label>Mobile Number (Optional)</Label>
                                            <div className="relative group">
                                                <Phone className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                                <input
                                                    type="tel"
                                                    name="mobile"
                                                    value={formData.mobile}
                                                    onChange={handleChange}
                                                    onBlur={(e) => validateField('mobile', e.target.value)}
                                                    className={`form-input ${errors.mobile ? 'border-red-500 focus:border-red-500' : ''}`}
                                                    placeholder="9876543210"
                                                />
                                            </div>
                                            <FieldError error={errors.mobile} />
                                        </div>
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label>Designation (Optional)</Label>
                                            <div className="relative">
                                                <Award className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-emerald-500 w-4 h-4 sm:w-5 sm:h-5" />
                                                <select
                                                    name="designation"
                                                    value={formData.designation}
                                                    onChange={handleChange}
                                                    className="form-input appearance-none cursor-pointer"
                                                >
                                                    <option value="">Select Designation</option>
                                                    {DESIGNATIONS.map(des => (
                                                        <option key={des} value={des}>{des}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Admin-Specific Fields */}
                        <AnimatePresence mode="wait">
                            {formData.role === 'Admin' && (
                                <motion.div
                                    key="admin-fields"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="space-y-4 sm:space-y-5 lg:space-y-6"
                                >
                                    <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">Admin Information</p>
                                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 mb-4">
                                            <p className="text-amber-600 dark:text-amber-400 text-xs font-semibold flex items-center gap-2">
                                                <AlertCircle className="w-4 h-4" />
                                                Admin registration requires authorization
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label>Admin ID (Optional)</Label>
                                            <div className="relative group">
                                                <Hash className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors w-4 h-4 sm:w-5 sm:h-5" />
                                                <input
                                                    type="text"
                                                    name="adminId"
                                                    value={formData.adminId}
                                                    onChange={handleChange}
                                                    className="form-input"
                                                    placeholder="ADM-001"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-1.5 sm:space-y-2">
                                            <Label>Role Type (Optional)</Label>
                                            <div className="relative">
                                                <Award className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-emerald-500 w-4 h-4 sm:w-5 sm:h-5" />
                                                <select
                                                    name="roleType"
                                                    value={formData.roleType}
                                                    onChange={handleChange}
                                                    className="form-input appearance-none cursor-pointer"
                                                >
                                                    {ADMIN_ROLES.map(role => (
                                                        <option key={role} value={role}>{role}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="dynamic-button w-full py-3.5 sm:py-4 lg:py-5 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-xl sm:rounded-2xl font-black text-[10px] sm:text-sm tracking-wider sm:tracking-widest flex justify-center items-center shadow-2xl relative overflow-hidden group mt-4 sm:mt-6"
                        >
                            <span className="relative z-10 flex items-center">
                                {isLoading ? (
                                    <div className="w-5 h-5 border-4 border-current border-t-transparent rounded-full animate-spin"></div>
                                ) : (
                                    <>Create Account <ArrowRight className="ml-2 sm:ml-3 group-hover:translate-x-1 transition-transform w-4 h-4 sm:w-5 sm:h-5" /></>
                                )}
                            </span>
                            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        </button>
                    </form>
                </div>

                <p className="text-center mt-6 sm:mt-8 font-bold text-slate-500 dark:text-slate-400 tracking-tight text-xs sm:text-sm">
                    Already have an account? <Link to="/login" className="text-emerald-600 dark:text-emerald-400 hover:underline decoration-2 underline-offset-4">Login instead</Link>
                </p>
            </motion.div>
        </div>
    );
};

export default Signup;
