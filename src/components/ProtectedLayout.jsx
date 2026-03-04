import React from 'react';
import { AuthProvider, AuthContext } from '../context/AuthContext';
import { GlobalWebSocketProvider } from './chat/GlobalWebSocketContext';
import { GuidanceProvider } from '../context/GuidanceContext';
import { NotificationProvider, useNotifications } from '../context/NotificationContext';
import { IncidentPanelBadgeProvider } from '../context/IncidentPanelBadgeContext';
import { IncidentDetailModalProvider, useIncidentDetailModal } from '../context/IncidentDetailModalContext';
import IncidentDetailModal from './modals/IncidentDetailModal';
import SystemNotificationPopup from './common/SystemNotificationPopup';
import { useTheme } from '../context/ThemeContext';
import FeedbackChatbot from './FeedbackChatbot/FeedbackChatbot';
import GuidanceRoot from './guidance/GuidanceRoot';
import SatisfactionModal from './satisfaction/SatisfactionModal';
import api from '../api';


// Component to handle system notification popup
const SystemNotificationHandler = () => {
  const { systemNotificationPopup, closeSystemNotificationPopup } = useNotifications();
  const { isDarkMode } = useTheme();

  return (
    <SystemNotificationPopup
      notification={systemNotificationPopup}
      onClose={closeSystemNotificationPopup}
      isDarkMode={isDarkMode}
    />
  );
};

function IncidentDetailModalWrapper() {
  const { isOpen, incidentId, closeModal } = useIncidentDetailModal();
  const [incident, setIncident] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    console.log(
      "IncidentDetailModalWrapper: useEffect triggered - isOpen:",
      isOpen,
      "incidentId:",
      incidentId
    );

    if (isOpen && incidentId) {
      console.log(
        "IncidentDetailModalWrapper: Fetching incident data for ID:",
        incidentId
      );
      setLoading(true);

      // Try the role-based endpoint first, then fall back to the standard endpoint
      api
        .get(`/incidents/incident_list_role_based/${incidentId}/`)
        .then((res) => {
          console.log(
            "IncidentDetailModalWrapper: Incident data fetched successfully via role-based endpoint:",
            res.data
          );
          setIncident(res.data);
        })
        .catch((error) => {
          console.warn(
            "IncidentDetailModalWrapper: Role-based endpoint failed, trying standard endpoint:",
            error
          );
          // Fall back to standard endpoint
          return api.get(`/incidents/${incidentId}/`);
        })
        .then((res) => {
          if (res && res.data) {
            console.log(
              "IncidentDetailModalWrapper: Incident data fetched successfully via standard endpoint:",
              res.data
            );
            setIncident(res.data);
          }
        })
        .catch((error) => {
          console.error(
            "IncidentDetailModalWrapper: Error fetching incident data from both endpoints:",
            error
          );
          setIncident(null);
        })
        .finally(() => setLoading(false));
    } else {
      console.log("IncidentDetailModalWrapper: Clearing incident data");
      setIncident(null);
    }
  }, [isOpen, incidentId]);

  return (
    <IncidentDetailModal
      visible={isOpen}
      incident={incident}
      loading={loading}
      onClose={closeModal}
    />
  );
}

const ProtectedLayout = ({ children }) => {
  return (
    <AuthProvider>
      <AuthContext.Consumer>
        {({ user }) => (
          <GlobalWebSocketProvider user={user}>
            <GuidanceProvider>
              <NotificationProvider>
                <IncidentPanelBadgeProvider>
                  <IncidentDetailModalProvider>
                    <IncidentDetailModalWrapper />
                    <SystemNotificationHandler />
                    {children}
                    <FeedbackChatbot />
                    <GuidanceRoot />
                    <SatisfactionModal />
                  </IncidentDetailModalProvider>
                </IncidentPanelBadgeProvider>
              </NotificationProvider>
            </GuidanceProvider>
          </GlobalWebSocketProvider>
        )}
      </AuthContext.Consumer>
    </AuthProvider>
  );
};

export default ProtectedLayout;