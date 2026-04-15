import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const HeatmapCalendar = () => {
  const { user } = useAuth();
  const [attendanceData, setAttendanceData] = useState([]);
  const [monthlyStreak, setMonthlyStreak] = useState(0);
  const [currentMonth, setCurrentMonth] = useState('');
  
  useEffect(() => {
    const fetchAttendanceForHeatmap = async () => {
      try {
        const { data } = await api.get('/attendance/student');
        
        const today = new Date();
        const currentDay = today.getDate();
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        
        // Set month name
        setCurrentMonth(today.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }));
        
        // Create map of dates to attendance status
        const attendanceMap = {};
        let streak = 0;
        
        (data || []).forEach(record => {
          const recordDate = new Date(record.date);
          // Only count current month records
          if (recordDate.getMonth() === today.getMonth() && recordDate.getFullYear() === today.getFullYear()) {
            const date = recordDate.getDate();
            if (!attendanceMap[date]) {
              attendanceMap[date] = { present: 0, absent: 0, total: 0 };
            }
            attendanceMap[date].total++;
            if (record.status === 'Present') {
              attendanceMap[date].present++;
            } else if (record.status === 'Absent') {
              attendanceMap[date].absent++;
            }
          }
        });
        
        // Calculate monthly streak (consecutive present days from start of month)
        for (let day = 1; day <= currentDay; day++) {
          const dayData = attendanceMap[day];
          if (dayData && dayData.present > 0 && dayData.absent === 0) {
            streak++;
          } else if (dayData && dayData.absent > 0) {
            streak = 0; // Reset streak on absent day
          }
        }
        setMonthlyStreak(Math.min(streak, 30)); // Cap at 30 days
        
        // Generate heatmap data with proper status
        const heatmapData = Array.from({ length: 35 }, (_, i) => {
          const dayNum = i + 1;
          if (dayNum > daysInMonth) {
            return { day: dayNum, status: 'outside', isToday: false };
          }
          
          const isToday = dayNum === currentDay;
          const attendance = attendanceMap[dayNum];
          
          if (!attendance || attendance.total === 0) {
            return { day: dayNum, status: 'no-class', isToday };
          }
          
          // If any absent, mark as absent (red)
          if (attendance.absent > 0) {
            return { day: dayNum, status: 'absent', isToday };
          }
          
          // All present (green)
          if (attendance.present === attendance.total) {
            return { day: dayNum, status: 'present', isToday };
          }
          
          return { day: dayNum, status: 'partial', isToday };
        });
        
        setAttendanceData(heatmapData);
      } catch (error) {
        console.error('Error fetching heatmap data:', error);
        const today = new Date();
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        setCurrentMonth(today.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }));
        setAttendanceData(Array.from({ length: 35 }, (_, i) => ({
          day: i + 1,
          status: i + 1 > daysInMonth ? 'outside' : 'no-class',
          isToday: i + 1 === today.getDate()
        })));
      }
    };
    
    fetchAttendanceForHeatmap();
  }, [user]);

  const data = attendanceData.length > 0 ? attendanceData : Array.from({ length: 35 }, (_, i) => ({
    day: i + 1,
    status: 'no-class',
    isToday: false
  }));

  const getStatusColor = (status, isToday) => {
    const todayRing = isToday ? 'ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-slate-900' : '';
    switch (status) {
      case 'outside': return 'bg-transparent';
      case 'present': return `bg-emerald-500 dark:bg-emerald-600 text-white ${todayRing}`;
      case 'absent': return `bg-rose-500 dark:bg-rose-600 text-white ${todayRing}`;
      case 'partial': return `bg-amber-400 dark:bg-amber-500 text-white ${todayRing}`;
      case 'no-class': 
      default: return `bg-slate-100 dark:bg-slate-800 text-slate-400 ${todayRing}`;
    }
  };

  const getStatusTooltip = (status) => {
    switch (status) {
      case 'present': return 'Present - All classes attended';
      case 'absent': return 'Absent - Missed class(es)';
      case 'partial': return 'Partial attendance';
      case 'no-class': return 'No classes scheduled';
      default: return '';
    }
  };

  // Render streak flames (5 fire symbols)
  const renderStreakFlames = () => {
    const maxFlames = 5;
    const activeFlames = Math.ceil((monthlyStreak / 30) * maxFlames);
    
    return (
      <div className="flex items-center gap-0.5">
        {Array.from({ length: maxFlames }, (_, i) => (
          <Flame
            key={i}
            size={14}
            className={`${i < activeFlames 
              ? 'text-orange-500 fill-orange-500 drop-shadow-[0_0_4px_rgba(249,115,22,0.6)]' 
              : 'text-slate-300 dark:text-slate-600'
            } transition-colors duration-300`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Month Name & Streak Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <p className="text-xs font-bold text-slate-800 dark:text-white">{currentMonth}</p>
          <p className="text-[9px] text-slate-400 font-medium">Monthly Attendance</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            {renderStreakFlames()}
            <span className="text-xs font-black text-orange-600 dark:text-orange-400">{monthlyStreak}</span>
          </div>
          <p className="text-[8px] text-slate-400 font-medium uppercase tracking-wider">Day Streak</p>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={`${d}-${i}`} className="text-[9px] font-bold text-slate-400 text-center mb-1">{d}</div>
        ))}
        {data.map((d, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: i * 0.01 }}
            className={`h-7 w-7 rounded-lg ${getStatusColor(d.status, d.isToday)} flex items-center justify-center text-[9px] font-bold cursor-default transition-all hover:scale-110`}
            title={getStatusTooltip(d.status)}
          >
            {d.status !== 'outside' && d.day <= 31 ? d.day : ''}
          </motion.div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-3 pt-2 border-t border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 rounded bg-emerald-500"></div>
          <span className="text-[8px] text-slate-400 font-medium">Present</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 rounded bg-rose-500"></div>
          <span className="text-[8px] text-slate-400 font-medium">Absent</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 rounded bg-slate-200 dark:bg-slate-700"></div>
          <span className="text-[8px] text-slate-400 font-medium">No Class</span>
        </div>
      </div>
    </div>
  );
};

export default HeatmapCalendar;
