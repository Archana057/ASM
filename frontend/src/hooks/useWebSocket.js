/**
 * Custom Hook for Real-time WebSocket Communication
 * Manages Socket.IO connections and real-time data updates
 */
import { useEffect, useRef, useCallback, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const useWebSocket = (token, userRole) => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [events, setEvents] = useState({});
  const listenersRef = useRef({});

  useEffect(() => {
    if (!token) return;

    // Initialize socket connection
    socketRef.current = io(SOCKET_URL, {
      auth: {
        token
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    // Connection event
    socketRef.current.on('connect', () => {
      console.log('✅ WebSocket connected');
      setIsConnected(true);
    });

    // Disconnection event
    socketRef.current.on('disconnect', (reason) => {
      console.log('❌ WebSocket disconnected:', reason);
      setIsConnected(false);
    });

    // Connection error
    socketRef.current.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error);
    });

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [token]);

  /**
   * Subscribe to a specific event
   */
  const on = useCallback((eventName, callback) => {
    if (!socketRef.current) return;

    if (!listenersRef.current[eventName]) {
      listenersRef.current[eventName] = [];
    }

    listenersRef.current[eventName].push(callback);

    // Listen to the event on the socket
    socketRef.current.on(eventName, (data) => {
      setEvents(prev => ({
        ...prev,
        [eventName]: data
      }));
      callback(data);
    });
  }, []);

  /**
   * Unsubscribe from an event
   */
  const off = useCallback((eventName) => {
    if (!socketRef.current) return;
    socketRef.current.off(eventName);
    if (listenersRef.current[eventName]) {
      delete listenersRef.current[eventName];
    }
  }, []);

  /**
   * Join a specific room
   */
  const joinRoom = useCallback((roomName) => {
    if (!socketRef.current) return;
    socketRef.current.emit('join:room', { room: roomName });
    console.log(`📍 Joined room: ${roomName}`);
  }, []);

  /**
   * Leave a room
   */
  const leaveRoom = useCallback((roomName) => {
    if (!socketRef.current) return;
    socketRef.current.emit('leave:room', { room: roomName });
    console.log(`📍 Left room: ${roomName}`);
  }, []);

  /**
   * Emit a custom event
   */
  const emit = useCallback((eventName, data) => {
    if (!socketRef.current) return;
    socketRef.current.emit(eventName, data);
  }, []);

  return {
    isConnected,
    on,
    off,
    joinRoom,
    leaveRoom,
    emit,
    events,
    socket: socketRef.current
  };
};

export default useWebSocket;
