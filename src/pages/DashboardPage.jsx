import React from 'react';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import Dashboard from '../components/dashboard/Dashboard';

import { Box } from '@mui/material';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';

const DashboardPage = () => {
  const { isDarkMode } = useTheme();
  const { collapsed } = useSidebar();
  // const sidebarWidth = collapsed ? 80 : 280;

  return (
    <Box
      sx={{
        display: 'flex',
        backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
        color: isDarkMode ? '#ffffff' : '#000000',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
      }}
    >
      <Sidebar />
      <Box
        sx={{
          flexGrow: 1,
          backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          overflow: 'auto',
          padding: '16px',
          paddingTop: '88px',
          marginLeft: collapsed ? '80px' : '280px',
          transition: 'margin-left 0.3s',
        }}
      >
        <Header />
        <Dashboard />
        <Footer />
      </Box>
    </Box>
  );
};

export default DashboardPage;