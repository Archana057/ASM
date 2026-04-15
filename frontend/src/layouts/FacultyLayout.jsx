import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useSocket } from '../context/SocketContext';
import { LayoutDashboard, Users, BookOpen, Clock, LogOut, Menu, X, Bell, ChevronRight, Activity, FileText, Map, Wifi, WifiOff, User, Download } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { motion, AnimatePresence } from 'framer-motion';

const FacultyLayout = () => {
    const { user, logout } = useAuth();
    const { unreadCount } = useNotifications();
    const { isConnected } = useSocket();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();

    const menuItems = [
        { path: '/faculty', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
        ...(user?.position === 'HOD' ? [{ path: '/faculty/hod', icon: <Map size={18} />, label: 'HOD Dashboard' }] : []),
        { path: '/faculty/classes', icon: <BookOpen size={18} />, label: 'My Lectures' },
        { path: '/faculty/attendance', icon: <Clock size={18} />, label: 'Mark Attendance' },
        { path: '/faculty/marks', icon: <Activity size={18} />, label: 'Student Marks' },
        { path: '/faculty/reports', icon: <Download size={18} />, label: 'Reports & Downloads' },
        { path: '/faculty/requests', icon: <FileText size={18} />, label: 'Leave Applications' },
        { path: '/faculty/profile', icon: <User size={18} />, label: 'My Profile' },
        { path: '/faculty/notifications', icon: <Bell size={18} />, label: 'Notifications' },
        { path: '/faculty/students', icon: <Users size={18} />, label: 'Student Register' }
    ];

    return (
        <div className="min-h-screen min-h-[100dvh] bg-slate-50 dark:bg-slate-950 text-foreground flex flex-col lg:flex-row transition-colors duration-300">
            {/* Mobile Header */}
            <div className="lg:hidden bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 p-4 flex justify-between items-center sticky top-0 z-30 safe-area-top">
                <span className="font-heading font-bold text-lg text-gradient">Faculty Portal</span>
                <div className="flex items-center gap-3">
                    <ThemeToggle />
                    <button 
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
                        className="btn-icon"
                        aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'}
                    >
                        {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            {/* Sidebar */}
            <AnimatePresence mode="wait">
                <aside className={`
                    fixed inset-y-0 left-0 z-40
                    w-[86vw] max-w-[280px] sm:w-[280px] lg:w-64
                    bg-white dark:bg-slate-900 
                    border-r border-slate-200 dark:border-slate-800
                    lg:relative lg:inset-auto
                    lg:m-3 lg:rounded-2xl lg:border lg:h-[calc(100vh-1.5rem)]
                    transform transition-transform duration-300 ease-smooth
                    ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                    flex flex-col overflow-hidden
                    shadow-soft-xl lg:shadow-soft-lg
                `}>
                    {/* Logo - Desktop */}
                    <div className="p-6 hidden lg:block shrink-0 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-soft-md">
                                <Activity size={20} strokeWidth={2} />
                            </div>
                            <div className="flex flex-col">
                                <span className="font-heading font-bold text-lg text-gradient">Faculty</span>
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">Dashboard</span>
                            </div>
                        </div>
                    </div>
                    
                    {/* Navigation */}
                    <nav className="px-3 py-4 space-y-1 flex-1 overflow-y-auto pt-16 lg:pt-4">
                        {menuItems.map((item) => {
                            const isActive = location.pathname === item.path;
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    onClick={() => setIsSidebarOpen(false)}
                                    className={`sidebar-link ${
                                        isActive 
                                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-soft-md font-semibold' 
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    <span className={isActive ? 'text-inherit' : 'text-slate-400 dark:text-slate-500'}>{item.icon}</span>
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Logout Button */}
                    <div className="p-4 mt-auto shrink-0 border-t border-slate-100 dark:border-slate-800 safe-area-bottom">
                        <button 
                            onClick={logout}
                            className="flex items-center justify-center gap-2 px-4 py-3 w-full bg-red-50 dark:bg-red-900/20 hover:bg-red-500 text-red-600 dark:text-red-400 hover:text-white rounded-xl transition-all duration-200 font-medium text-sm group min-h-touch"
                        >
                            <LogOut size={18} className="group-hover:-translate-x-0.5 transition-transform" />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </aside>
            </AnimatePresence>

            {/* Overlay */}
            {isSidebarOpen && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-h-0 lg:h-screen overflow-hidden">
                {/* Desktop Header */}
                <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 hidden lg:flex items-center justify-between px-6 py-4 z-20 shrink-0">
                    <div className="flex items-center gap-3">
                        {/* Connection Status */}
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
                            isConnected 
                                ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' 
                                : 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                        }`}>
                            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                            {isConnected ? 'Live' : 'Offline'}
                            {isConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
                        </div>
                        <ChevronRight size={14} className="text-slate-300 dark:text-slate-600" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {menuItems.find(i => i.path === location.pathname)?.label || 'Dashboard'}
                        </span>
                    </div>
                    <div className="flex items-center gap-4">
                        <ThemeToggle />
                        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                        
                        {/* User Profile */}
                        <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm shadow-soft-sm">
                                {user?.name?.charAt(0) || 'F'}
                            </div>
                            <div className="text-left">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-none">{user?.name || 'Faculty'}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Teaching Staff</p>
                            </div>
                        </div>
                        
                        {/* Notifications */}
                        <Link to="/faculty/notifications" className="btn-icon relative">
                            <Bell size={18} />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 border-2 border-white dark:border-slate-900 rounded-full flex items-center justify-center text-[10px] font-bold text-white">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </Link>
                    </div>
                </header>
                
                {/* Content Area */}
                <div className="flex-1 overflow-y-auto w-full custom-scrollbar bg-slate-50 dark:bg-slate-950">
                    <div className="max-w-[1400px] mx-auto p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
                        <Outlet />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default FacultyLayout;
