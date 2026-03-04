import React from 'react';
import IncidentDetailModal from './IncidentDetailModal';

const ViewIncidentModal = ({ visible, incident, onCancel, userRole, hideRemarks = false, isArchivePage = false, onIncidentUpdate, isLoading = false }) => {
  console.log('incident data:', incident);
  
  // Normalize userRole to match roleHierarchy keys
  const normalizedUserRole = userRole ? userRole.toUpperCase() : 'SUPER_USER';
  
  return (
    <IncidentDetailModal
      visible={visible}
      incident={incident}
      userRole={normalizedUserRole}
      onClose={onCancel}
      hideRemarks={hideRemarks}
      isArchivePage={isArchivePage}
      onIncidentUpdate={onIncidentUpdate}
      isLoading={isLoading}
    />
  );
};

export default ViewIncidentModal;