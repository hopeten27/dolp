import { useState } from 'react';
import { Card, message, Typography, Divider, Avatar } from 'antd';
import { CameraOutlined, LoadingOutlined, UserOutlined } from '@ant-design/icons';
import api from '../../api';

const { Text, Title } = Typography;

const ProfileImageSection = ({ avatarUrl, onPhotoChange, userData, isDarkMode }) => {
  const [loading, setLoading] = useState(false);
  const apiUrl = import.meta.env.VITE_APP_API_URL;

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('You can only upload image files!');
      return;
    }

    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('Image must be smaller than 5MB!');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('photo', file);

      const response = await api.post('users/me/upload-photo/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data && response.data.photo) {
        onPhotoChange(response.data.photo);
        message.success('Profile photo updated successfully');
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
      message.error('Failed to update profile photo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      style={{
        borderRadius: '16px',
        boxShadow: isDarkMode ? '0 8px 20px rgba(0, 0, 0, 0.2)' : '0 8px 20px rgba(0, 0, 0, 0.06)',
        background: isDarkMode 
          ? 'linear-gradient(145deg, #1c1c1c, #121212)' 
          : 'linear-gradient(145deg, #ffffff, #f8fafc)',
        marginBottom: '16px',
        transition: 'all 0.3s ease',
        border: 'none',
        backdropFilter: 'blur(10px)',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 12px 28px rgba(0, 0, 0, 0.25)' : '0 12px 28px rgba(0, 0, 0, 0.08)')}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 8px 20px rgba(0, 0, 0, 0.2)' : '0 8px 20px rgba(0, 0, 0, 0.06)')}
      id="tour-profile-avatar-section"
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', padding: '8px' }}>
        <div style={{ position: 'relative' }}>
          <Avatar
            src={avatarUrl ? `${apiUrl}${avatarUrl}` : null}
            icon={!avatarUrl && <UserOutlined />}
            size={160}
            style={{
              backgroundColor: isDarkMode ? '#303030' : '#f0f0f0',
              border: `4px solid ${isDarkMode ? '#1c1c1c' : '#ffffff'}`,
              boxShadow: isDarkMode ? '0 4px 12px rgba(0, 0, 0, 0.3)' : '0 4px 12px rgba(0, 0, 0, 0.1)',
              transition: 'all 0.3s ease',
              fontSize: '60px',
              color: isDarkMode ? '#666' : '#999',
            }}
          />
          <label
            htmlFor="photo-upload"
            style={{
              position: 'absolute',
              bottom: '8px',
              right: '8px',
              backgroundColor: isDarkMode ? '#303030' : '#2B3674',
              borderRadius: '50%',
              width: '28px',
              height: '28px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              border: `2px solid ${isDarkMode ? '#1a1a1a' : '#fff'}`,
              transition: 'transform 0.2s ease',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.1)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            {loading ? (
              <LoadingOutlined style={{ color: isDarkMode ? '#d0d0d0' : '#fff', fontSize: '14px' }} />
            ) : (
              <CameraOutlined style={{ color: isDarkMode ? '#d0d0d0' : '#fff', fontSize: '14px' }} />
            )}
            <input
              id="photo-upload"
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleUpload}
              disabled={loading}
            />
          </label>
        </div>
        <Divider style={{ 
          margin: '20px 0 16px 0',
          background: isDarkMode ? 'linear-gradient(to right, #303030, #3a3a3a, #303030)' : 'linear-gradient(to right, #e5e7eb, #d1d5db, #e5e7eb)',
          width: '80%'
        }} />
        
        <Title level={4} style={{ 
          margin: '0 0 4px 0', 
          color: isDarkMode ? '#e0e0e0' : '#2B3674', 
          fontWeight: '600',
          textAlign: 'center'
        }}>
          {userData?.username || 'Loading...'}
        </Title>
        
        <Text style={{ 
          color: isDarkMode ? '#a0a0a0' : '#6B7280', 
          fontSize: '14px', 
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <UserOutlined style={{ fontSize: '12px' }} />
          {(userData?.role || '').replace('_', ' ')}
        </Text>
      </div>
    </Card>
  );
};

export default ProfileImageSection;