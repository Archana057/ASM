import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor for adding the JWT token to headers
api.interceptors.request.use(
    (config) => {
        try {
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                if (user && user.token) {
                    config.headers.Authorization = `Bearer ${user.token}`;
                }
            }
        } catch (error) {
            console.error('Error parsing stored user data:', error);
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for handling common errors
api.interceptors.response.use(
    (response) => {
        // Validate response data structure
        if (response.data === null || response.data === undefined) {
            console.warn('[API Warning] Received null/undefined response data');
        }
        return response;
    },
    (error) => {
        if (error.response) {
            // Handle 401 Unauthorized (token expired or invalid)
            if (error.response.status === 401) {
                localStorage.removeItem('user');
                if (window.location.pathname !== '/login') {
                    window.location.href = '/login';
                }
            }
            
            // Log error for debugging but reject to handle in components
            console.error(`[API Error] ${error.response.status}: ${error.response.data?.message || error.message}`);
        } else if (error.request) {
            console.error(`[Network Error]: No response received - ${error.message}`);
        } else {
            console.error(`[Error]: ${error.message}`);
        }
        return Promise.reject(error);
    }
);
// Standardized API Helpers for Task 2 Overhaul
export const classAPI = {
    create: (data) => api.post('/classes', data),
    getAll: (params) => api.get('/classes', { params }),
    getByFaculty: (id) => api.get(`/classes/faculty/${id}`),
    getByDepartment: (dept) => api.get(`/classes/department/${dept}`),
    update: (id, data) => api.put(`/classes/${id}`, data),
    delete: (id) => api.delete(`/classes/${id}`)
};

export const enrollAPI = {
    enroll: (data) => api.post('/enroll', data),
    getStudentEnrollments: (id) => api.get(`/enroll/student/${id}`),
    getClassEnrollments: (id) => api.get(`/enroll/class/${id}`)
};

export const attendanceAPI = {
    mark: (data) => api.post('/attendance/mark', data),
    markBulk: (data) => api.post('/attendance', data),
    getByClass: (id, params) => api.get(`/attendance/class/${id}`, { params }),
    getAll: () => api.get('/attendance'),
    getStudentAttendance: () => api.get('/attendance/student'),
    update: (id, data) => api.put(`/attendance/${id}`, data),
    delete: (id) => api.delete(`/attendance/${id}`),
    getAnalytics: () => api.get('/attendance/analytics')
};

export const reportAPI = {
    getClassReport: (id) => api.get(`/reports/class/${id}`),
    getDepartmentReport: (dept) => api.get(`/reports/department/${dept}`),
    getOverall: () => api.get('/reports/attendance'),
    getEnrollments: () => api.get('/reports/enrollments'),
    getRequests: () => api.get('/reports/requests'),
    getStudentReport: (id, format = 'json') => api.get(`/reports/student/${id}`, { 
        params: { format },
        responseType: format !== 'json' ? 'blob' : 'json'
    }),
    getInstitutionStats: () => api.get('/analytics/institution'),
    generate: (type, params) => api.post('/reports/generate', { type, ...params }, { responseType: 'blob' }),
    downloadClassReport: (id, format = 'pdf') => api.get(`/reports/class/${id}/download`, {
        params: { format },
        responseType: 'blob'
    }),
    downloadInstitutionReport: (format = 'pdf') => api.get('/reports/institution/download', {
        params: { format },
        responseType: 'blob'
    })
};

// Add comprehensive data validation helper
export const validateResponseData = (data, expectedType = 'object') => {
    if (data === null || data === undefined) {
        console.warn('[Validation] Response data is null/undefined');
        return expectedType === 'array' ? [] : {};
    }
    if (expectedType === 'array' && !Array.isArray(data)) {
        console.warn('[Validation] Expected array but received:', typeof data);
        return Array.isArray(data) ? data : [];
    }
    return data;
};

export const analyticsAPI = {
    getStudentAnalytics: (id) => api.get(`/analytics/student/${id || ''}`),
    getFacultyAnalytics: () => api.get('/analytics/faculty'),
    getClassAnalytics: (id) => api.get(`/analytics/class/${id}`),
    getInstitutionAnalytics: () => api.get('/analytics/institution')
};

export const notificationAPI = {
    getAll: () => api.get('/notifications'),
    markRead: (id) => api.put(`/notifications/${id}/read`),
    markAllRead: () => api.put('/notifications/read-all')
};

export const biometricAPI = {
    registerFace: (data) => api.post('/biometric/face/register', data),
    verifyFace: (data) => api.post('/biometric/face/verify', data),
    getStatus: () => api.get('/biometric/status')
};

export const marksAPI = {
    saveBulk: (data) => api.post('/marks/bulk', data),
    getByClass: (classId) => api.get(`/marks/class/${classId}`),
    getByStudent: (studentId) => api.get(`/marks/student/${studentId}`),
    update: (id, data) => api.put(`/marks/${id}`, data)
};

export const requestAPI = {
    getAll: () => api.get('/requests'),
    create: (data) => api.post('/requests', data),
    getById: (id) => api.get(`/requests/${id}`),
    review: (id, data) => api.put(`/requests/${id}`, data)
};

export const userAPI = {
    updateProfile: (id, data) => api.put(`/users/${id}`, data),
    getAll: () => api.get('/users'),
    getById: (id) => api.get(`/users/${id}`)
};

export const settingsAPI = {
    get: () => api.get('/settings'),
    getDepartments: () => api.get('/settings/departments'),
    update: (data) => api.put('/settings', data)
};

export default api;

