import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import NotificationListener from './components/notifications/NotificationListener';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';

import AdminLayout from './layouts/AdminLayout';
import FacultyLayout from './layouts/FacultyLayout';
import StudentLayout from './layouts/StudentLayout';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminClasses from './pages/admin/Classes';
import AdminAttendance from './pages/admin/Attendance';
import AdminReports from './pages/admin/Reports';
import AdminSettings from './pages/admin/Settings';

import FacultyDashboard from './pages/faculty/Dashboard';
import FacultyClasses from './pages/faculty/Classes';
import FacultyAttendance from './pages/faculty/Attendance';
import FacultyMarks from './pages/faculty/Marks';
import FacultyRequests from './pages/faculty/Requests';
import FacultyStudents from './pages/faculty/Students';
import FacultyProfile from './pages/faculty/Profile';
import FacultyReports from './pages/faculty/Reports';
import HODDashboard from './pages/faculty/HODDashboard';

import StudentDashboard from './pages/student/Dashboard';
import StudentAttendance from './pages/student/Attendance';
import StudentMarks from './pages/student/Marks';
import StudentRequests from './pages/student/Requests';
import Notifications from './pages/common/Notifications';
import StudentAlerts from './pages/student/Alerts';
import StudentEnrollment from './pages/student/Enrollment';
import StudentProfile from './pages/student/Profile';
import FaceRegistration from './pages/student/FaceRegistration';
import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <Router>
      <Toaster position="top-right" reverseOrder={false} />
      <NotificationListener />
      <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              
              <Route path="/student" element={
                <ProtectedRoute allowedRoles={['Student']}>
                  <StudentLayout />
                </ProtectedRoute>
              }>
                <Route index element={<StudentDashboard />} />
                <Route path="attendance" element={<StudentAttendance />} />
                <Route path="marks" element={<StudentMarks />} />
                <Route path="enrollment" element={<StudentEnrollment />} />
                <Route path="requests" element={<StudentRequests />} />
                <Route path="profile" element={<StudentProfile />} />
                <Route path="alerts" element={<StudentAlerts />} />
                <Route path="face-registration" element={<FaceRegistration />} />
              </Route>
              
              <Route path="/faculty" element={
                <ProtectedRoute allowedRoles={['Faculty']}>
                  <FacultyLayout />
                </ProtectedRoute>
              }>
                <Route index element={<FacultyDashboard />} />
                <Route path="classes" element={<FacultyClasses />} />
                <Route path="attendance" element={<FacultyAttendance />} />
                <Route path="marks" element={<FacultyMarks />} />
                <Route path="requests" element={<FacultyRequests />} />
                <Route path="students" element={<FacultyStudents />} />
                <Route path="profile" element={<FacultyProfile />} />
                <Route path="reports" element={<FacultyReports />} />
                <Route path="hod" element={<HODDashboard />} />
                <Route path="notifications" element={<Notifications />} />
              </Route>
              
              <Route path="/admin" element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }>
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="classes" element={<AdminClasses />} />
                <Route path="attendance" element={<AdminAttendance />} />
                <Route path="reports" element={<AdminReports />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="notifications" element={<Notifications />} />
              </Route>
        </Routes>
    </Router>
  );
}

export default App;
