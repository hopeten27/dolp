import React from 'react';
import { Modal, Card, Button, Space, Typography, ConfigProvider, theme, Popconfirm } from 'antd';
import { FileOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const InitialReportModeSelector = ({ 
  visible, 
  onCancel, 
  onSelectMode, 
  isDarkMode, 
  hasExistingReport = false, 
  existingReportType = null,
  onDeleteExisting 
}) => {
  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <Modal
        title={
          <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
            {hasExistingReport ? 'Initial Report Options' : 'Choose Report Type'}
          </div>
        }
        open={visible}
        onCancel={onCancel}
        footer={null}
        width={600}
        bodyStyle={{
          backgroundColor: isDarkMode ? '#141414' : '#ffffff',
          padding: '24px',
        }}
      >
        {hasExistingReport ? (
          <div>
            <Text style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '16px', display: 'block' }}>
              You have an existing {existingReportType === 'file' ? 'file upload' : 'form-based'} report. 
              Choose an option:
            </Text>
            
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Card
                hoverable
                style={{
                  backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                  borderColor: isDarkMode ? '#303030' : '#d9d9d9',
                }}
                onClick={() => onSelectMode(existingReportType, 'view')}
              >
                <Space>
                  {existingReportType === 'file' ? <FileOutlined /> : <EditOutlined />}
                  <div>
                    <Title level={5} style={{ margin: 0, color: isDarkMode ? '#d0d0d0' : undefined }}>
                      View/Edit Report
                    </Title>
                    <Text type="secondary">
                      View or edit your current {existingReportType === 'file' ? 'file upload' : 'form-based'} report
                    </Text>
                  </div>
                </Space>
              </Card>

              <Popconfirm
                title="Delete existing report?"
                description={`This will permanently delete your current ${existingReportType === 'file' ? 'file upload' : 'form-based'} report and allow you to switch to ${existingReportType === 'file' ? 'form editor' : 'file upload'}.`}
                onConfirm={onDeleteExisting}
                okText="Yes, Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true }}
              >
                <Card
                  hoverable
                  style={{
                    backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                    borderColor: isDarkMode ? '#303030' : '#d9d9d9',
                  }}
                >
                  <Space>
                    <DeleteOutlined />
                    <div>
                      <Title level={5} style={{ margin: 0, color: isDarkMode ? '#d0d0d0' : undefined }}>
                        Switch Report Type
                      </Title>
                      <Text type="secondary">
                        Delete current report and switch to {existingReportType === 'file' ? 'form editor' : 'file upload'}
                      </Text>
                    </div>
                  </Space>
                </Card>
              </Popconfirm>
            </Space>
          </div>
        ) : (
          <div>
            <Text style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '16px', display: 'block' }}>
              Choose how you want to create your initial report:
            </Text>
            
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Card
                hoverable
                style={{
                  backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                  borderColor: isDarkMode ? '#303030' : '#d9d9d9',
                }}
                onClick={() => onSelectMode('file')}
              >
                <Space>
                  <FileOutlined />
                  <div>
                    <Title level={5} style={{ margin: 0, color: isDarkMode ? '#d0d0d0' : undefined }}>
                      File Upload
                    </Title>
                    <Text type="secondary">
                      Upload a pre-written report document (PDF, DOC, DOCX)
                    </Text>
                  </div>
                </Space>
              </Card>

              <Card
                hoverable
                style={{
                  backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                  borderColor: isDarkMode ? '#303030' : '#d9d9d9',
                }}
                onClick={() => onSelectMode('form')}
              >
                <Space>
                  <EditOutlined />
                  <div>
                    <Title level={5} style={{ margin: 0, color: isDarkMode ? '#d0d0d0' : undefined }}>
                      Form Editor
                    </Title>
                    <Text type="secondary">
                      Create report using structured form with rich text editor
                    </Text>
                  </div>
                </Space>
              </Card>
            </Space>
          </div>
        )}
      </Modal>
    </ConfigProvider>
  );
};

export default InitialReportModeSelector;