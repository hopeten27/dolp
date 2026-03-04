// EthioCert Website Reports API Service
// Updated to use secure backend proxy instead of direct external API calls

import api from '../api';

// All API requests now go through secure backend proxy

// Removed insecure direct API calls - now using secure backend proxy

// Fetch Personal Incident Reports
export const fetchPersonalReports = async (params = {}) => {
  try {
    // Add timestamp to force fresh data
    const freshParams = { ...params, _t: Date.now() };
    const response = await api.get('/website-reports/personal/', { params: freshParams });
    return response.data;
  } catch (error) {
    console.error("Error fetching personal reports:", error);
    throw error;
  }
};

// Fetch Organizational Incident Reports
export const fetchOrganizationalReports = async (params = {}) => {
  try {
    // Add timestamp to force fresh data
    const freshParams = { ...params, _t: Date.now() };
    const response = await api.get('/website-reports/organizational/', { params: freshParams });
    return response.data;
  } catch (error) {
    console.error("Error fetching organizational reports:", error);
    throw error;
  }
};

// Fetch COP (Child Online Protection) Incident Reports
export const fetchCOPReports = async (params = {}) => {
  try {
    // Add timestamp to force fresh data
    const freshParams = { ...params, _t: Date.now() };
    const response = await api.get('/website-reports/cop/', { params: freshParams });
    return response.data;
  } catch (error) {
    console.error("Error fetching COP reports:", error);
    throw error;
  }
};

// Fetch Vulnerability Reports
export const fetchVulnerabilityReports = async (params = {}) => {
  try {
    // Add timestamp to force fresh data
    const freshParams = { ...params, _t: Date.now() };
    const response = await api.get('/website-reports/vulnerability/', { params: freshParams });
    return response.data;
  } catch (error) {
    console.error("Error fetching vulnerability reports:", error);
    throw error;
  }
};

// Fetch Malware Reports
export const fetchMalwareReports = async (params = {}) => {
  try {
    // Add timestamp to force fresh data
    const freshParams = { ...params, _t: Date.now() };
    const response = await api.get('/website-reports/malware/', { params: freshParams });
    return response.data;
  } catch (error) {
    console.error("Error fetching malware reports:", error);
    throw error;
  }
};

// Fetch Abuse Reports
export const fetchAbuseReports = async (params = {}) => {
  try {
    // Add timestamp to force fresh data
    const freshParams = { ...params, _t: Date.now() };
    const response = await api.get('/website-reports/abuse/', { params: freshParams });
    return response.data;
  } catch (error) {
    console.error("Error fetching abuse reports:", error);
    throw error;
  }
};

// Export additional utility functions (using secure backend proxy)
export const getReportById = async (reportType, id) => {
  try {
    const response = await api.get(`/website-reports/${reportType}/${id}/`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching ${reportType} report ${id}:`, error);
    throw error;
  }
};

export const updateReportStatus = async (reportType, id, status) => {
  try {
    const response = await api.patch(`/website-reports/${reportType}/${id}/`, { status });
    return response.data;
  } catch (error) {
    console.error(`Error updating ${reportType} report ${id} status:`, error);
    throw error;
  }
};

export const exportReports = async (reportType, params = {}) => {
  try {
    const response = await api.get(`/website-reports/${reportType}/export/`, {
      params,
      responseType: 'blob'
    });
    return response.data;
  } catch (error) {
    console.error(`Error exporting ${reportType} reports:`, error);
    throw error;
  }
};

// Import external report as incident (calls backend API)
export const importReportAsIncident = async (reportData) => {
  try {
    // Import the backend API instance
    const api = (await import('../api')).default;
    
    // Call the backend API endpoint
    const response = await api.post('/external-reports/import-as-incident/', reportData);
    return response.data;
  } catch (error) {
    console.error('Error importing report as incident:', error);
    throw error;
  }
};