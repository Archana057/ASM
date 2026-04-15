import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Scan, ShieldCheck, XCircle, Camera, Activity, AlertTriangle } from 'lucide-react';
import Webcam from 'react-webcam';
import * as faceapi from '@vladmandic/face-api';
import toast from 'react-hot-toast';

const MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';

const BiometricCapture = ({ onCapture, mode = 'scan', onClose, isOpen }) => {
    const webcamRef = useRef(null);
    const [initializing, setInitializing] = useState(true);
    const [isDetecting, setIsDetecting] = useState(false);
    const [scanProgress, setScanProgress] = useState(0);
    const [errorMessage, setErrorMessage] = useState('');

    const loadModels = async () => {
        try {
            const toastId = toast.loading('Loading face detection...');
            await Promise.all([
                faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
            ]);
            toast.success('Camera ready!', { id: toastId });
            setInitializing(false);
        } catch (err) {
            console.error("Failed to load models", err);
            toast.error("Unable to load camera. Please check your internet connection.");
        }
    };

    useEffect(() => {
        loadModels();
    }, []);

    const captureAndDetect = useCallback(async () => {
        if (initializing || !webcamRef.current) return;
        
        setIsDetecting(true);
        setScanProgress(0);
        setErrorMessage('');

        try {
            const progressInterval = setInterval(() => {
                setScanProgress(prev => (prev < 90 ? prev + 10 : prev));
            }, 200);

            const imageSrc = webcamRef.current.getScreenshot();
            if (!imageSrc) {
                throw new Error("Could not capture image from camera");
            }

            const img = new Image();
            img.src = imageSrc;
            
            await new Promise((resolve) => {
                img.onload = resolve;
            });

            const detections = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();

            clearInterval(progressInterval);
            
            if (detections) {
                setScanProgress(100);
                toast.success('Face detected successfully!');
                if (onCapture) {
                    onCapture(Array.from(detections.descriptor));
                }
            } else {
                setScanProgress(0);
                setErrorMessage('No face detected. Please look directly at the camera.');
                toast.error('No face detected. Please try again.');
            }
        } catch (error) {
            console.error(error);
            setErrorMessage('Something went wrong. Please try again.');
            toast.error('Scan failed. Please try again.');
            setScanProgress(0);
        } finally {
            setIsDetecting(false);
        }
    }, [initializing, onCapture]);

    return (
        <div className="flex flex-col items-center justify-center p-4 xs:p-6 sm:p-8 lg:p-10 glass-panel rounded-xl sm:rounded-2xl lg:rounded-[2.5rem] border border-white/40 dark:border-white/5 shadow-2xl overflow-hidden relative group w-full max-w-2xl mx-auto">
            <div className="absolute top-0 right-0 w-24 sm:w-40 h-24 sm:h-40 bg-emerald-500/10 blur-[60px] sm:blur-[80px] rounded-full -mr-12 sm:-mr-20 -mt-12 sm:-mt-20 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-24 sm:w-40 h-24 sm:h-40 bg-blue-500/10 blur-[60px] sm:blur-[80px] rounded-full -ml-12 sm:-ml-20 -mb-12 sm:-mb-20 pointer-events-none" />
            
            {/* Header */}
            <div className="relative z-10 w-full mb-4 sm:mb-6 flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <h2 className="text-lg xs:text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                        {mode === 'register' ? 'Face' : 'Face'} <span className="premium-gradient-text">Scanner</span>
                    </h2>
                    <div className="flex items-center space-x-2 mt-1 sm:mt-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${initializing ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
                        <p className="text-[8px] xs:text-[9px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest text-slate-400 truncate">
                            {initializing ? 'Starting camera...' : 'Camera Ready'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="w-9 h-9 sm:w-12 sm:h-12 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg sm:rounded-xl flex items-center justify-center border border-emerald-500/20 shadow-lg shadow-emerald-500/10">
                        <Scan size={18} className="sm:w-6 sm:h-6" strokeWidth={2.5} />
                    </div>
                    {onClose && (
                        <button 
                            onClick={onClose}
                            className="p-2 sm:p-3 text-slate-400 hover:text-rose-500 transition-colors flex items-center justify-center"
                            aria-label="Close"
                        >
                            <XCircle size={20} className="sm:w-6 sm:h-6" />
                        </button>
                    )}
                </div>
            </div>
            
            {/* Webcam Container */}
            <div className="relative w-full aspect-[4/3] rounded-lg sm:rounded-xl lg:rounded-2xl overflow-hidden bg-slate-950 shadow-2xl border-2 border-white/20 dark:border-white/5 group-hover:border-emerald-500/50 transition-all duration-700">
                <AnimatePresence>
                    {initializing && (
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 flex items-center justify-center bg-slate-950/90 z-20 backdrop-blur-2xl"
                        >
                            <div className="flex flex-col items-center">
                                <motion.div 
                                    animate={{ 
                                        rotate: 360,
                                        scale: [1, 1.1, 1],
                                    }}
                                    transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                                    className="w-10 h-10 sm:w-14 sm:h-14 border-4 border-emerald-500 border-t-transparent rounded-full mb-3 sm:mb-5"
                                />
                                <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-widest text-emerald-500 animate-pulse">Loading Camera...</span>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{ facingMode: "user" }}
                    className="w-full h-full object-cover transform -scale-x-100 opacity-80"
                />

                {/* Scanning Animation */}
                {!initializing && isDetecting && scanProgress < 100 && (
                    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                        <motion.div 
                            initial={{ top: '-10%' }}
                            animate={{ top: '110%' }}
                            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                            className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_30px_rgba(16,185,129,1)]"
                        />
                        <div className="absolute inset-0 bg-emerald-500/10 backdrop-brightness-110" />
                    </div>
                )}

                {/* Corner Markers */}
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-5 lg:p-6">
                    <div className="flex justify-between items-start">
                        <div className="w-5 h-5 sm:w-7 sm:h-7 border-t-2 sm:border-t-3 border-l-2 sm:border-l-3 border-emerald-500 rounded-tl-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                        <div className="w-5 h-5 sm:w-7 sm:h-7 border-t-2 sm:border-t-3 border-r-2 sm:border-r-3 border-emerald-500 rounded-tr-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                    </div>
                    
                    <div className="flex flex-col items-center space-y-2 sm:space-y-3">
                        {!initializing && (
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-900/50 backdrop-blur-xl border border-emerald-500/30 rounded-lg sm:rounded-xl flex items-center space-x-2 sm:space-x-3 shadow-xl"
                            >
                                <div className={`w-2 h-2 ${isDetecting ? 'bg-amber-500' : 'bg-emerald-500'} rounded-full animate-pulse`} />
                                <span className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${isDetecting ? 'text-amber-400' : 'text-emerald-400'}`}>
                                    {isDetecting ? 'Scanning...' : 'Ready'}
                                </span>
                            </motion.div>
                        )}
                    </div>

                    <div className="flex justify-between items-end">
                        <div className="w-5 h-5 sm:w-7 sm:h-7 border-b-2 sm:border-b-3 border-l-2 sm:border-l-3 border-emerald-500 rounded-bl-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                        <div className="w-5 h-5 sm:w-7 sm:h-7 border-b-2 sm:border-b-3 border-r-2 sm:border-r-3 border-emerald-500 rounded-br-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                    </div>
                </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
                <div className="w-full mt-4 flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errorMessage}</p>
                </div>
            )}
            
            {/* Progress Section */}
            <div className="w-full mt-4 sm:mt-6 space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between px-1">
                    <div className="flex items-center space-x-2 sm:space-x-3">
                        <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/5 text-slate-500 group-hover:text-emerald-500 transition-colors">
                            <Camera size={16} className="sm:w-5 sm:h-5" strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white">Camera Quality</p>
                            <p className="text-[8px] sm:text-[9px] text-slate-400 font-medium uppercase tracking-wider mt-0.5">High Resolution</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <span className="text-lg sm:text-xl font-black text-emerald-500 tabular-nums">{scanProgress}%</span>
                    </div>
                </div>

                <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden p-[2px] border border-white/40 dark:border-white/5">
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${scanProgress}%` }}
                        className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.4)]"
                    />
                </div>
            </div>
            
            {/* Action Button */}
            <div className="mt-4 sm:mt-6 w-full">
                <button 
                    onClick={captureAndDetect}
                    disabled={initializing || isDetecting}
                    className="w-full py-3 sm:py-4 bg-slate-900 dark:bg-white dark:text-slate-950 text-white rounded-lg sm:rounded-xl font-bold text-[10px] sm:text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 sm:gap-3 group/btn overflow-hidden relative cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-[1.02] active:scale-95"
                >
                    <div className="absolute inset-0 bg-gradient-to-tr from-emerald-600 to-teal-600 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500" />
                    <span className="relative z-10 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 group-hover/btn:rotate-12 transition-transform" strokeWidth={3} />
                        <span>{mode === 'register' ? 'Register My Face' : 'Scan My Face'}</span>
                    </span>
                </button>
            </div>

            <p className="mt-4 sm:mt-6 text-[8px] sm:text-[9px] font-medium text-slate-400 uppercase tracking-wider text-center">
                Your face data is securely stored
            </p>
        </div>
    );
};

export default BiometricCapture;
