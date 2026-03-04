import React from 'react';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import IncidentList from '../components/incident/IncidentList';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { Box } from '@mui/material';
import { useSidebar } from '../context/SidebarContext';
import { useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import IncidentDetailModal from '../components/modals/IncidentDetailModal';
import api from '../api';

import { useTheme } from '../context/ThemeContext';

const IncidentListPage = ({ onViewDetailsFromSidebar }) => {
  const { collapsed } = useSidebar();
  const { isDarkMode } = useTheme();
  const location = useLocation();
  const [incidentModalOpen, setIncidentModalOpen] = useState(false);
  const [incidentModalData, setIncidentModalData] = useState(null);
  const [incidents, setIncidents] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const incidentId = params.get('incidentId');
    if (incidentId) {
      let incident = incidents.find(i => String(i.id) === String(incidentId));
      if (!incident) {
        api.get(`/incidents/${incidentId}/`).then(res => {
          setIncidentModalData(res.data);
          setIncidentModalOpen(true);
        }).catch(() => setIncidentModalOpen(false));
      } else {
        setIncidentModalData(incident);
        setIncidentModalOpen(true);
      }
    } else {
      setIncidentModalOpen(false);
    }
  }, [location.search, incidents]);

  return (
    <Box sx={{
      display: 'flex',
      backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
      color: isDarkMode ? '#ffffff' : '#000000',
      width: '100vw',
      height: '100vh',
      overflow: 'hidden'
    }}>
      <Sidebar onViewDetails={(incidentId) => onViewDetailsFromSidebar(incidentId)} />
      <Box sx={{
        flexGrow: 1,
        backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
        marginLeft: collapsed ? '80px' : '280px',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'auto',
        transition: 'margin-left 0.3s'
      }}>
        <Header />
        <ErrorBoundary>
          <IncidentList onViewDetailsFromSidebar={onViewDetailsFromSidebar} />
        </ErrorBoundary>
        <IncidentDetailModal
          visible={incidentModalOpen}
          incident={incidentModalData}
          onClose={() => setIncidentModalOpen(false)}
          isArchivePage={false}
        />
        <Footer />
      </Box>
    </Box>
  );
};

export default IncidentListPage;