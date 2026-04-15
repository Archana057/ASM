import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

// Socket server URL (same as API but for WebSocket)
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

export const useSocket = () => {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
};

export const SocketProvider = ({ children }) => {
    const { user, isAuthenticated } = useAuth();
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [connectionError, setConnectionError] = useState(null);
    const eventHandlersRef = useRef(new Map());

    // Connect to socket when user is authenticated
    useEffect(() => {
        if (!isAuthenticated || !user?.token) {
            // Disconnect if not authenticated
            if (socket) {
                socket.disconnect();
                setSocket(null);
                setIsConnected(false);
            }
            return;
        }

        // Create socket connection with auth token
        const newSocket = io(SOCKET_URL, {
            auth: {
                token: user.token
            },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            timeout: 20000
        });

        // Connection event handlers
        newSocket.on('connect', () => {
            console.log('🔌 Socket connected:', newSocket.id);
            setIsConnected(true);
            setConnectionError(null);
        });

        newSocket.on('connected', (data) => {
            console.log('✅ Socket authenticated:', data);
        });

        newSocket.on('disconnect', (reason) => {
            console.log('🔌 Socket disconnected:', reason);
            setIsConnected(false);
        });

        newSocket.on('connect_error', (error) => {
            console.error('Socket connection error:', error.message);
            setConnectionError(error.message);
            setIsConnected(false);
        });

        newSocket.on('reconnect', (attemptNumber) => {
            console.log('🔄 Socket reconnected after', attemptNumber, 'attempts');
            setIsConnected(true);
            setConnectionError(null);
        });

        newSocket.on('reconnect_error', (error) => {
            console.error('Socket reconnection error:', error.message);
        });

        newSocket.on('reconnect_failed', () => {
            console.error('Socket reconnection failed');
            setConnectionError('Failed to reconnect to server');
            toast.error('Connection lost. Please refresh the page.');
        });

        setSocket(newSocket);

        // Cleanup on unmount or user change
        return () => {
            console.log('🔌 Cleaning up socket connection');
            newSocket.disconnect();
            setSocket(null);
            setIsConnected(false);
        };
    }, [isAuthenticated, user?.token]);

    // Join a class room
    const joinClass = useCallback((classId) => {
        if (socket && isConnected) {
            socket.emit('join:class', classId);
            console.log('📚 Joining class room:', classId);
        }
    }, [socket, isConnected]);

    // Leave a class room
    const leaveClass = useCallback((classId) => {
        if (socket && isConnected) {
            socket.emit('leave:class', classId);
            console.log('📚 Leaving class room:', classId);
        }
    }, [socket, isConnected]);

    // Join multiple class rooms at once
    const joinClasses = useCallback((classIds) => {
        if (socket && isConnected && Array.isArray(classIds)) {
            socket.emit('join:classes', classIds);
            console.log('📚 Joining multiple class rooms:', classIds.length);
        }
    }, [socket, isConnected]);

    // Subscribe to a socket event
    const subscribe = useCallback((event, handler) => {
        if (!socket) return () => {};

        // Store handler reference for cleanup
        if (!eventHandlersRef.current.has(event)) {
            eventHandlersRef.current.set(event, new Set());
        }
        eventHandlersRef.current.get(event).add(handler);

        socket.on(event, handler);
        console.log('📡 Subscribed to event:', event);

        // Return unsubscribe function
        return () => {
            socket.off(event, handler);
            eventHandlersRef.current.get(event)?.delete(handler);
            console.log('📡 Unsubscribed from event:', event);
        };
    }, [socket]);

    // Emit a socket event
    const emit = useCallback((event, data) => {
        if (socket && isConnected) {
            socket.emit(event, data);
            console.log('📤 Emitted event:', event);
        } else {
            console.warn('Cannot emit event, socket not connected');
        }
    }, [socket, isConnected]);

    // Context value
    const value = {
        socket,
        isConnected,
        connectionError,
        joinClass,
        leaveClass,
        joinClasses,
        subscribe,
        emit
    };

    return (
        <SocketContext.Provider value={value}>
            {children}
        </SocketContext.Provider>
    );
};

export default SocketContext;
