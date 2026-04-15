import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Normalize user data to ensure consistent _id and id properties
    const normalizeUser = (userData) => {
        if (!userData) return null;
        const normalized = { ...userData };
        // Ensure both _id and id are set to the same value
        const userId = userData._id || userData.id;
        if (userId) {
            normalized._id = userId;
            normalized.id = userId;
        }
        return normalized;
    };

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const storedUser = localStorage.getItem('user');
                if (storedUser) {
                    try {
                        const parsedUser = normalizeUser(JSON.parse(storedUser));
                        if (parsedUser) {
                            setUser(parsedUser);
                            
                            // Verify token with backend (only if we have a token)
                            if (parsedUser?.token) {
                                try {
                                    const response = await api.get('/auth/profile');
                                    const updatedUser = normalizeUser({ ...parsedUser, ...response.data });
                                    setUser(updatedUser);
                                    localStorage.setItem('user', JSON.stringify(updatedUser));
                                } catch (apiError) {
                                    console.error('Backend auth verification failed:', apiError);
                                    // Keep the local user data if backend is unavailable
                                }
                            }
                        }
                    } catch (parseError) {
                        console.error('Failed to parse stored user:', parseError);
                        localStorage.removeItem('user');
                        setUser(null);
                    }
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };
        checkAuth();
    }, []);

    const login = async (email, password) => {
        const response = await api.post('/auth/login', { email, password });
        const userData = normalizeUser(response.data);
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
        return userData;
    };

    const register = async (userData) => {
        const response = await api.post('/auth/register', userData);
        const data = normalizeUser(response.data);
        setUser(data);
        localStorage.setItem('user', JSON.stringify(data));
        return data;
    };

    const logout = () => {
        localStorage.removeItem('user');
        setUser(null);
        window.location.href = '/login';
    };

    const updateProfile = async (profileData) => {
        const response = await api.put('/auth/profile', profileData);
        const updatedUser = normalizeUser({ ...user, ...response.data });
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        return updatedUser;
    };

    // Show loading spinner while checking authentication
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <AuthContext.Provider value={{ 
            user, 
            setUser,
            login, 
            register, 
            logout, 
            loading, 
            updateProfile,
            isAuthenticated: !!user 
        }}>
            {children}
        </AuthContext.Provider>
    );
};
