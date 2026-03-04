// Status Sync Service for EthioCert Website
const API_BASE_URL = import.meta.env.VITE_WEBSITE_REPORTS_API_URL ;
const API_KEY = import.meta.env.VITE_WEBSITE_REPORTS_API_KEY ;

export const syncStatusToWebsite = async (trackingId, status, notes = "") => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/incident-reports/update-status/`, {
      method: 'PATCH',
      headers: {
        'X-API-KEY': API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tracking_id: trackingId,
        status: status,
        notes: notes,
        updated_by: "incident_management_system"
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Status sync failed:', error);
    throw error;
  }
};