import { useState } from 'react';
import { Card, Input, Button, message, Typography, Divider } from 'antd';
import api from '../../api';

const { Text, Title } = Typography;

const ChangePassword = ({ isDarkMode, setActiveSection }) => {
  const [formData, setFormData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (formData.new_password !== formData.confirm_password) {
        message.error('New passwords do not match');
        return;
      }

      const response = await api.post('users/change-password/', {
        current_password: formData.current_password,
        new_password: formData.new_password,
      });

      if (response.status === 200) {
        message.success('Password changed successfully');
        setFormData({
          current_password: '',
          new_password: '',
          confirm_password: '',
        });
        
        // Redirect to general tab after successful password change
        if (setActiveSection) {
          setTimeout(() => setActiveSection('general'), 500);
        }
      }
    } catch (error) {
      console.error('Error changing password:', error);
      if (error.response?.data?.detail) {
        message.error(`Failed to change password: ${error.response.data.detail}`);
      } else {
        message.error('Failed to change password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      style={{
        borderRadius: '16px',
        boxShadow: isDarkMode ? '0 4px 15px rgba(0, 0, 0, 0.3)' : '0 4px 16px rgba(0, 0, 0, 0.08)',
        background: isDarkMode ? '#1a1a1a' : 'linear-gradient(145deg, #ffffff, #f8fafc)',
        padding: '28px',
        transition: 'all 0.3s ease',
        border: isDarkMode ? '1px solid #303030' : '1px solid #e5e7eb',
        overflow: 'hidden',
        position: 'relative'
      }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 12px 32px rgba(0, 0, 0, 0.3)' : '0 12px 32px rgba(0, 0, 0, 0.15)')}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 4px 15px rgba(0, 0, 0, 0.3)' : '0 4px 16px rgba(0, 0, 0, 0.08)')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>  
        <Title level={4} style={{ color: isDarkMode ? '#e0e0e0' : '#2B3674', margin: 0, fontWeight: '600' }}>Change Password</Title>
      </div>
      
      <Divider style={{ 
        margin: '0 0 24px 0',
        background: isDarkMode ? 'linear-gradient(to right, #303030, #3a3a3a, #303030)' : 'linear-gradient(to right, #e5e7eb, #d1d5db, #e5e7eb)',
      }} />
      {/* Error messages are displayed through Ant Design message system */}
      <div style={{ display: 'grid', gap: '24px', paddingTop: '8px' }}>
        <div>
          <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>Current Password</Text>
          <Input.Password
            name="current_password"
            value={formData.current_password}
            onChange={handleChange}
            placeholder="Enter current password"
            style={{
              borderRadius: '10px',
              padding: '12px',
              fontSize: '15px',
              transition: 'border-color 0.2s ease',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#fff',
              color: isDarkMode ? '#d0d0d0' : '#1F2937',
              border: isDarkMode ? '1px solid #3a3a3a' : '1px solid #d1d5db',
            }}
          />
        </div>
        <div>
          <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>New Password</Text>
          <Input.Password
            name="new_password"
            value={formData.new_password}
            onChange={handleChange}
            placeholder="Enter new password"
            style={{
              borderRadius: '10px',
              padding: '12px',
              fontSize: '15px',
              transition: 'border-color 0.2s ease',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#fff',
              color: isDarkMode ? '#d0d0d0' : '#1F2937',
              border: isDarkMode ? '1px solid #3a3a3a' : '1px solid #d1d5db',
            }}
          />
        </div>
        <div>
          <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>Confirm New Password</Text>
          <Input.Password
            name="confirm_password"
            value={formData.confirm_password}
            onChange={handleChange}
            placeholder="Confirm new password"
            style={{
              borderRadius: '10px',
              padding: '12px',
              fontSize: '15px',
              transition: 'border-color 0.2s ease',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#fff',
              color: isDarkMode ? '#d0d0d0' : '#1F2937',
              border: isDarkMode ? '1px solid #3a3a3a' : '1px solid #d1d5db',
            }}
          />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '32px' }}>
        <Button
          style={{
            backgroundColor: isDarkMode ? '#1890ff' : '#077EB9',
            color: '#fff',
            borderRadius: '10px',
            height: '44px',
            padding: '0 32px',
            fontSize: '15px',
            fontWeight: '600',
            border: 'none',
            transition: 'all 0.2s ease',
            boxShadow: isDarkMode ? '0 4px 12px rgba(0, 0, 0, 0.3)' : '0 4px 12px rgba(7, 126, 185, 0.25)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = isDarkMode ? '#40a9ff' : '#0590d0';
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = isDarkMode ? '0 6px 16px rgba(0, 0, 0, 0.4)' : '0 6px 16px rgba(7, 126, 185, 0.35)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = isDarkMode ? '#1890ff' : '#077EB9';
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = isDarkMode ? '0 4px 12px rgba(0, 0, 0, 0.3)' : '0 4px 12px rgba(7, 126, 185, 0.25)';
          }}
          onMouseDown={(e) => {
            e.currentTarget.style.transform = 'translateY(1px)';
            e.currentTarget.style.boxShadow = isDarkMode ? '0 2px 6px rgba(0, 0, 0, 0.3)' : '0 2px 6px rgba(7, 126, 185, 0.25)';
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = isDarkMode ? '0 4px 12px rgba(0, 0, 0, 0.3)' : '0 4px 12px rgba(7, 126, 185, 0.25)';
          }}
          onClick={handleSubmit}
          loading={loading}
        >
          Update Password
        </Button>
      </div>
    </Card>
  );
};

export default ChangePassword;