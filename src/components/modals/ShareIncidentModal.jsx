import React, { useState, useEffect } from 'react';
import { Modal, Select, Input, Button, Spin, message } from 'antd';
import { ShareAltOutlined, UserOutlined } from '@ant-design/icons';
import { useTheme } from '../../context/ThemeContext';
import { fetchUsers, shareIncident } from '../../services/incidentUtils';

const { TextArea } = Input;

const ShareIncidentModal = ({ visible, incident, onCancel, onSuccess }) => {
  const { isDarkMode } = useTheme();
  const [userOptions, setUserOptions] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingUsers, setFetchingUsers] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedUsers([]);
      setMessageText('');
      setFetchingUsers(true);
      fetchUsers()
        .then(users => {
          setUserOptions(users.map(u => ({
            label: `${u.first_name || ''} ${u.last_name || ''} (${u.username})`,
            value: u.id,
            key: u.id,
            icon: <UserOutlined />
          })));
        })
        .catch(() => message.error('Failed to load users'))
        .finally(() => setFetchingUsers(false));
    }
  }, [visible]);

  const handleShare = async () => {
    if (!selectedUsers.length) {
      message.warning('Please select at least one user');
      return;
    }
    setLoading(true);
    try {
      await shareIncident(incident.id, selectedUsers, messageText);
      message.success('Incident shared successfully');
      setLoading(false);
      if (onSuccess) onSuccess();
      if (onCancel) onCancel();
    } catch (err) {
      message.error(err?.response?.data?.error || 'Failed to share incident');
      setLoading(false);
    }
  };

  return (
    <Modal
      open={visible}
      title={<span style={{ color: isDarkMode ? '#e1e1e1' : '#222', display: 'flex', alignItems: 'center', gap: 8 }}><ShareAltOutlined /> Share Incident</span>}
      onCancel={onCancel}
      onOk={handleShare}
      okText="Share"
      cancelText="Cancel"
      confirmLoading={loading}
      centered
      width={420}
      styles={{
        content: { backgroundColor: isDarkMode ? '#181c24' : '#fff' },
        header: { backgroundColor: isDarkMode ? '#181c24' : '#fff', color: isDarkMode ? '#e1e1e1' : '#222' },
        body: { backgroundColor: isDarkMode ? '#181c24' : '#fff', color: isDarkMode ? '#e1e1e1' : '#222' },
        footer: { backgroundColor: isDarkMode ? '#181c24' : '#fff' },
      }}
    >
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: isDarkMode ? '#e1e1e1' : '#222', fontWeight: 500 }}>Select users to share with:</label>
        <Select
          mode="multiple"
          showSearch
          allowClear
          placeholder="Search and select users"
          value={selectedUsers}
          onChange={setSelectedUsers}
          options={userOptions}
          loading={fetchingUsers}
          style={{ width: '100%', marginTop: 8 }}
          optionLabelProp="label"
        />
      </div>
      <div style={{ marginBottom: 8 }}>
        <label style={{ color: isDarkMode ? '#e1e1e1' : '#222', fontWeight: 500 }}>Optional message:</label>
        <TextArea
          value={messageText}
          onChange={e => setMessageText(e.target.value)}
          rows={3}
          placeholder="Add a message (optional)"
          style={{ marginTop: 8 }}
        />
      </div>
    </Modal>
  );
};

export default ShareIncidentModal; 