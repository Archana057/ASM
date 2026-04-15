import { useEffect, useCallback, useState, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';

/**
 * Hook to subscribe to a single socket event
 * @param {string} event - The event name to subscribe to
 * @param {function} handler - The callback function to handle the event
 * @param {array} deps - Dependencies array (like useEffect)
 */
export const useSocketEvent = (event, handler, deps = []) => {
    const { subscribe, isConnected } = useSocket();

    useEffect(() => {
        if (!isConnected || !event || !handler) return;

        const unsubscribe = subscribe(event, handler);
        return unsubscribe;
    }, [event, isConnected, handler, ...deps]);
};

/**
 * Hook to subscribe to multiple socket events
 * @param {object} eventHandlers - Object with event names as keys and handlers as values
 * @param {array} deps - Dependencies array
 */
export const useSocketEvents = (eventHandlers, deps = []) => {
    const { subscribe, isConnected } = useSocket();

    useEffect(() => {
        if (!isConnected) return;

        const unsubscribes = [];
        
        Object.entries(eventHandlers).forEach(([event, handler]) => {
            if (handler) {
                unsubscribes.push(subscribe(event, handler));
            }
        });

        return () => {
            unsubscribes.forEach(unsub => unsub?.());
        };
    }, [isConnected, ...deps]);
};

/**
 * Hook for real-time notifications with toast display
 * Automatically shows toast notifications for incoming socket notifications
 */
export const useRealtimeNotifications = () => {
    const { subscribe, isConnected } = useSocket();
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        if (!isConnected) return;

        const handleNotification = (data) => {
            console.log('📬 Received notification:', data);
            
            // Add to notifications list
            setNotifications(prev => [data, ...prev].slice(0, 50)); // Keep last 50

            // Show toast based on notification type
            const message = data.message || data.title || 'New notification';
            
            switch (data.notificationType || data.type) {
                case 'success':
                    toast.success(message);
                    break;
                case 'error':
                    toast.error(message);
                    break;
                case 'warning':
                    toast(message, { icon: '⚠️' });
                    break;
                default:
                    toast(message, { icon: '📢' });
            }
        };

        const unsubscribe = subscribe('notification:new', handleNotification);
        return unsubscribe;
    }, [isConnected, subscribe]);

    const clearNotifications = useCallback(() => {
        setNotifications([]);
    }, []);

    return { notifications, clearNotifications };
};

/**
 * Hook for real-time attendance updates
 * Returns the latest attendance update and provides manual refresh capability
 */
export const useRealtimeAttendance = (classIds = []) => {
    const { subscribe, joinClasses, isConnected } = useSocket();
    const [attendanceUpdate, setAttendanceUpdate] = useState(null);
    const [lastUpdate, setLastUpdate] = useState(null);

    // Join class rooms on mount
    useEffect(() => {
        if (isConnected && classIds.length > 0) {
            joinClasses(classIds);
        }
    }, [isConnected, classIds.join(','), joinClasses]);

    // Subscribe to attendance events
    useEffect(() => {
        if (!isConnected) return;

        const handleAttendanceMarked = (data) => {
            console.log('📊 Attendance marked:', data);
            setAttendanceUpdate(data);
            setLastUpdate(new Date());
            
            // Show toast notification
            if (data.studentName) {
                toast.success(`Attendance marked for ${data.studentName}: ${data.status}`);
            }
        };

        const handleAttendanceUpdated = (data) => {
            console.log('📊 Attendance updated:', data);
            setAttendanceUpdate(data);
            setLastUpdate(new Date());
        };

        const handleBulkAttendance = (data) => {
            console.log('📊 Bulk attendance:', data);
            setAttendanceUpdate(data);
            setLastUpdate(new Date());
            
            if (data.count) {
                toast.success(`Attendance marked for ${data.count} students`);
            }
        };

        const unsub1 = subscribe('attendance:marked', handleAttendanceMarked);
        const unsub2 = subscribe('attendance:updated', handleAttendanceUpdated);
        const unsub3 = subscribe('attendance:bulk-updated', handleBulkAttendance);

        return () => {
            unsub1?.();
            unsub2?.();
            unsub3?.();
        };
    }, [isConnected, subscribe]);

    return { attendanceUpdate, lastUpdate };
};

/**
 * Hook for real-time enrollment updates
 */
export const useRealtimeEnrollment = () => {
    const { subscribe, isConnected } = useSocket();
    const [enrollmentUpdate, setEnrollmentUpdate] = useState(null);

    useEffect(() => {
        if (!isConnected) return;

        const handleEnrollmentCreated = (data) => {
            console.log('📚 Enrollment created:', data);
            setEnrollmentUpdate({ ...data, action: 'created' });
            
            if (data.studentName && data.className) {
                toast.success(`${data.studentName} enrolled in ${data.className}`);
            }
        };

        const handleEnrollmentRemoved = (data) => {
            console.log('📚 Enrollment removed:', data);
            setEnrollmentUpdate({ ...data, action: 'removed' });
        };

        const handleNewStudent = (data) => {
            console.log('📚 New student enrolled:', data);
            setEnrollmentUpdate({ ...data, action: 'new-student' });
            toast(`New student enrolled: ${data.studentName}`, { icon: '👋' });
        };

        const unsub1 = subscribe('enrollment:new-student', handleNewStudent);
        const unsub2 = subscribe('enrollment:updated', handleEnrollmentCreated);
        const unsub3 = subscribe('class:student-enrolled', handleEnrollmentCreated);
        const unsub4 = subscribe('class:student-unenrolled', handleEnrollmentRemoved);

        return () => {
            unsub1?.();
            unsub2?.();
            unsub3?.();
            unsub4?.();
        };
    }, [isConnected, subscribe]);

    return { enrollmentUpdate };
};

/**
 * Hook for real-time request status updates (for students)
 */
export const useRealtimeRequests = () => {
    const { subscribe, isConnected } = useSocket();
    const [requestUpdate, setRequestUpdate] = useState(null);

    useEffect(() => {
        if (!isConnected) return;

        const handleRequestStatusChanged = (data) => {
            console.log('📋 Request status changed:', data);
            setRequestUpdate(data);
            
            const status = data.status?.toLowerCase();
            if (status === 'approved') {
                toast.success(`Your ${data.requestType || 'request'} has been approved!`);
            } else if (status === 'rejected') {
                toast.error(`Your ${data.requestType || 'request'} has been rejected`);
            }
        };

        const handleNewRequest = (data) => {
            console.log('📋 New request received:', data);
            setRequestUpdate({ ...data, action: 'new' });
            toast(`New ${data.requestType || 'request'} from ${data.studentName}`, { icon: '📝' });
        };

        const unsub1 = subscribe('request:status-changed', handleRequestStatusChanged);
        const unsub2 = subscribe('request:new', handleNewRequest);

        return () => {
            unsub1?.();
            unsub2?.();
        };
    }, [isConnected, subscribe]);

    return { requestUpdate };
};

/**
 * Hook for real-time class updates
 */
export const useRealtimeClasses = () => {
    const { subscribe, isConnected } = useSocket();
    const [classUpdate, setClassUpdate] = useState(null);

    useEffect(() => {
        if (!isConnected) return;

        const handleClassCreated = (data) => {
            console.log('🏫 Class created:', data);
            setClassUpdate({ ...data, action: 'created' });
            toast.success(`New class available: ${data.className}`);
        };

        const handleClassUpdated = (data) => {
            console.log('🏫 Class updated:', data);
            setClassUpdate({ ...data, action: 'updated' });
        };

        const handleClassDeleted = (data) => {
            console.log('🏫 Class deleted:', data);
            setClassUpdate({ ...data, action: 'deleted' });
            toast(`Class "${data.className}" has been removed`, { icon: '🗑️' });
        };

        const handleClassAssigned = (data) => {
            console.log('🏫 Class assigned:', data);
            setClassUpdate({ ...data, action: 'assigned' });
            toast.success(`You've been assigned to ${data.className}`);
        };

        const handleNewAvailable = (data) => {
            console.log('🏫 New class available:', data);
            setClassUpdate({ ...data, action: 'new-available' });
            toast(`New class available in your department: ${data.className}`, { icon: '📚' });
        };

        const unsub1 = subscribe('class:created', handleClassCreated);
        const unsub2 = subscribe('class:updated', handleClassUpdated);
        const unsub3 = subscribe('class:details-updated', handleClassUpdated);
        const unsub4 = subscribe('class:deleted', handleClassDeleted);
        const unsub5 = subscribe('class:removed', handleClassDeleted);
        const unsub6 = subscribe('class:assigned', handleClassAssigned);
        const unsub7 = subscribe('class:new-available', handleNewAvailable);
        const unsub8 = subscribe('class:new', handleClassCreated);

        return () => {
            unsub1?.(); unsub2?.(); unsub3?.(); unsub4?.();
            unsub5?.(); unsub6?.(); unsub7?.(); unsub8?.();
        };
    }, [isConnected, subscribe]);

    return { classUpdate };
};

/**
 * Hook for real-time user updates (for admin)
 */
export const useRealtimeUsers = () => {
    const { subscribe, isConnected } = useSocket();
    const [userUpdate, setUserUpdate] = useState(null);

    useEffect(() => {
        if (!isConnected) return;

        const handleUserCreated = (data) => {
            console.log('👤 User created:', data);
            setUserUpdate({ ...data, action: 'created' });
            toast.success(`New ${data.role} added: ${data.name}`);
        };

        const handleUserUpdated = (data) => {
            console.log('👤 User updated:', data);
            setUserUpdate({ ...data, action: 'updated' });
        };

        const handleUserDeleted = (data) => {
            console.log('👤 User deleted:', data);
            setUserUpdate({ ...data, action: 'deleted' });
        };

        const unsub1 = subscribe('user:new', handleUserCreated);
        const unsub2 = subscribe('user:updated', handleUserUpdated);
        const unsub3 = subscribe('user:deleted', handleUserDeleted);

        return () => {
            unsub1?.();
            unsub2?.();
            unsub3?.();
        };
    }, [isConnected, subscribe]);

    return { userUpdate };
};

/**
 * Hook for real-time analytics updates (for admin)
 */
export const useRealtimeAnalytics = () => {
    const { subscribe, isConnected } = useSocket();
    const [analyticsUpdate, setAnalyticsUpdate] = useState(null);

    useEffect(() => {
        if (!isConnected) return;

        const handleAnalyticsUpdate = (data) => {
            console.log('📈 Analytics updated:', data);
            setAnalyticsUpdate(data);
        };

        const unsub = subscribe('analytics:updated', handleAnalyticsUpdate);
        return unsub;
    }, [isConnected, subscribe]);

    return { analyticsUpdate };
};

/**
 * Hook for real-time marks updates
 */
export const useRealtimeMarks = () => {
    const { subscribe, isConnected } = useSocket();
    const [marksUpdate, setMarksUpdate] = useState(null);

    useEffect(() => {
        if (!isConnected) return;

        const handleMarksAdded = (data) => {
            console.log('📝 Marks added:', data);
            setMarksUpdate({ ...data, action: 'added' });
            if (data.studentName && data.obtainedMarks) {
                toast.success(`Marks added for ${data.studentName}: ${data.obtainedMarks}/${data.totalMarks}`);
            }
        };

        const handleMarksChanged = (data) => {
            console.log('📝 Marks changed:', data);
            setMarksUpdate({ ...data, action: 'changed' });
            if (data.studentName) {
                toast(`Marks updated for ${data.studentName}: ${data.newMarks}/${data.totalMarks}`, { icon: '✏️' });
            }
        };

        const handleMarksRemoved = (data) => {
            console.log('📝 Marks removed:', data);
            setMarksUpdate({ ...data, action: 'removed' });
            if (data.studentName) {
                toast(`Marks removed for ${data.studentName}`, { icon: '🗑️' });
            }
        };

        const handleClassMarksUpdated = (data) => {
            console.log('📊 Class marks updated:', data);
            setMarksUpdate({ ...data, action: 'class-updated' });
        };

        const unsub1 = subscribe('marks:added', handleMarksAdded);
        const unsub2 = subscribe('marks:changed', handleMarksChanged);
        const unsub3 = subscribe('marks:removed', handleMarksRemoved);
        const unsub4 = subscribe('marks:class-updated', handleClassMarksUpdated);

        return () => {
            unsub1?.();
            unsub2?.();
            unsub3?.();
            unsub4?.();
        };
    }, [isConnected, subscribe]);

    return { marksUpdate };
};

/**
 * Generic hook to trigger data refetch when socket update occurs
 * @param {function} fetchFunction - The function to call to refetch data
 * @param {any} updateTrigger - The socket update state to watch
 * @param {number} debounceMs - Debounce time in milliseconds (default: 500)
 */
export const useRefetchOnUpdate = (fetchFunction, updateTrigger, debounceMs = 500) => {
    const timeoutRef = useRef(null);
    const lastTriggerRef = useRef(null);

    useEffect(() => {
        if (!updateTrigger || updateTrigger === lastTriggerRef.current) return;
        lastTriggerRef.current = updateTrigger;

        // Clear existing timeout
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        // Debounce the refetch
        timeoutRef.current = setTimeout(() => {
            console.log('🔄 Refetching data due to socket update');
            fetchFunction();
        }, debounceMs);

        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [updateTrigger, fetchFunction, debounceMs]);
};
