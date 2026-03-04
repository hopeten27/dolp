import React from 'react';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import IncidentPanel from '../components/incident/IncidentPanel';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { Box } from '@mui/material';
import { useSidebar } from '../context/SidebarContext';
import { useTheme } from '../context/ThemeContext';

const IncidentPanelPage = ({ onViewDetailsFromSidebar }) => {
  const { collapsed } = useSidebar();
  const { isDarkMode } = useTheme();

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
      <Sidebar onViewDetails={(incidentId) => onViewDetailsFromSidebar(incidentId)} />
      <Box
        sx={{
          flexGrow: 1,
          backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          overflow: 'auto',
          padding: '16px',
          paddingTop: '98px',
          marginLeft: collapsed ? '80px' : '280px',
          transition: 'margin-left 0.3s',
        }}
      >
        <Header />
        <ErrorBoundary>
          <IncidentPanel onViewDetailsFromSidebar={onViewDetailsFromSidebar} />
        </ErrorBoundary>
        <Footer />
      </Box>
    </Box>
  );
};

export default IncidentPanelPage;