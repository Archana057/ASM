import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, Mail, Lock, ArrowRight, ShieldCheck, Activity, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';
import toast from 'react-hot-toast';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const toastId = toast.loading('Authenticating...');
        try {
            const user = await login(email, password);
            toast.success(`Welcome back, ${user.name || 'User'}!`, { id: toastId });

            if (user.role === 'Admin') navigate('/admin');
            else if (user.role === 'Faculty') navigate('/faculty');
            else navigate('/student');
        } catch (err) {
            const message = err.response?.data?.message || 'Login failed. Please check your credentials.';
            setError(message);
            toast.error(message, { id: toastId });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen min-h-[100dvh] flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 transition-colors duration-300 overflow-hidden">
            {/* Left Side: Branding */}
            <div className="relative w-full lg:w-1/2 flex flex-col items-center justify-center p-6 sm:p-10 lg:p-16 overflow-hidden bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-900 dark:to-slate-950 min-h-[35vh] lg:min-h-screen">
                {/* Background Effects */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary-500/10 dark:bg-primary-500/15 rounded-full blur-[100px]" />
                    <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 dark:bg-indigo-500/15 rounded-full blur-[100px]" />
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className="relative z-10 text-center max-w-lg"
                >
                    {/* Logo Icon */}
                    <motion.div
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className="inline-flex items-center justify-center mb-8"
                    >
                        <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 bg-gradient-to-br from-primary-500 to-indigo-600 rounded-2xl sm:rounded-3xl flex items-center justify-center text-white shadow-soft-xl shadow-primary-500/25">
                            <ShieldCheck className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12" strokeWidth={2} />
                        </div>
                    </motion.div>

                    {/* Title */}
                    <h1 className="font-heading font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
                        <span className="block text-2xl sm:text-3xl lg:text-4xl xl:text-5xl">Smart Attendance</span>
                        <span className="block text-gradient text-xl sm:text-2xl lg:text-3xl xl:text-4xl mt-1">Management System</span>
                    </h1>

                    <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base lg:text-lg font-medium max-w-sm mx-auto leading-relaxed">
                        Secured, digital platform for  attendance Management and academic attendance records
                    </p>

                    {/* Features Badge */}
                    <div className="flex flex-wrap justify-center gap-2 mt-6">
                        <span className="badge-primary">
                            <Sparkles className="w-3 h-3" />
                            Face Recognition
                        </span>
                        <span className="badge-success">
                            <Activity className="w-3 h-3" />
                            Real-time Sync
                        </span>
                    </div>
                </motion.div>
            </div>

            {/* Right Side: Login Form */}
            <div className="relative w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-16 xl:p-20 z-10 flex-1 lg:flex-none">
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6 lg:top-8 lg:right-8 z-50">
                    <ThemeToggle />
                </div>

                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full max-w-md"
                >
                    {/* Header */}
                    <div className="mb-8 text-center lg:text-left">
                        <span className="badge-primary mb-4 inline-flex">
                            <Activity className="w-3 h-3 animate-pulse" />
                            System Authentication
                        </span>
                        <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
                            Welcome back
                        </h2>
                        <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base">
                            Enter your credentials to access the portal
                        </p>
                    </div>

                    {/* Form Card */}
                    <div className="glass-card">
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-4 mb-6"
                            >
                                <p className="text-red-600 dark:text-red-400 text-sm font-medium text-center">
                                    {error}
                                </p>
                            </motion.div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Email Field */}
                            <div className="space-y-2">
                                <label className="text-label text-slate-600 dark:text-slate-400 ml-1">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                                    <input
                                        type="email"
                                        required
                                        className="form-input"
                                        placeholder="user@college.edu"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Password Field */}
                            <div className="space-y-2">
                                <div className="flex justify-between items-center px-1">
                                    <label className="text-label text-slate-600 dark:text-slate-400">
                                        Password
                                    </label>
                                    <a href="#" className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 transition-colors">
                                        Forgot password?
                                    </a>
                                </div>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                                    <input
                                        type="password"
                                        required
                                        className="form-input"
                                        placeholder="••••••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full btn-primary py-3.5 text-sm font-semibold group mt-2"
                            >
                                {isLoading ? (
                                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <>
                                        Sign in
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    {/* Sign up link */}
                    <p className="text-center mt-6 text-slate-500 dark:text-slate-400 text-sm">
                        Don't have an account?{' '}
                        <Link to="/signup" className="font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-500 transition-colors">
                            Sign up
                        </Link>
                    </p>
                </motion.div>
            </div>
        </div>
    );
};

export default Login;
