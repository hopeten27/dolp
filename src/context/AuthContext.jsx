import React, { createContext, useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api'; // Import the API client
import { message } from 'antd'; // Import message for Ant Design

// Create the AuthContext
export const AuthContext = createContext();

// Custom hook to use the AuthContext
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// AuthProvider component to wrap the app and provide auth state
export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const response = await api.get('/users/me/');
        const userData = response.data;
        setIsAuthenticated(true);
        setUser({
          id: userData.id,
          username: userData.username,
          role: userData.role,
          first_name: userData.first_name,
          last_name: userData.last_name,
          email: userData.email || null,
          photo: userData.photo || null,
        });
      } catch (error) {
        setIsAuthenticated(false);
        setUser(null);
        if (error.response?.status === 401) {
          navigate('/login');
        }
      } finally {
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, [navigate]);

  const login = (userData) => {
    setInitializing(true);
    setIsAuthenticated(true);
    setUser(userData);
    // Small delay to ensure state is fully updated
    setTimeout(() => {
      setInitializing(false);
    }, 50);
  };

  const logout = async () => {
    // Immediately clear auth state to prevent dashboard flash
    setIsAuthenticated(false);
    setUser(null);
    
    try {
      await api.post('/logout/');
    } catch (error) {
      console.error('Error during logout:', error);
    }
    
    navigate('/login', { replace: true });
  };

  const updateUserPhoto = (newPhoto) => {
    setUser((prevUser) => ({ ...prevUser, photo: newPhoto }));
  };

  const updateUserProfile = (updatedData) => {
    setUser((prevUser) => ({ ...prevUser, ...updatedData }));
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        loading: loading || initializing,
        login,
        logout,
        updateUserPhoto,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};