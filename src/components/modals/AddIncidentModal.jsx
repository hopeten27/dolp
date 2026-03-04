import React, { useState } from 'react';
import { Modal, ConfigProvider, theme, Popconfirm, Button } from 'antd';
import AddIncidentForm from '../forms/AddIncidentForm';
import DefacementAddIncidentForm from '../forms/DefacementAddIncidentForm';
import { useTheme } from '../../context/ThemeContext';
import '../../styles/modal.css'; // Make sure to create this CSS file for additional styling
import { CloseOutlined } from '@ant-design/icons';

const AddIncidentModal = ({ visible, onCancel, onSuccess, defacementMode = false }) => {
  const { isDarkMode } = useTheme();
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const handleCancel = () => {
    setShowCloseConfirm(true);
  };

  const handleConfirmClose = () => {
    setShowCloseConfirm(false);
    onCancel();
  };

  const handleCancelClose = () => {
    setShowCloseConfirm(false);
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
          colorText: isDarkMode ? '#d0d0d0' : '#000000',
          colorBorderSecondary: isDarkMode ? '#303030' : '#f0f0f0',
          colorFillAlter: isDarkMode ? '#2a2a2a' : '#fafafa',
          colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
          borderRadius: 8,
        },
        components: {
          Modal: {
            contentBg: isDarkMode ? '#1a1a1a' : '#ffffff',
            headerBg: isDarkMode ? '#1a1a1a' : '#ffffff',
            titleColor: isDarkMode ? '#e0e0e0' : '#1a237e',
            borderRadiusLG: 12,
          },
          Form: {
            itemMarginBottom: 24,
            labelColor: isDarkMode ? '#d0d0d0' : '#000000',
          },
          Input: {
            colorBgContainer: isDarkMode ? '#2a2a2a' : '#ffffff',
            colorBorder: isDarkMode ? '#303030' : '#d9d9d9',
            colorText: isDarkMode ? '#d0d0d0' : '#000000',
            activeBorderColor: isDarkMode ? '#177ddc' : '#1890ff',
            hoverBorderColor: isDarkMode ? '#177ddc' : '#1890ff',
          },
          Select: {
            colorBgContainer: isDarkMode ? '#2a2a2a' : '#ffffff',
            colorBorder: isDarkMode ? '#303030' : '#d9d9d9',
            colorText: isDarkMode ? '#d0d0d0' : '#000000',
            optionSelectedBg: isDarkMode ? '#303030' : '#e6f7ff',
          },
          DatePicker: {
            colorBgContainer: isDarkMode ? '#2a2a2a' : '#ffffff',
            colorBorder: isDarkMode ? '#303030' : '#d9d9d9',
            colorText: isDarkMode ? '#d0d0d0' : '#000000',
          },
          Button: {
            colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
            colorPrimaryHover: isDarkMode ? '#1890ff' : '#40a9ff',
            borderRadius: 6,
          },
        },
      }}
    >
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: isDarkMode ? '#e0e0e0' : '#1a237e', fontWeight: 600 }}>
              {defacementMode ? 'Add New Defacement Incident' : 'Add New Incident'}
            </span>
            <Popconfirm
              title="Are you sure you want to close this form?"
              onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
              onConfirm={onCancel}
              okText="Yes"
              cancelText="No"
              placement="bottomRight"
            >
              <Button type="text" icon={<CloseOutlined />} />
            </Popconfirm>
          </div>
        }
        open={visible}
        onCancel={onCancel}
        maskClosable={false}
        keyboard={false}
        footer={null}
        width={800}
        className={`incident-modal ${isDarkMode ? 'dark-mode' : ''}`}
        style={{ top: 20 }}
        closable={false}
        destroyOnClose // Unmount AddIncidentForm when modal closes
        styles={{
          body: {
            padding: "24px",
            backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
            borderRadius: "0 0 12px 12px",
          },
          header: {
            backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
            borderBottom: isDarkMode ? "1px solid #303030" : "1px solid #e8e8e8",
            borderRadius: "12px 12px 0 0",
            padding: "16px 24px",
          },
          content: {
            backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
            borderRadius: "12px",
            boxShadow: isDarkMode 
              ? "0 8px 24px rgba(0, 0, 0, 0.4)" 
              : "0 8px 24px rgba(0, 0, 0, 0.1)",
            overflow: "hidden",
          },
          title: {
            color: isDarkMode ? "#e0e0e0" : "#1a237e",
            fontSize: "18px",
            fontWeight: "600",
          },
          mask: {
            backgroundColor: isDarkMode 
              ? "rgba(0, 0, 0, 0.7)" 
              : "rgba(0, 0, 0, 0.45)",
            backdropFilter: "blur(4px)",
          },
        }}
      >
        {defacementMode ? (
          <DefacementAddIncidentForm onSubmit={onSuccess} onCancel={onCancel} incidentId={null} />
        ) : (
          <AddIncidentForm onSubmit={onSuccess} onCancel={onCancel} defacementMode={defacementMode} incidentId={null} />
        )}
      </Modal>
    </ConfigProvider>
  );
};

export default AddIncidentModal;