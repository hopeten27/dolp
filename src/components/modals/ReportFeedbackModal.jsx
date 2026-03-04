import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Modal, Form, Input, Button, List, Avatar, Typography, Divider, message, Space, Tooltip } from 'antd';
import { SendOutlined, UserOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import moment from 'moment';
import { useTheme } from '../../context/ThemeContext';
import api from '../../api';
import { AuthContext } from '../../context/AuthContext';

const { TextArea } = Input;
const { Text } = Typography;

const ReportFeedbackModal = ({ visible, reportId, reportType, onCancel, onSuccess, incident }) => {
  const { isDarkMode } = useTheme();
  const [form] = Form.useForm();
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingFeedbackId, setEditingFeedbackId] = useState(null);
  const { user } = useContext(AuthContext);

  // Fetch feedback when modal opens
  const fetchFeedback = useCallback(async () => {
    if (!reportId) return;
    setLoading(true);
    try {
      const endpoint = reportType === 'initial' 
        ? `/initial-report-feedback/?report_id=${reportId}`
        : `/final-report-feedback/?report_id=${reportId}`;
      const response = await api.get(endpoint);
      const data = Array.isArray(response.data) ? response.data : response.data?.results || [];
      const sortedFeedback = [...data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setFeedbackList(sortedFeedback);
    } catch (error) {
      console.error(`Error fetching ${reportType} report feedback:`, error);
      message.error('Failed to load feedback');
    } finally {
      setLoading(false);
    }
  }, [reportId, reportType]);

  useEffect(() => {
    if (visible && reportId) {
      fetchFeedback();
    }
  }, [visible, reportId, reportType, fetchFeedback]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const endpoint = reportType === 'initial' 
        ? '/initial-report-feedback/' 
        : '/final-report-feedback/';
      const payload = {
        report_id: reportId,
        content: values.content,
        user_id: user?.user_id,
      };
      if (editingFeedbackId) {
        await api.put(`${endpoint}${editingFeedbackId}/`, { ...payload, id: editingFeedbackId });
        message.success('Feedback updated successfully');
        setEditingFeedbackId(null);
      } else {
        await api.post(endpoint, payload);
        message.success('Feedback submitted successfully');
      }
      form.resetFields();
      fetchFeedback();
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error submitting feedback:', error);
      message.error('Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (feedback) => {
    form.setFieldsValue({ content: feedback.content });
    setEditingFeedbackId(feedback.id);
  };

  const handleDelete = async (feedbackId) => {
    try {
      setLoading(true);
      const endpoint = reportType === 'initial' 
        ? `/initial-report-feedback/${feedbackId}/` 
        : `/final-report-feedback/${feedbackId}/`;
      await api.delete(endpoint);
      message.success('Feedback deleted successfully');
      fetchFeedback();
    } catch (error) {
      console.error('Error deleting feedback:', error);
      message.error('Failed to delete feedback');
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = () => {
    form.resetFields();
    setEditingFeedbackId(null);
  };

  return (
    <Modal
      title={`${reportType === 'initial' ? 'Initial' : 'Final'} Report Feedback`}
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={700}
      className={isDarkMode ? 'dark-mode' : ''}
      wrapClassName={isDarkMode ? 'dark-mode-wrapper' : ''}
      data-theme={isDarkMode ? 'dark' : 'light'}
    >
      <div style={{ maxHeight: '60vh', overflowY: 'auto', marginBottom: '20px' }}>
        {feedbackList.length > 0 ? (
          <List
            itemLayout="vertical"
            dataSource={feedbackList}
            loading={loading}
            renderItem={item => {
              const isCurrentUser = item.user_id === user?.user_id;
              return (
                <List.Item
                  key={item.id}
                  style={{
                    backgroundColor: isDarkMode ? '#1f1f1f' : '#f5f5f5',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '12px',
                    border: `1px solid ${isDarkMode ? '#303030' : '#e8e8e8'}`
                  }}
                  actions={isCurrentUser ? [
                    <Space>
                      <Button 
                        type="text" 
                        icon={<EditOutlined />} 
                        onClick={() => handleEdit(item)}
                        size="small"
                      >
                        Edit
                      </Button>
                      <Button 
                        type="text" 
                        danger 
                        icon={<DeleteOutlined />} 
                        onClick={() => handleDelete(item.id)}
                        size="small"
                      >
                        Delete
                      </Button>
                    </Space>
                  ] : []}
                >
                  <div style={{ display: 'flex', gap: 12 }}>
  <Avatar 
    icon={<UserOutlined />} 
    style={{ backgroundColor: isCurrentUser ? '#1890ff' : '#ccc' }}
  />
  <div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Text strong style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
        {item.username || 'Anonymous'}
      </Text>
      <span style={{ fontSize: 12, color: isDarkMode ? '#999' : '#999' }}>
        <Tooltip title={moment(item.created_at).format('YYYY-MM-DD HH:mm:ss')}>
          {moment(item.created_at).fromNow()}
        </Tooltip>
      </span>
    </div>
    <div style={{ color: isDarkMode ? '#d0d0d0' : undefined, whiteSpace: 'pre-wrap' }}>
      {item.content}
    </div>
  </div>
</div>
                </List.Item>
              );
            }}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '20px', color: isDarkMode ? '#d0d0d0' : undefined }}>
            {loading ? <div>Loading feedback...</div> : <div>No feedback yet</div>}
          </div>
        )}
      </div>
      {incident?.status !== 'COMPLETED' && !(user?.role === 'IR_ANALYST' && incident?.status === 'REPORT_SUBMITTED') && (
        <>
          <Divider style={{ borderColor: isDarkMode ? '#303030' : undefined }} />
          <Form form={form} onFinish={handleSubmit}>
            <Form.Item
              name="content"
              rules={[{ required: true, message: 'Please enter your feedback' }]}
            >
              <TextArea 
                rows={4} 
                placeholder="Enter your feedback here..."
                style={{ 
                  backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                  color: isDarkMode ? '#d0d0d0' : undefined,
                  borderColor: isDarkMode ? '#444' : undefined
                }}
              />
            </Form.Item>
            <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
              {editingFeedbackId && (
                <Button 
                  onClick={cancelEdit} 
                  style={{ marginRight: 8 }}
                  disabled={submitting}
                >
                  Cancel
                </Button>
              )}
              <Button 
                type="primary" 
                htmlType="submit" 
                loading={submitting}
                icon={<SendOutlined />}
              >
                {editingFeedbackId ? 'Update Feedback' : 'Submit Feedback'}
              </Button>
            </Form.Item>
          </Form>
        </>
      )}
    </Modal>
  );
};

export default ReportFeedbackModal;
