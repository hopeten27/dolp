import React, { useState } from 'react';
import { Modal, Form, Input, message, ConfigProvider, theme, Upload, Button, Select } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { addRemark } from '../services/incidentUtils';
import { useTheme } from '../context/ThemeContext';

const { TextArea } = Input;
const { Option } = Select;

const RemarkModal = ({ 
  visible, 
  incident, 
  onCancel, 
  onSuccess, 
  isDarkMode,
  title = "Add Remark",
  okText = "Submit",
  remarkType = "REPLY",
  showDecision = false
}) => {
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState([]);
  const [decision, setDecision] = useState(null);
  
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      await addRemark(
        incident.id, 
        values.content, 
        fileList, 
        remarkType, 
        showDecision ? values.decision : null, 
        onSuccess
      );
      
      form.resetFields();
      setFileList([]);
      setDecision(null);
    } catch (error) {
      console.error('Submission error:', error);
      message.error(`Failed to add remark`);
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
      setFileList([...fileList, file]);
      return false;
    },
    fileList,
    multiple: true,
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
        onOk={handleSubmit}
        onCancel={() => {
          form.resetFields();
          setFileList([]);
          setDecision(null);
          onCancel();
        }}
        okText={okText}
        cancelText="Cancel"
        className={`remark-modal ${isDarkMode ? 'dark-mode' : ''}`}
        bodyStyle={{ 
          backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
          borderRadius: '8px',
          padding: '20px',
        }}
      >
        <Form form={form} layout="vertical">
          {showDecision && (
            <Form.Item
              name="decision"
              label={<span style={{ color: isDarkMode ? '#e0e0e0' : undefined }}>Decision</span>}
              rules={[{ required: true, message: 'Please select a decision!' }]}
            >
              <Select 
                placeholder="Select a decision" 
                onChange={(value) => setDecision(value)}
                style={{ 
                  backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                }}
              >
                <Option value="ACCEPTED">Accepted</Option>
                <Option value="REJECTED">Rejected</Option>
                <Option value="ATTEMPT">Attempt</Option>
              </Select>
            </Form.Item>
          )}
          
          <Form.Item
            name="content"
            label={<span style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>Remark</span>}
            rules={[{ required: true, message: 'Please provide a remark!' }]}
          >
            <TextArea 
              rows={4} 
              placeholder="Enter your remark" 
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
            >
              <Button 
                icon={<UploadOutlined />}
                style={{ 
                  backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                  color: isDarkMode ? '#d0d0d0' : undefined,
                  borderColor: isDarkMode ? '#444' : undefined,
                }}
              >
                Click to Upload Multiple Files
              </Button>
            </Upload>
          </Form.Item>
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default RemarkModal;