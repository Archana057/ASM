import axios from 'axios';

const api = axios.create({
    baseURL: '/api', // use Vite proxy
    withCredentials: true, // important for sending cookies
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add an interceptor to handle token expiry or errors globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            // Token expired or invalid
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;
