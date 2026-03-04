import api from '../api';
import { message } from 'antd';

export const fetchIncidents = async ({ pagination, userRole, setIncidents, setPagination, setLoading, searchQuery, tabParams }, user) => {
  const caller = new Error().stack.split('\n')[2].trim();
  console.log(`fetchIncidents called from: ${caller}`);
  console.log(`fetchIncidents params: userRole=${userRole}, page=${pagination.current}, searchQuery=${searchQuery}`);
  setLoading(true);
  try {
    const params = {
      page: pagination.current,
      page_size: pagination.pageSize,
      role: userRole,
    };
    if (searchQuery) {
      params.search = searchQuery;
    }
    // Add tab-specific parameters
    if (tabParams) {
      Object.assign(params, tabParams);
    }
    console.log('fetchIncidents params:', params);
    const response = await api.get('/incidents/', {
      params,
    });
    let incidentsData = (response.data.results || response.data).map((incident) => ({
      id: incident.id,
      incident_id: incident.incident_id,
      alert_name: incident.alert_name || '',
      attack_type: incident.attack_type || '',
      status: incident.status || '',
      http_status: incident.http_status || '',
      severity: incident.severity || '',
      date: incident.date,
      source_ip: incident.source_ip,
      destination_ip: incident.destination_ip,
      summary: incident.summary || '',
      impact: incident.impact || '',
      recommendation: incident.recommendation || '',
      iocs: incident.iocs || [],
      images: incident.images || [],
      initial_reports: incident.initial_reports || [],
      final_reports: incident.final_reports || [],
      rejection_remarks: incident.rejection_remarks || [],
      processing_remarks: incident.processing_remarks || [],
      created_by: incident.created_by,
      last_updated_by: incident.last_updated_by,
      attack_origin: incident.attack_origin || '',
      asset_name: incident.asset_name || '',
      shift: incident.shift || '',
      initial_report_submitted: incident.initial_report_submitted ?? false,
      final_report_submitted: incident.final_report_submitted ?? false,
      assignments: incident.assignments || [],
      is_confidential: incident.is_confidential || false,
    }));
    // Additional filtering for IR_ANALYST in IncidentPanel (keep if needed)
    if (userRole === 'IR_ANALYST') {
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/incidents/')) {
        incidentsData = incidentsData.filter(incident => {
          const hasActiveAssignment = incident.assignments?.some(
            assignment => 
              assignment.assigned_to?.id === user.id && 
              assignment.status === "ACTIVE"
          );
          return hasActiveAssignment;
        });
      }
    }
    setIncidents(incidentsData);
    setPagination((prev) => ({
      ...prev,
      total: response.data.count || incidentsData.length,
    }));
    
    // Update tab count if tabParams are provided
    if (tabParams && window.currentActiveTab) {
      window.setTabCounts(prev => ({
        ...prev,
        [window.currentActiveTab]: response.data.count || incidentsData.length
      }));
    }
  } catch (error) {
    console.error('Error fetching incidents:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to fetch incidents');
    }
  } finally {
    setLoading(false);
  }
};

export const updateIncident = async (incidentId, incidentData) => {
  try {
    const response = await api.put(`/incidents/${incidentId}/`, incidentData);
    message.success('Incident updated successfully');
    return response.data;
  } catch (error) {
    console.error('Error updating incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to update incident');
    }
    throw error;
  }
};

export const deleteIncident = async (id, onRefresh) => {
  try {
    await api.delete(`/incidents/${id}/`);
    message.success('Incident deleted successfully');
    onRefresh();
  } catch (error) {
    console.error('Error deleting incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to delete incident');
    }
  }
};

export const escalateIncident = async (id, onRefresh) => {
  try {
    await api.post(`/incidents/${id}/escalate/`);
    message.success('Incident escalated successfully');
    onRefresh();
  } catch (error) {
    console.error('Error escalating incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to escalate incident');
    }
  }
};

export const escalateToAssigned = async (id, onRefresh) => {
  try {
    await api.post(`/incidents/${id}/escalate_to_assigned/`);
    message.success('Incident forwarded to IR Analyst successfully');
    if (onRefresh) {
      onRefresh();
    }
  } catch (error) {
    console.error('Error escalating incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to escalate incident');
    }
  }
};

export const approveIncident = async (id, onRefresh) => {
  try {
    await api.post(`/incidents/${id}/approve/`);
    message.success('Incident approved successfully');
    onRefresh();
  } catch (error) {
    console.error('Error approving incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to approve incident');
    }
  }
};

export const rejectIncident = async (id, content, files, onRefresh) => {
  try {
    const formData = new FormData();
    formData.append('content', content);
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append('files', file);
      });
    }
    
    await api.post(`/incidents/${id}/reject/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    message.success('Incident rejected successfully');
    onRefresh();
  } catch (error) {
    console.error('Error rejecting incident:', error);
    if (error.response) {
      console.error('Error response data:', error.response.data);
      console.error('Error response status:', error.response.status);
    }
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to reject incident');
    }
  }
};

export const assignIncident = async (incidentId, analystIds, leadAnalystId, isConfidential, onSuccess) => {
  try {
    const response = await api.post(`/incidents/${incidentId}/assign/`, {
      analyst_ids: analystIds,
      lead_analyst_id: leadAnalystId || (analystIds.length === 1 ? analystIds[0] : null),
      is_confidential: isConfidential
    });
    
    if (onSuccess) {
      onSuccess();
    }
    
    return response.data;
  } catch (error) {
    console.error('Error assigning incident:', error);
    throw error;
  }
};

export const reassignIncident = async (incidentId, analystIds, previouslyAssignedIds, leadAnalystId, isConfidential, onSuccess) => {
  try {
    const response = await api.post(`/incidents/incident_list_role_based/${incidentId}/reassign/`, {
      analyst_ids: analystIds,
      previously_assigned_ids: previouslyAssignedIds,
      lead_analyst_id: leadAnalystId || (analystIds.length === 1 ? analystIds[0] : null),
      is_confidential: isConfidential
    });
    
    if (onSuccess) {
      onSuccess();
    }
    
    return response.data;
  } catch (error) {
    console.error('Error reassigning incident:', error);
    throw error;
  }
};

export const processIncident = async (id, decision, content, onRefresh) => {
  try {
    await api.post(`/incidents/${id}/process/`, { decision, content });
    message.success(`Incident processed with decision: ${decision}`);
    onRefresh();
  } catch (error) {
    console.error('Error processing incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to process incident');
    }
  }
};

export const submitInitialReport = async (incidentId, data) => {
  try {
    const response = await api.post(`/incidents/${incidentId}/submit_initial_report/`, data);
    message.success('Initial report submitted successfully');
    return response.data;
  } catch (error) {
    console.error('Error submitting initial report:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to submit initial report');
    }
    throw error;
  }
};

export const editInitialReport = async (reportId, data, isFileUpload = false) => {
  try {
    let response;
    if (isFileUpload) {
      response = await api.patch(`/incidents/initial_reports/${reportId}/`, data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    } else {
      response = await api.patch(`/incidents/initial_reports/${reportId}/`, data);
    }
    
    message.success('Initial report updated successfully');
    return response.data;
  } catch (error) {
    console.error('Error updating initial report:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to update initial report');
    }
    throw error;
  }
};

export const getInitialReport = async (incidentId) => {
  try {
    const response = await api.get(`/incidents/${incidentId}/get_initial_report_role_based/`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch initial report for incident ${incidentId}:`, error);
    throw error;
  }
};

export const submitFinalReport = async (incidentId, data, isFileUpload = false) => {
  try {
    const response = await api.post(`/incidents/${incidentId}/submit_final_report_role_based/`, data, {
      headers: isFileUpload ? { 'Content-Type': 'multipart/form-data' } : {},
    });
    
    message.success('Final report submitted successfully');
    return response.data.final_report;
  } catch (error) {
    console.error('Error submitting final report:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error(error.response?.data?.detail || 'Failed to submit final report');
    }
    throw error;
  }
};

export const editFinalReport = async (incidentId, data, isFileUpload = false) => {
  try {
    const response = await api.post(`/incidents/${incidentId}/submit_final_report/`, data, {
      headers: isFileUpload ? { 'Content-Type': 'multipart/form-data' } : {},
    });
    
    message.success('Final report updated successfully');
    return response.data.final_report;
  } catch (error) {
    console.error('Error updating final report:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error(error.response?.data?.detail || 'Failed to update final report');
    }
    throw error;
  }
};

export const downloadFinalReport = async (incidentId) => {
  try {
    console.log(`Starting download for incident ${incidentId}`);
    
    const downloadUrl = window.location.pathname.includes('/incidents/') ? 
      `/incidents/${incidentId}/download_final_report/` : 
      `/incidents/${incidentId}/download_final_report/`;
    
    const response = await api.get(downloadUrl, {
      responseType: 'blob'
    });

    // Log response headers for debugging
    console.log('Response headers:', response.headers);
    console.log('Content-Type:', response.headers['content-type']);
    console.log('Content-Disposition:', response.headers['content-disposition']);

    // Extract filename from Content-Disposition header with support for filename*
    const contentDisposition = response.headers['content-disposition'];
    let filename = `FinalReport_${incidentId}.pdf`; // Default fallback with extension
    
    if (contentDisposition) {
      console.log('Parsing Content-Disposition:', contentDisposition);
      
      // Try to extract filename* (UTF-8 encoded) first
      const filenameStarMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/);
      if (filenameStarMatch) {
        try {
          filename = decodeURIComponent(filenameStarMatch[1]);
          console.log('Using filename* (UTF-8):', filename);
        } catch (e) {
          console.warn('Failed to decode filename*:', e);
        }
      } else {
        // Fall back to regular filename
        const filenameMatch = contentDisposition.match(/filename="([^"]+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
          console.log('Using regular filename:', filename);
        }
      }
    }

    // Ensure filename has correct extension based on content type
    const contentType = response.headers['content-type'] || 'application/octet-stream';
    const expectedExtensions = {
      'application/pdf': '.pdf',
      'application/msword': '.doc',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx'
    };
    
    const expectedExt = expectedExtensions[contentType];
    if (expectedExt && !filename.toLowerCase().endsWith(expectedExt)) {
      console.log(`Adding expected extension ${expectedExt} to filename`);
      filename += expectedExt;
    }
    
    console.log('Final filename:', filename);
    console.log('Content type:', contentType);

    // Create download blob with correct content type
    const blob = new Blob([response.data], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    console.log('Download completed successfully');
    message.success('Final report downloaded successfully');
    return response;
  } catch (error) {
    console.error('Download error:', error);
    console.error('Error response:', error.response);
    const errorMessage = error.response?.data?.detail || 'Failed to download final report';
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error(errorMessage);
    }
    throw new Error(errorMessage);
  }
};

export const downloadUploadedFile = async (fileUrl, preferredFilename, successMessage = 'File downloaded successfully') => {
  if (!fileUrl) {
    throw new Error('File URL is missing');
  }

  try {
    const response = await api.get(fileUrl, {
      responseType: 'blob',
    });

    const contentType = response.headers['content-type'] || 'application/octet-stream';
    const blob = new Blob([response.data], { type: contentType });
    const downloadName =
      preferredFilename ||
      (() => {
        try {
          const url = new URL(fileUrl, window.location.origin);
          return url.pathname.split('/').filter(Boolean).pop();
        } catch (err) {
          console.warn('Failed to parse filename from URL, using fallback.', err);
          return 'report';
        }
      })() ||
      'report';

    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.setAttribute('download', downloadName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);

    message.success(successMessage);
  } catch (error) {
    console.error('Failed to download uploaded file:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to download uploaded file');
    }
    throw error;
  }
};

// Download professionally formatted Initial Report PDF
export const downloadInitialReport = async (reportId) => {
  try {
    console.log(`Starting initial report download for report ${reportId}`);

    const response = await api.get(`/incidents/initial_reports/${reportId}/download/`, {
      responseType: 'blob',
    });

    // Extract filename from Content-Disposition header
    const contentDisposition = response.headers['content-disposition'];
    let filename = `InitialReport_${reportId}.pdf`;
    if (contentDisposition) {
      const filenameStarMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/);
      if (filenameStarMatch) {
        try {
          filename = decodeURIComponent(filenameStarMatch[1]);
        } catch (e) {
          console.warn('Failed to decode filename*:', e);
        }
      } else {
        const filenameMatch = contentDisposition.match(/filename="([^"]+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
    }

    const blob = new Blob([response.data], { type: response.headers['content-type'] || 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    console.log('Initial report download completed');
    return response;
  } catch (error) {
    console.error('Failed to download initial report:', error);
    const errorMessage = error.response?.data?.detail || 'Failed to download initial report';
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error(errorMessage);
    }
    throw new Error(errorMessage);
  }
};

export const closeIncident = async (id, onRefresh) => {
  try {
    await api.post(`/incidents/incident_list_role_based/${id}/close/`);
    message.success('Incident closed successfully');
    onRefresh();
  } catch (error) {
    console.error('Error closing incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to close incident');
    }
  }
};

export const addIoc = async (incidentId, iocData) => {
  try {
    const response = await api.post(`/incidents/${incidentId}/add_ioc/`, iocData);
    message.success('IOC added successfully');
    return response.data;
  } catch (error) {
    console.error('Error adding IOC:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to add IOC');
    }
    throw error;
  }
};

export const updateIoc = async (incidentId, iocId, iocData) => {
  try {
    const response = await api.put(`/incidents/${incidentId}/add_ioc/${iocId}/`, iocData);
    message.success('IOC updated successfully');
    return response.data;
  } catch (error) {
    console.error('Error updating IOC:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to update IOC');
    }
    throw error;
  }
};

export const deleteIoc = async (incidentId, iocId) => {
  try {
    await api.delete(`/incidents/${incidentId}/add_ioc/${iocId}/`);
    message.success('IOC deleted successfully');
  } catch (error) {
    console.error('Error deleting IOC:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to delete IOC');
    }
    throw error;
  }
};

export const uploadImage = async (incidentId, imageFile) => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);
    const response = await api.post(`/incidents/${incidentId}/upload_image/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    message.success('Image uploaded successfully');
    return response.data;
  } catch (error) {
    console.error('Error uploading image:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to upload image');
    }
    throw error;
  }
};

export const deleteIocImage = async (incidentId, imageId) => {
  try {
    await api.delete(`/ioc-images/${imageId}/`);
    return true;
  } catch (error) {
    console.error('Error deleting IOC image:', error);
    throw error;
  }
};

export const fetchIocImages = async (incidentId, iocId) => {
  try {
    const response = await api.get(`/ioc-images/`, {
      params: { ioc: iocId }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching IOC images:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to fetch IOC images');
    }
    throw error;
  }
};

export const deleteIocFile = async (incidentId, fileId) => {
  try {
    await api.delete(`/ioc-files/${fileId}/`);
    return true;
  } catch (error) {
    console.error('Error deleting IOC file:', error);
    throw error;
  }
};

export const fetchIocFiles = async (incidentId, iocId) => {
  try {
    const response = await api.get(`/ioc-files/`, {
      params: { ioc: iocId }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching IOC files:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to fetch IOC files');
    }
    throw error;
  }
};

export const returnToInProgress = async (id, onRefresh) => {
  try {
    await api.post(`/incidents/incident_list_role_based/${id}/return_to_inprogress/`);
    message.success('Incident returned to IR Analyst successfully');
    onRefresh();
  } catch (error) {
    console.error('Error returning incident to In Progress:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to return incident to In Progress');
    }
  }
};

export const socReject = async (id, onRefresh) => {
  try {
    await api.post(`/incidents/${id}/soc_reject/`);
    message.success('Incident rejected successfully');
    if (onRefresh) {
      onRefresh();
    }
  } catch (error) {
    console.error('Error rejecting incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to reject incident');
    }
  }
};

export const revertToReview = async (id, content, files, onRefresh) => {
  try {
    await api.post(`/incidents/${id}/revert_to_review/`);
    message.success('Incident returned to SOC Admin successfully');
    if (onRefresh) {
      onRefresh();
    }
  } catch (error) {
    console.error('Error reverting incident:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to revert incident');
    }
  }
};

export const revertToSocReview = async (id, onRefresh) => {
  try {
    await api.post(`/incidents/${id}/revert_to_soc_review/`);
    message.success('Incident returned to SOC Analyst successfully');
    if (onRefresh) {
      onRefresh();
    }
  } catch (error) {
    console.error('Error reverting incident to SOC Review:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error('Failed to revert incident to SOC Review');
    }
  }
};

export const revertIncidentToAssigned = async (incidentId) => {
  try {
    const response = await api.post(`/incidents/incident_list_role_based/${incidentId}/revert_to_assigned/`);
    message.success('Incident reverted to assigned successfully');
    return response.data;
  } catch (error) {
    console.error('Error reverting incident to assigned:', error);
    if (
      !(
        error.response?.status === 401 ||
        error.message === 'Network Error' ||
        (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
      )
    ) {
      message.error(error.response?.data?.detail || 'Failed to revert incident to assigned');
    }
    throw error;
  }
};

export const fetchUsers = async () => {
  const response = await api.get('/users/');
  return response.data;
};

export const shareIncident = async (incidentId, userIds, message) => {
  return api.post(`/incidents/${incidentId}/share/`, {
    user_ids: userIds,
    message,
  });
};
