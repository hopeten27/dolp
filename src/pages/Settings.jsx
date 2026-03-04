import React from 'react';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import IncidentList from '../components/incident/IncidentList';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { Box } from '@mui/material';
import { useSidebar } from '../context/SidebarContext';

const Settings = ({ onViewDetailsFromSidebar }) => {
  const { collapsed } = useSidebar();
  
  return (
    <Box sx={{ 
      display: 'flex',
      width: '100%',
      overflow: 'hidden'
    }}>
      <Sidebar onViewDetails={(incidentId) => onViewDetailsFromSidebar(incidentId)} />
      <Box sx={{ 
        flexGrow: 1, 
        marginLeft: collapsed ? '80px' : '280px',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh'
      }}>
        <Header />
        <ErrorBoundary>
          {/* <IncidentList onViewDetailsFromSidebar={onViewDetailsFromSidebar} /> */}
          {/* <div><h1>working</h1></div> */}
        </ErrorBoundary>
        <Footer />
      </Box>
    </Box>
  );
};

export default Settings;