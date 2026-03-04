import React from "react";
import { Modal, ConfigProvider, theme } from "antd";
import EditIncidentForm from "../forms/EditIncidentForm";
import EditDefacementForm from "../forms/EditDefacementForm";
import { useTheme } from "../../context/ThemeContext";

const EditIncidentModal = ({ visible, incident, onCancel, onSuccess }) => {
  const { isDarkMode } = useTheme();

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
          colorText: isDarkMode ? '#d0d0d0' : '#000000',
          colorBorderSecondary: isDarkMode ? '#303030' : '#f0f0f0',
          colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
        },
      }}
    >
      <Modal
        title="Edit Incident"
        open={visible}
        onCancel={() => {
          // Clear localStorage when edit modal is closed
          localStorage.removeItem('incident_form_new');
          localStorage.removeItem('ioc_form_new');
          localStorage.removeItem('ioc_source_other_new');
          onCancel();
        }}
        footer={null}
        width={800}
        className={`edit-incident-modal ${isDarkMode ? 'dark-mode' : ''}`}
        style={{ top: 20 }}
        destroyOnClose // Unmount EditIncidentForm when modal closes
        styles={{
          body: {
            padding: "24px",
            backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
          },
          header: {
            backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
            borderBottom: isDarkMode ? "1px solid #303030" : "1px solid #e8e8e8",
          },
          title: {
            color: isDarkMode ? "#e0e0e0" : "#1a237e",
          },
        }}
      >
        {incident && (
          incident.attack_type === 'Defacement' || incident.defacement_details ? (
            <EditDefacementForm
              incidentId={incident.id}
              onSubmit={onSuccess}
              onCancel={() => {
                // Clear localStorage when edit form is cancelled
                localStorage.removeItem('incident_form_new');
                localStorage.removeItem('ioc_form_new');
                localStorage.removeItem('ioc_source_other_new');
                onCancel();
              }}
              key={incident.id}
            />
          ) : (
            <EditIncidentForm
              incidentId={incident.id}
              onSubmit={onSuccess}
              onCancel={() => {
                // Clear localStorage when edit form is cancelled
                localStorage.removeItem('incident_form_new');
                localStorage.removeItem('ioc_form_new');
                localStorage.removeItem('ioc_source_other_new');
                onCancel();
              }}
              key={incident.id}
            />
          )
        )}
      </Modal>
    </ConfigProvider>
  );
};

export default EditIncidentModal;