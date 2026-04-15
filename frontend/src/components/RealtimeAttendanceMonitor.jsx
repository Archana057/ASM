/**
 * Real-time Attendance Update Component
 * Displays live attendance updates and fraud alerts using WebSocket
 */
import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, XCircle, TrendingUp } from 'lucide-react';
import useWebSocket from '../hooks/useWebSocket';
import toast from 'react-hot-toast';

const RealtimeAttendanceMonitor = ({ token, userRole, classId }) => {
  const { isConnected, on, off, joinRoom } = useWebSocket(token, userRole);
  const [liveStats, setLiveStats] = useState({
    totalPresent: 0,
    totalAbsent: 0,
    totalLate: 0,
    totalFraudDetected: 0
  });
  const [recentEvents, setRecentEvents] = useState([]);
  const [fraudAlerts, setFraudAlerts] = useState([]);

  useEffect(() => {
    if (!isConnected) return;

    // Join appropriate room based on role
    if (userRole === 'Admin') {
      joinRoom('admin-dashboard');
      joinRoom('reports-live');
    } else if (userRole === 'Faculty') {
      joinRoom('faculty-dashboard');
    }

    // Listen for attendance marked events
    on('attendance:marked', (event) => {
      console.log('📍 Attendance marked:', event);

      // Update live stats
      setLiveStats(prev => ({
        ...prev,
        [event.data.status === 'Present' ? 'totalPresent' : 
         event.data.status === 'Late' ? 'totalLate' : 'totalAbsent']: 
        prev[event.data.status === 'Present' ? 'totalPresent' : 
            event.data.status === 'Late' ? 'totalLate' : 'totalAbsent'] + 1
      }));

      // Add to recent events
      setRecentEvents(prev => [
        {
          id: Date.now(),
          type: 'attendance',
          data: event.data,
          timestamp: event.timestamp
        },
        ...prev.slice(0, 9)
      ]);

      // Show toast notification
      toast.success(`${event.data.status} marked`, { position: 'bottom-right' });
    });

    // Listen for fraud alerts
    on('face:fraud-alert', (event) => {
      console.log('🚨 Fraud Alert:', event);

      setFraudAlerts(prev => [
        {
          id: Date.now(),
          studentId: event.data.studentId,
          severity: event.severity || 'high',
          ...event.data
        },
        ...prev.slice(0, 4)
      ]);

      setLiveStats(prev => ({
        ...prev,
        totalFraudDetected: prev.totalFraudDetected + 1
      }));

      // Show critical toast
      toast.error('🚨 Fraud attempt detected!', { 
        position: 'top-center',
        duration: 5000
      });
    });

    // Listen for attendance count updates
    on('stats:attendance-count', (event) => {
      console.log('📊 Stats Update:', event);
      setLiveStats(event.data);
    });

    return () => {
      off('attendance:marked');
      off('face:fraud-alert');
      off('stats:attendance-count');
    };
  }, [isConnected, on, off, userRole, joinRoom]);

  return (
    <div className="w-full space-y-4">
      {/* Connection Status */}
      <div className={`p-3 rounded-lg flex items-center gap-2 ${
        isConnected 
          ? 'bg-green-50 text-green-700 border border-green-200' 
          : 'bg-red-50 text-red-700 border border-red-200'
      }`}>
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
        <span className="text-sm font-medium">
          {isConnected ? 'Real-time updates active' : 'Connecting to real-time server...'}
        </span>
      </div>

      {/* Live Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          icon={CheckCircle}
          label="Present"
          count={liveStats.totalPresent}
          color="text-green-600"
          bgColor="bg-green-50"
        />
        <StatCard
          icon={XCircle}
          label="Absent"
          count={liveStats.totalAbsent}
          color="text-red-600"
          bgColor="bg-red-50"
        />
        <StatCard
          icon={TrendingUp}
          label="Late"
          count={liveStats.totalLate}
          color="text-yellow-600"
          bgColor="bg-yellow-50"
        />
        <StatCard
          icon={AlertCircle}
          label="Fraud Alerts"
          count={liveStats.totalFraudDetected}
          color="text-orange-600"
          bgColor="bg-orange-50"
        />
      </div>

      {/* Fraud Alerts Section */}
      {fraudAlerts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-900 font-semibold mb-3 flex items-center gap-2">
            <AlertCircle size={18} />
            Recent Fraud Alerts
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {fraudAlerts.map(alert => (
              <div
                key={alert.id}
                className="bg-white border-l-4 border-red-500 p-3 rounded text-sm"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-gray-900">
                      Student ID: {alert.studentId}
                    </p>
                    <p className="text-gray-600 text-xs">
                      Match Score: {(alert.matchScore || 0).toFixed(4)}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${
                    alert.severity === 'high' 
                      ? 'bg-red-100 text-red-700' 
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {alert.severity?.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Events */}
      {recentEvents.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Recent Updates</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {recentEvents.map(event => (
              <div
                key={event.id}
                className={`p-3 rounded text-sm flex justify-between items-center ${
                  event.data.status === 'Present'
                    ? 'bg-green-50'
                    : event.data.status === 'Late'
                    ? 'bg-yellow-50'
                    : 'bg-red-50'
                }`}
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {event.data.status} - {event.data.subjectId}
                  </p>
                  <p className="text-gray-600 text-xs">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <span className={`text-xs font-semibold ${
                  event.data.status === 'Present'
                    ? 'text-green-700'
                    : event.data.status === 'Late'
                    ? 'text-yellow-700'
                    : 'text-red-700'
                }`}>
                  {event.data.method.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Stat Card Component
 */
const StatCard = ({ icon: Icon, label, count, color, bgColor }) => {
  return (
    <div className={`${bgColor} rounded-lg p-4 border border-gray-200`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{label}</p>
          <p className={`text-2xl font-bold ${color}`}>{count}</p>
        </div>
        <Icon size={28} className={`${color} opacity-20`} />
      </div>
    </div>
  );
};

export default RealtimeAttendanceMonitor;
