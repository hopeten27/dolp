import React, { useState } from 'react';
import { Modal, Form, Input, message, ConfigProvider, theme, Upload, Button, Popconfirm } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { rejectIncident } from '../../services/incidentUtils';
import { useTheme } from '../../context/ThemeContext';

const { TextArea } = Input;

const RejectIncidentModal =({ 
  visible, 
  incident, 
  onCancel, 
  onSuccess, 
  isDarkMode,
  title = "Reject Incident",
  okText = "Reject",
  onSubmit = rejectIncident
})  => {
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState([]);
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      await onSubmit(incident.id, values.content, fileList, onSuccess);
      form.resetFields();
      setFileList([]);
    } catch (error) {
      console.error('Submission error:', error);
      message.error(`Failed to ${okText.toLowerCase()} incident`);
    }
  };

  const uploadProps = {
    onRemove: (file) => {
      const index = fileList.indexOf(file);
      const newFileList = fileList.slice();
      newFileList.splice(index, 1);
      setFileList(newFileList);
    },
    beforeUpload: (file) => {
      setFileList(prevList => [...prevList, file]);
      return false;
    },
    fileList,
    multiple: true,
    showUploadList: true,
  };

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
        title={<span style={{ color: isDarkMode ? '#e0e0e0' : '#000000' }}>{title}</span>}
        open={visible}
        onCancel={() => {
          form.resetFields();
          setFileList([]);
          onCancel();
        }}
        className={`reject-incident-modal ${isDarkMode ? 'dark-mode' : ''}`}
        bodyStyle={{ 
          backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
          borderRadius: '8px',
          padding: '20px',
        }}
        footer={[
          <Button key="cancel" onClick={() => {
            form.resetFields();
            setFileList([]);
            onCancel();
          }}>
            Cancel
          </Button>,
          <Popconfirm
            key="confirm"
            title={`Are you sure you want to ${okText.toLowerCase()} this incident?`}
            onConfirm={handleSubmit}
            okText="Yes"
            cancelText="No"
            onOpenChange={(open) => {
              // Force tooltip to hide when popconfirm opens
              if (open) {
                document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none');
              }
            }}
          >
            <Button type="primary">
              {okText}
            </Button>
          </Popconfirm>
        ]}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="content"
            label={<span style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>Rejection Remark</span>}
            rules={[{ required: true, message: 'Please provide a reason for rejection!' }]}
          >
            <TextArea 
              rows={4} 
              placeholder="Enter the reason for rejection" 
              style={{ 
                backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                color: isDarkMode ? '#d0d0d0' : undefined,
                borderColor: isDarkMode ? '#444' : undefined,
              }}
            />
          </Form.Item>
          <Form.Item
            name="files"
            label={<span style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>Supporting Documents (Optional)</span>}
          >
            <Upload 
              {...uploadProps}
              style={{ 
                backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                borderColor: isDarkMode ? '#444' : undefined,
              }}
              multiple={true}
            >
              <Button 
                icon={<UploadOutlined />}
                style={{ 
                  backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                  color: isDarkMode ? '#d0d0d0' : undefined,
                  borderColor: isDarkMode ? '#444' : undefined,
                }}
              >
                Click to Upload  Files
              </Button>
            </Upload>
          </Form.Item>
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default RejectIncidentModal;