import { useState, useEffect, useContext } from 'react';
import { Card, Typography, Divider } from 'antd';
import { UserOutlined, EditOutlined, LockOutlined } from '@ant-design/icons';
import { AuthContext } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../api';

// Import modularized components
import ProfileImageSection from './ProfileImageSection';
import GeneralInformation from './GeneralInformation';
import EditProfile from './EditProfile';
import ChangePassword from './ChangePassword';

const { Title, Text } = Typography;

const GeneralInfoSection = ({ activeSection, setActiveSection, isDarkMode }) => {
  // Common button styles
  const getButtonStyle = (section) => ({
    width: '100%',
    borderRadius: '12px',
    color: isDarkMode ? '#e0e0e0' : '#2B3674',
    backgroundColor: activeSection === section 
      ? (isDarkMode ? 'rgba(24, 144, 255, 0.8)' : 'rgba(75, 179, 224, 0.8)') 
      : (isDarkMode ? 'rgba(42, 42, 42, 0.6)' : 'rgba(241, 245, 249, 0.8)'),
    border: 'none',
    padding: '12px 16px',
    fontWeight: '600',
    transition: 'all 0.2s ease',
    boxShadow: isDarkMode ? '0 2px 8px rgba(0, 0, 0, 0.2)' : '0 2px 8px rgba(0, 0, 0, 0.05)',
    textAlign: 'left',
    display: 'flex',
    justifyContent: 'flex-start',
    alignItems: 'center',
    cursor: 'pointer',
    backdropFilter: 'blur(10px)',
    fontSize: '15px',
    letterSpacing: '0.3px',
  });

  // Common mouse event handlers
  const handleMouseEnter = (e, section) => {
    if (activeSection !== section) {
      e.currentTarget.style.backgroundColor = isDarkMode ? 'rgba(58, 58, 58, 0.7)' : 'rgba(226, 232, 240, 0.8)';
      e.currentTarget.style.transform = 'translateY(-2px)';
    }
  };

  const handleMouseLeave = (e, section) => {
    if (activeSection !== section) {
      e.currentTarget.style.backgroundColor = isDarkMode ? 'rgba(42, 42, 42, 0.6)' : 'rgba(241, 245, 249, 0.8)';
      e.currentTarget.style.transform = 'translateY(0)';
    }
  };

  const handleMouseDown = (e) => {
    e.currentTarget.style.boxShadow = isDarkMode ? '0 1px 3px rgba(0, 0, 0, 0.2)' : '0 1px 3px rgba(0, 0, 0, 0.05)';
    e.currentTarget.style.transform = 'translateY(1px)';
  };

  const handleMouseUp = (e) => {
    e.currentTarget.style.boxShadow = isDarkMode ? '0 2px 8px rgba(0, 0, 0, 0.2)' : '0 2px 8px rgba(0, 0, 0, 0.05)';
    e.currentTarget.style.transform = 'translateY(0)';
  };

  // Icon styles
  const iconStyle = {
    marginRight: '12px',
    fontSize: '18px',
    color: activeSection === 'general' ? (isDarkMode ? '#ffffff' : '#2B3674') : (isDarkMode ? '#a0a0a0' : '#4B5563')
  };

  return (
    <Card
      style={{
        borderRadius: '16px',
        boxShadow: isDarkMode ? '0 8px 20px rgba(0, 0, 0, 0.2)' : '0 8px 20px rgba(0, 0, 0, 0.06)',
        background: isDarkMode 
          ? 'linear-gradient(145deg, #1c1c1c, #121212)' 
          : 'linear-gradient(145deg, #ffffff, #f8fafc)',
        padding: '20px',
        transition: 'all 0.3s ease',
        border: 'none',
        backdropFilter: 'blur(10px)',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 12px 28px rgba(0, 0, 0, 0.25)' : '0 12px 28px rgba(0, 0, 0, 0.08)')}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 8px 20px rgba(0, 0, 0, 0.2)' : '0 8px 20px rgba(0, 0, 0, 0.06)')}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <button
          style={getButtonStyle('general')}
          onClick={() => setActiveSection('general')}
          onMouseEnter={(e) => handleMouseEnter(e, 'general')}
          onMouseLeave={(e) => handleMouseLeave(e, 'general')}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          id="tour-profile-general-btn"
        >
          <UserOutlined style={{...iconStyle, color: activeSection === 'general' ? (isDarkMode ? '#ffffff' : '#2B3674') : (isDarkMode ? '#a0a0a0' : '#4B5563')}} />
          General Information
        </button>
        <button
          style={getButtonStyle('edit')}
          onClick={() => setActiveSection('edit')}
          onMouseEnter={(e) => handleMouseEnter(e, 'edit')}
          onMouseLeave={(e) => handleMouseLeave(e, 'edit')}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          id="tour-profile-edit-btn"
        >
          <EditOutlined style={{...iconStyle, color: activeSection === 'edit' ? (isDarkMode ? '#ffffff' : '#2B3674') : (isDarkMode ? '#a0a0a0' : '#4B5563')}} />
          Edit Profile
        </button>
        <button
          style={getButtonStyle('password')}
          onClick={() => setActiveSection('password')}
          onMouseEnter={(e) => handleMouseEnter(e, 'edit')}
          onMouseLeave={(e) => handleMouseLeave(e, 'password')}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          id="tour-profile-password-btn"
        >
          <LockOutlined style={{...iconStyle, color: activeSection === 'password' ? (isDarkMode ? '#ffffff' : '#2B3674') : (isDarkMode ? '#a0a0a0' : '#4B5563')}} />
          Change Password
        </button>
      </div>
    </Card>
  );
};

const ProfileDetail = () => {
  const { updateUserPhoto, updateUserProfile } = useContext(AuthContext);
  const { isDarkMode } = useTheme();
  const [userData, setUserData] = useState(null);
  const [activeSection, setActiveSection] = useState('general');
  const [avatarUrl, setAvatarUrl] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await api.get('users/me/');
        setUserData(response.data);
        if (response.data.photo) {
          setAvatarUrl(response.data.photo);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, []);

  const handleProfileUpdate = (updatedData) => {
    setUserData(updatedData);
    updateUserProfile(updatedData);
    if (updatedData.photo) {
      updateUserPhoto(updatedData.photo);
    }
  };

  const handlePhotoChange = (photoUrl) => {
    setAvatarUrl(photoUrl);
    setUserData((prev) => ({ ...prev, photo: photoUrl }));
    updateUserPhoto(photoUrl);
  };

  if (!userData) {
    return <div>Loading...</div>;
  }

  return (
    <div style={{ 
      padding: '28px', 
      maxWidth: '100%',
      minHeight: '600px',
      height: 'auto',
      marginTop: '60px',
      overflow: 'auto',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-start',
      background: isDarkMode ? 'rgba(18, 18, 18, 0.4)' : 'rgba(248, 250, 252, 0.4)',
      backdropFilter: 'blur(10px)',
      borderRadius: '24px',
    }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>  
          <Title level={4} style={{ 
            color: isDarkMode ? '#e0e0e0' : '#2B3674', 
            margin: 0, 
            fontWeight: '600',
            letterSpacing: '0.3px'
          }}>User Profile</Title>
          {userData?.updated_at && (
            <Text style={{ color: isDarkMode ? '#a0a0a0' : '#6B7280', fontSize: '13px' }}>
              Last update: <Text strong style={{ color: isDarkMode ? '#d0d0d0' : '#4B5563' }}>
                {new Date(userData.updated_at).toLocaleDateString()}
              </Text>
            </Text>
          )}
        </div>
        
        <Divider style={{ 
          margin: '0 0 24px 0',
          background: isDarkMode ? 'linear-gradient(to right, #303030, #3a3a3a, #303030)' : 'linear-gradient(to right, #e5e7eb, #d1d5db, #e5e7eb)',
        }} />
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: '320px minmax(0, 1fr)',
          gap: '28px',
          minHeight: 'calc(100vh - 300px)'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <ProfileImageSection 
              avatarUrl={avatarUrl} 
              onPhotoChange={handlePhotoChange} 
              userData={userData} 
              isDarkMode={isDarkMode} 
              id="tour-profile-avatar-section"
            />
            <GeneralInfoSection 
              activeSection={activeSection} 
              setActiveSection={setActiveSection} 
              isDarkMode={isDarkMode} 
            />
          </div>
          <div style={{ overflowY: 'auto' }} id="tour-profile-content">
            {activeSection === 'general' && (
              <GeneralInformation 
                userData={userData} 
                isDarkMode={isDarkMode} 
              />
            )}
            {activeSection === 'edit' && (
              <EditProfile 
                userData={userData} 
                onProfileUpdate={handleProfileUpdate} 
                isDarkMode={isDarkMode} 
                setActiveSection={setActiveSection} 
              />
            )}
            {activeSection === 'password' && (
              <ChangePassword 
                isDarkMode={isDarkMode} 
                setActiveSection={setActiveSection} 
              />
            )}
          </div>
        </div>
      </div>
      {/* This empty div helps push content up and create space for footer */}
      <div style={{ height: '20px' }}></div>
    </div>
  );
};

export default ProfileDetail;