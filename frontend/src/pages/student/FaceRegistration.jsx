import React, { useState, useEffect } from 'react';
import BiometricCapture from '../../components/BiometricCapture';
import { ShieldCheck, Fingerprint, Activity, AlertCircle, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const FaceRegistration = () => {
    const { user } = useAuth();
    const [registrationStatus, setRegistrationStatus] = useState({
        isRegistered: false,
        lastScanDate: null,
        lastScanStatus: null,
        loading: true
    });

    useEffect(() => {
        checkRegistrationStatus();
    }, []);

    const checkRegistrationStatus = async () => {
        try {
            const { data } = await api.get('/biometric/status');
            setRegistrationStatus({
                isRegistered: data?.faceRegistered || false,
                lastScanDate: data?.lastScanDate || null,
                lastScanStatus: data?.lastScanStatus || null,
                loading: false
            });
        } catch (error) {
            console.error('Error checking status:', error);
            setRegistrationStatus(prev => ({ ...prev, loading: false }));
        }
    };

    const handleCapture = async (descriptor) => {
        const toastId = toast.loading('Registering your face...');
        try {
            const response = await api.post('/biometric/face/register', { embeddings: descriptor });
            
            // Check if face was already registered (duplicate detection)
            if (response.data?.isDuplicate) {
                toast.error("This face is already registered with another account. Please contact admin.", { id: toastId });
                setRegistrationStatus(prev => ({
                    ...prev,
                    lastScanStatus: 'Duplicate'
                }));
                return;
            }
            
            toast.success("Your face has been registered successfully!", { id: toastId });
            setRegistrationStatus(prev => ({
                ...prev,
                isRegistered: true,
                lastScanDate: new Date().toISOString(),
                lastScanStatus: 'Success'
            }));
        } catch (error) {
            console.error('Registration failed:', error);
            const errorMessage = error.response?.data?.message || "Registration failed. Please try again.";
            
            // Handle duplicate face error from backend
            if (error.response?.data?.isDuplicate || errorMessage.includes('duplicate') || errorMessage.includes('already registered')) {
                toast.error("This face is already registered! You cannot use someone else's face.", { id: toastId });
                setRegistrationStatus(prev => ({
                    ...prev,
                    lastScanStatus: 'Duplicate Detected'
                }));
            } else {
                toast.error(errorMessage, { id: toastId });
                setRegistrationStatus(prev => ({
                    ...prev,
                    lastScanStatus: 'Failed'
                }));
            }
        }
    };

    const getStatusDisplay = () => {
        if (registrationStatus.loading) {
            return { text: 'Checking...', color: 'text-slate-400', icon: Clock };
        }
        if (registrationStatus.isRegistered) {
            return { text: 'Face Registered', color: 'text-emerald-500', icon: CheckCircle2 };
        }
        return { text: 'Not Registered', color: 'text-amber-500', icon: AlertCircle };
    };

    const statusDisplay = getStatusDisplay();

    return (
        <div className="space-y-8 sm:space-y-12 pb-20 max-w-4xl mx-auto px-4 sm:px-0">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 sm:gap-8 pb-4 text-center md:text-left">
                <div className="space-y-2 flex-grow">
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                        <Fingerprint size={12} />
                        <span>Face Registration</span>
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        Face<br /><span className="premium-gradient-text">Registration</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-lg font-medium max-w-xl leading-relaxed mx-auto md:mx-0">
                        Register your face for quick and easy attendance marking.
                    </p>
                </div>
                
                {/* Status Badge */}
                <div className="hidden lg:flex items-center gap-4 p-4 sm:p-6 bg-white dark:bg-white/5 rounded-xl sm:rounded-[2.5rem] border border-white/40 dark:border-white/5 shadow-xl">
                    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-sm border ${
                        registrationStatus.isRegistered 
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' 
                            : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                    }`}>
                        <statusDisplay.icon size={22} strokeWidth={2.5} />
                    </div>
                    <div className="text-left">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</p>
                        <p className={`text-xs font-black uppercase tracking-widest ${statusDisplay.color}`}>
                            {registrationStatus.loading ? 'Checking...' : statusDisplay.text}
                        </p>
                    </div>
                </div>
            </div>
            
            {/* Status Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl">
                    <div className="flex items-center gap-3 mb-3">
                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center ${
                            registrationStatus.isRegistered ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                        }`}>
                            {registrationStatus.isRegistered ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                        </div>
                        <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Face Status</p>
                            <p className={`text-xs sm:text-sm font-black ${registrationStatus.isRegistered ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {registrationStatus.isRegistered ? 'Registered ✓' : 'Not Yet Registered'}
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                            <Clock size={18} />
                        </div>
                        <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Last Scan</p>
                            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                {registrationStatus.lastScanDate 
                                    ? new Date(registrationStatus.lastScanDate).toLocaleDateString('en-IN')
                                    : 'Never'}
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className="glass-card p-4 sm:p-6 rounded-xl sm:rounded-2xl">
                    <div className="flex items-center gap-3 mb-3">
                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center ${
                            registrationStatus.lastScanStatus === 'Success' 
                                ? 'bg-emerald-500/10 text-emerald-500' 
                                : registrationStatus.lastScanStatus === 'Failed' || registrationStatus.lastScanStatus === 'Duplicate Detected'
                                    ? 'bg-rose-500/10 text-rose-500'
                                    : 'bg-slate-500/10 text-slate-500'
                        }`}>
                            <Activity size={18} />
                        </div>
                        <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Last Result</p>
                            <p className={`text-xs sm:text-sm font-black ${
                                registrationStatus.lastScanStatus === 'Success' 
                                    ? 'text-emerald-600' 
                                    : registrationStatus.lastScanStatus === 'Failed' || registrationStatus.lastScanStatus === 'Duplicate Detected'
                                        ? 'text-rose-600'
                                        : 'text-slate-500'
                            }`}>
                                {registrationStatus.lastScanStatus || 'No Scan Yet'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Warning for duplicate face */}
            {registrationStatus.lastScanStatus === 'Duplicate Detected' && (
                <div className="flex items-start gap-3 p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl">
                    <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold text-rose-700 dark:text-rose-400">Duplicate Face Detected!</p>
                        <p className="text-sm text-rose-600 dark:text-rose-300 mt-1">
                            This face is already registered with another account. Each student can only register their own face. 
                            If you believe this is an error, please contact the admin.
                        </p>
                    </div>
                </div>
            )}

            {/* Camera Section */}
            <div className="relative group">
                <div className="absolute -inset-4 bg-gradient-to-tr from-emerald-500/10 via-transparent to-blue-500/10 rounded-[3rem] sm:rounded-[4rem] blur-2xl opacity-50 group-hover:opacity-100 transition-opacity duration-1000" />
                
                <div className="relative glass-panel rounded-[2rem] sm:rounded-[4rem] border border-white/40 dark:border-white/5 shadow-2xl bg-white/40 dark:bg-white/5 overflow-hidden">
                    <div className="p-2 sm:p-4">
                        <BiometricCapture mode="register" onCapture={handleCapture} />
                    </div>

                    <div className="p-6 sm:p-10 bg-slate-50/50 dark:bg-white/5 border-t border-white/40 dark:border-white/5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8">
                            <div className="space-y-1 sm:space-y-2">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] sm:tracking-[0.2em]">Camera Mode</h4>
                                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide sm:tracking-widest">High Quality</p>
                            </div>
                            <div className="space-y-1 sm:space-y-2">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] sm:tracking-[0.2em]">Security</h4>
                                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide sm:tracking-widest">256-bit Protected</p>
                            </div>
                            <div className="space-y-1 sm:space-y-2 md:text-right">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] sm:tracking-[0.2em]">Privacy</h4>
                                <div className="flex items-center md:justify-end gap-2 text-emerald-500">
                                    <ShieldCheck size={14} strokeWidth={3} />
                                    <span className="text-xs sm:text-sm font-black uppercase tracking-wide sm:tracking-widest">Secure</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Instructions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10 pt-4 text-center">
                <div className="flex flex-col items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] sm:tracking-[0.3em]">Good lighting</p>
                </div>
                <div className="flex flex-col items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_#3b82f6]" />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] sm:tracking-[0.3em]">Face the camera</p>
                </div>
                <div className="flex flex-col items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_8px_#a855f7]" />
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] sm:tracking-[0.3em]">Remove glasses/mask</p>
                </div>
            </div>
        </div>
    );
};

export default FaceRegistration;
