import React, { useContext, useEffect, useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import Profile from '../components/profile/Profile';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { Box, CircularProgress } from '@mui/material';
import { AuthContext } from '../context/AuthContext';
import { useSidebar } from '../context/SidebarContext';
import api from '../api';

import { useTheme } from '../context/ThemeContext';

const ProfilePage = ({ onViewDetailsFromSidebar }) => {
  const { user } = useContext(AuthContext);
  const { collapsed } = useSidebar();
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/users/me/');
        console.log('API response data:', response.data);

        if (response.data) {
          setUserData(response.data);
        } else {
          setUserData(user);
          console.log('Using auth context data instead');
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        setUserData(user);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user]);

  return (
    <Box sx={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      overflow: 'hidden',
      backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
      color: isDarkMode ? '#ffffff' : '#000000',
    }}>
      <Sidebar onViewDetails={(incidentId) => onViewDetailsFromSidebar(incidentId)} />
      <Box sx={{
        flexGrow: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'auto',
        marginLeft: collapsed ? '80px' : '280px',
        transition: 'margin-left 0.3s',
        backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
      }}>
        <Header />
        <Box sx={{ flexGrow: 1 }}>
          <ErrorBoundary>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                <CircularProgress />
              </Box>
            ) : (
              <Profile
                onViewDetailsFromSidebar={onViewDetailsFromSidebar}
                userData={userData}
                avatarUrl={userData?.photo || user?.photo || "https://via.placeholder.com/100"}
                key={userData?.id || user?.id}
              />
            )}
          </ErrorBoundary>
        </Box>
        <Footer />
      </Box>
    </Box>
  );
};

export default ProfilePage;