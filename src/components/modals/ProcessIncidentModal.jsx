import React, { useState, useEffect } from 'react';
import { Modal, Form, Select, Input, message, ConfigProvider, theme, Button, Popconfirm, Upload, Alert, Space } from 'antd';
import { FileTextOutlined } from '@ant-design/icons';
import { processIncident } from '../../services/incidentUtils';
import { useTheme } from '../../context/ThemeContext';
import SubmitInitialReportModal from '../initialReport/SubmitInitialReportModal';
import SubmitAttemptInitialReportModal from '../attemptInitialReport/SubmitAttemptInitialReportModal';
import api from '../../api';
import '../../styles/IncidentPanel.css';

const { Option } = Select;
const { TextArea } = Input;

const ProcessIncidentModal = ({ visible, incident, onCancel, onSuccess }) => {
  const { isDarkMode } = useTheme();
  const [form] = Form.useForm();
  const [decision, setDecision] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [showInitialReportModal, setShowInitialReportModal] = useState(false);
  const [processedIncident, setProcessedIncident] = useState(null);
  const [initialReportSubmitted, setInitialReportSubmitted] = useState(false);
  const [attemptReportSubmitted, setAttemptReportSubmitted] = useState(false);

  // Set preselected decision and initial report status when modal is opened
  useEffect(() => {
    if (visible && incident?.preselectedDecision) {
      setDecision(incident.preselectedDecision);
      form.setFieldsValue({ decision: incident.preselectedDecision });
    }
    if (visible) {
      setInitialReportSubmitted(incident?.initial_report_submitted || false);
      setAttemptReportSubmitted(incident?.attempt_report_submitted || false);
      setProcessedIncident(incident);
    }
  }, [visible, incident]);

  const handleSubmit = async (toBeClosed = false) => {
    try {
      const values = await form.validateFields();
      const finalDecision = incident?.preselectedDecision || values.decision;
      
      const formData = new FormData();
      formData.append('decision', finalDecision);
      formData.append('content', values.content || '');
      formData.append('to_be_closed', toBeClosed.toString());
      
      fileList.forEach((file) => {
        formData.append('files', file.originFileObj);
      });
      
      await api.post(`/incidents/${incident.id}/process/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      message.success('Incident processed successfully');
      
      form.resetFields();
      setDecision(null);
      setFileList([]);
      onSuccess();
    } catch (error) {
      console.error('Processing error:', error);
      message.error('Failed to process incident');
    }
  };

  const handleInitialReportSuccess = () => {
    setShowInitialReportModal(false);
    setProcessedIncident(null);
    // Refresh incident data to show updated report status
    fetchFreshIncidentData();
  };

  const handleInitialReportCancel = () => {
    setShowInitialReportModal(false);
    setProcessedIncident(null);
  };

  const fetchFreshIncidentData = async () => {
    try {
      const response = await api.get(`/incidents/${incident.id}/`);
      const freshData = response.data;
      setProcessedIncident(freshData);
      setInitialReportSubmitted(freshData.initial_report_submitted || false);
      setAttemptReportSubmitted(freshData.attempt_report_submitted || false);
    } catch (error) {
      console.error('Error fetching fresh incident data:', error);
    }
  };

  const handleInitialReportClick = () => {
    setProcessedIncident(incident);
    setShowInitialReportModal(true);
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
        title={<span style={{ color: isDarkMode ? '#e0e0e0' : '#000000' }}>Process Incident</span>}
        open={visible}
        onCancel={() => {
          form.resetFields();
          setDecision(null);
          setFileList([]);
          onCancel();
        }}
        className={`process-incident-modal ${isDarkMode ? 'dark-mode' : ''}`}
        footer={[
          <Button key="cancel" onClick={() => {
            form.resetFields();
            setDecision(null);
            setFileList([]);
            onCancel();
          }}>
            Cancel
          </Button>,
          ...(decision === 'REJECTED' || incident?.preselectedDecision === 'REJECTED' ? [
            <Popconfirm
              key="review"
              title="Send incident back for review?"
              onConfirm={() => handleSubmit(false)}
              okText="Yes"
              cancelText="No"
            >
              <Button type="primary">
                Needs Review
              </Button>
            </Popconfirm>,
            <Popconfirm
              key="close"
              title="Request to close this incident?"
              onConfirm={() => handleSubmit(true)}
              okText="Yes"
              cancelText="No"
            >
              <Button type="primary">
                Request to Close
              </Button>
            </Popconfirm>
          ] : (decision === 'ATTEMPT' || incident?.preselectedDecision === 'ATTEMPT') ? [
            <Popconfirm
              key="confirm"
              title="Are you sure you want to process this incident with the selected decision?"
              onConfirm={() => handleSubmit(false)}
              okText="Yes"
              cancelText="No"
            >
              <Button type="primary">
                Process
              </Button>
            </Popconfirm>,

          ] : [
            <Popconfirm
              key="confirm"
              title="Are you sure you want to process this incident with the selected decision?"
              onConfirm={() => handleSubmit(false)}
              okText="Yes"
              cancelText="No"
            >
              <Button type="primary">
                Process
              </Button>
            </Popconfirm>
          ])
        ]}
        bodyStyle={{ 
          backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
          borderRadius: '8px',
          padding: '16px',
        }}
      >
        <div style={{ padding: '8px' }}>
          <Form form={form} layout="vertical">
            {/* Decision Selection Section */}
            {!incident?.preselectedDecision && (
              <div style={{
                marginBottom: '24px',
                padding: '16px',
                border: `1px solid ${isDarkMode ? '#444' : '#e8e8e8'}`,
                borderRadius: '8px',
                backgroundColor: isDarkMode ? '#1f1f1f' : '#fafafa'
              }}>
                <h4 style={{ 
                  color: isDarkMode ? '#e0e0e0' : '#333',
                  marginBottom: '12px',
                  fontSize: '14px',
                  fontWeight: '600'
                }}>Decision</h4>
                <Form.Item
                  name="decision"
                  rules={[{ required: true, message: 'Please select a decision!' }]}
                  style={{ marginBottom: 0 }}
                >
                  <Select 
                    placeholder="Select a decision" 
                    onChange={(value) => {
                      setDecision(value);
                      form.setFieldsValue({ content: undefined });
                    }}
                    style={{ 
                      backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                    }}
                  >
                    <Option value="ACCEPTED">Accepted</Option>
                    <Option value="REJECTED">Rejected</Option>
                    <Option value="ATTEMPT">Attempt</Option>
                  </Select>
                </Form.Item>
              </div>
            )}
            
            {/* Rejection Section */}
            {(decision === 'REJECTED' || incident?.preselectedDecision === 'REJECTED') && (
              <div style={{
                padding: '16px',
                border: `1px solid ${isDarkMode ? '#444' : '#e8e8e8'}`,
                borderRadius: '8px',
                backgroundColor: isDarkMode ? '#1f1f1f' : '#fafafa'
              }}>
                <h4 style={{ 
                  color: isDarkMode ? '#e0e0e0' : '#333',
                  marginBottom: '16px',
                  fontSize: '14px',
                  fontWeight: '600'
                }}>Rejection Details</h4>
                <Form.Item
                  name="content"
                  label={<span style={{ color: isDarkMode ? '#e0e0e0' : undefined }}>Rejection Reason</span>}
                  rules={[{ required: true, message: 'Please provide a rejection reason!' }]}
                >
                  <TextArea
                    placeholder="Enter rejection reason"
                    rows={4}
                    style={{
                      backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                      color: isDarkMode ? '#d0d0d0' : undefined,
                      borderColor: isDarkMode ? '#444' : undefined,
                    }}
                  />
                </Form.Item>
                <Form.Item
                  label={<span style={{ color: isDarkMode ? '#e0e0e0' : undefined }}>Attachments</span>}
                  style={{ marginBottom: 0 }}
                >
                  <Upload
                    multiple
                    fileList={fileList}
                    beforeUpload={() => false}
                    onChange={({ fileList }) => setFileList(fileList)}
                  >
                    <Button style={{
                      backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                      borderColor: isDarkMode ? '#444' : undefined,
                      color: isDarkMode ? '#d0d0d0' : undefined,
                    }}>Upload Files</Button>
                  </Upload>
                </Form.Item>
              </div>
            )}
          
            {/* Attempt Section */}
            {(decision === 'ATTEMPT' || incident?.preselectedDecision === 'ATTEMPT') && (
              <div style={{
                padding: '16px',
                border: `1px solid ${isDarkMode ? '#444' : '#e8e8e8'}`,
                borderRadius: '8px',
                backgroundColor: isDarkMode ? '#1f1f1f' : '#fafafa'
              }}>
                <h4 style={{ 
                  color: isDarkMode ? '#e0e0e0' : '#333',
                  marginBottom: '16px',
                  fontSize: '14px',
                  fontWeight: '600'
                }}>Attempt Details</h4>
                <Form.Item
                  name="content"
                  label={<span style={{ color: isDarkMode ? '#e0e0e0' : undefined }}>Attempt Reason</span>}
                  rules={[{ required: true, message: 'Please provide an attempt reason!' }]}
                >
                  <TextArea
                    placeholder="Enter attempt reason"
                    rows={4}
                    style={{
                      backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                      color: isDarkMode ? '#d0d0d0' : undefined,
                      borderColor: isDarkMode ? '#444' : undefined,
                    }}
                  />
                </Form.Item>
                <Form.Item
                  label={<span style={{ color: isDarkMode ? '#e0e0e0' : undefined }}>Attachments</span>}
                >
                  <Upload
                    multiple
                    fileList={fileList}
                    beforeUpload={() => false}
                    onChange={({ fileList }) => setFileList(fileList)}
                  >
                    <Button style={{
                      backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                      borderColor: isDarkMode ? '#444' : undefined,
                      color: isDarkMode ? '#d0d0d0' : undefined,
                    }}>Upload Files</Button>
                  </Upload>
                </Form.Item>
                
                {/* Initial Report Section */}
                <div style={{
                  marginTop: '16px',
                  paddingTop: '16px',
                  borderTop: `1px solid ${isDarkMode ? '#444' : '#e8e8e8'}`
                }}>
                  <h5 style={{ 
                    color: isDarkMode ? '#e0e0e0' : '#333',
                    marginBottom: '12px',
                    fontSize: '13px',
                    fontWeight: '500'
                  }}>Attempt Initial Report</h5>
                  <Button
                    type="default"
                    icon={<FileTextOutlined />}
                    onClick={handleInitialReportClick}
                    style={{
                      backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                      borderColor: isDarkMode ? '#444' : undefined,
                      color: isDarkMode ? '#d0d0d0' : undefined,
                    }}
                  >
                    {attemptReportSubmitted ? 'View/Edit Attempt Initial Report' : 'Submit Attempt Initial Report'}
                  </Button>
                </div>
              </div>
            )}
          </Form>
        </div>
      </Modal>
      
      {(decision === 'ATTEMPT' || incident?.preselectedDecision === 'ATTEMPT') ? (
        <SubmitAttemptInitialReportModal
          visible={showInitialReportModal}
          incident={processedIncident}
          onCancel={handleInitialReportCancel}
          onSuccess={handleInitialReportSuccess}
        />
      ) : (
        <SubmitInitialReportModal
          visible={showInitialReportModal}
          incident={processedIncident}
          onCancel={handleInitialReportCancel}
          onSuccess={handleInitialReportSuccess}
        />
      )}
    </ConfigProvider>
  );
};

export default ProcessIncidentModal;