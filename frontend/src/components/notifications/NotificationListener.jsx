import React, { useEffect, useRef } from 'react';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';
import { Bell, Info, AlertTriangle, CheckCircle, Users, BookOpen } from 'lucide-react';

const NotificationListener = () => {
    const { subscribe } = useSocket();
    const unsubscribesRef = useRef(new Map());

    useEffect(() => {
        // Helper function to show notification toast
        const showNotification = (title, message, type = 'info') => {
            // Determine icon based on type
            let icon = <Bell className="h-5 w-5 text-indigo-500" />;
            if (type === 'Alert' || type === 'error') {
                icon = <AlertTriangle className="h-5 w-5 text-red-500" />;
            } else if (type === 'success' || title.toLowerCase().includes('approved') || title.toLowerCase().includes('added')) {
                icon = <CheckCircle className="h-5 w-5 text-green-500" />;
            } else if (type === 'Info' || type === 'info') {
                icon = <Info className="h-5 w-5 text-blue-500" />;
            } else if (type === 'user_registration') {
                icon = <Users className="h-5 w-5 text-purple-500" />;
            } else if (type === 'marks') {
                icon = <BookOpen className="h-5 w-5 text-orange-500" />;
            }

            // Show custom toast
            toast.custom((t) => (
                <div
                    className={`${
                        t.visible ? 'animate-enter' : 'animate-leave'
                    } max-w-md w-full bg-white dark:bg-gray-800 shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5 border-l-4 ${
                        type === 'Alert' ? 'border-red-500' : 
                        type === 'user_registration' ? 'border-purple-500' :
                        type === 'marks' ? 'border-orange-500' :
                        'border-indigo-500'
                    }`}
                >
                    <div className="flex-1 w-0 p-4">
                        <div className="flex items-start">
                            <div className="flex-shrink-0 pt-0.5">
                                {icon}
                            </div>
                            <div className="ml-3 flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {title}
                                </p>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                    {message}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="flex border-l border-gray-200 dark:border-gray-700">
                        <button
                            onClick={() => toast.dismiss(t.id)}
                            className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none"
                        >
                            Close
                        </button>
                    </div>
                </div>
            ), {
                duration: 5000,
                position: 'top-right'
            });

            // Trigger a custom event for other components to refresh (e.g. Navbar count)
            window.dispatchEvent(new CustomEvent('notification:received', { detail: { title, message, type } }));
        };

        // Only subscribe if not already subscribed
        if (unsubscribesRef.current.size === 0) {
            // Subscribe to new notification events
            const unsub1 = subscribe('notification:new', (data) => {
                console.log('🔔 New Notification Received:', data);
                const { title, message, type } = data;
                showNotification(title, message, type);
            });

            // Subscribe to user registration events
            const unsub2 = subscribe('user:new', (data) => {
                console.log('👤 New User Registration:', data);
                const { name, role } = data;
                showNotification(
                    `New ${role} Registration`,
                    `${name} has joined as ${role}`,
                    'user_registration'
                );
            });

            // Subscribe to marks added events
            const unsub3 = subscribe('marks:added', (data) => {
                console.log('📝 Marks Added:', data);
                const { studentName, subject, obtainedMarks, totalMarks } = data;
                showNotification(
                    'Marks Added',
                    `${studentName} - ${subject}: ${obtainedMarks}/${totalMarks}`,
                    'marks'
                );
            });

            // Subscribe to marks changed events
            const unsub4 = subscribe('marks:changed', (data) => {
                console.log('📝 Marks Changed:', data);
                const { studentName, subject, newMarks, totalMarks } = data;
                showNotification(
                    'Marks Updated',
                    `${studentName} - ${subject}: ${newMarks}/${totalMarks}`,
                    'marks'
                );
            });

            // Subscribe to marks removed events
            const unsub5 = subscribe('marks:removed', (data) => {
                console.log('📝 Marks Removed:', data);
                const { studentName, subject } = data;
                showNotification(
                    'Marks Removed',
                    `${studentName} - ${subject} marks have been removed`,
                    'Alert'
                );
            });

            unsubscribesRef.current.set('notification:new', unsub1);
            unsubscribesRef.current.set('user:new', unsub2);
            unsubscribesRef.current.set('marks:added', unsub3);
            unsubscribesRef.current.set('marks:changed', unsub4);
            unsubscribesRef.current.set('marks:removed', unsub5);
        }

        return () => {
            // Clean up on unmount only
            unsubscribesRef.current.forEach(unsub => unsub?.());
            unsubscribesRef.current.clear();
        };
    }, [subscribe]);

    return null; // This component doesn't render anything visible directly
};

export default NotificationListener;
