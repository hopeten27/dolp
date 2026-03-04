import { Card, Input, Typography, Divider } from 'antd';

const { Text, Title } = Typography;

const GeneralInformation = ({ userData, isDarkMode }) => {
  return (
    <Card
      style={{
        borderRadius: '16px',
        boxShadow: isDarkMode ? '0 4px 15px rgba(0, 0, 0, 0.3)' : '0 4px 16px rgba(0, 0, 0, 0.08)',
        background: isDarkMode ? '#1a1a1a' : 'linear-gradient(145deg, #ffffff, #f8fafc)',
        padding: '28px',
        transition: 'all 0.3s ease',
        border: 'none',
        overflow: 'hidden',
        position: 'relative'
      }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 12px 32px rgba(0, 0, 0, 0.3)' : '0 12px 32px rgba(0, 0, 0, 0.15)')}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = isDarkMode ? '0 4px 15px rgba(0, 0, 0, 0.3)' : '0 4px 16px rgba(0, 0, 0, 0.08)')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>  
        <Title level={4} style={{ color: isDarkMode ? '#e0e0e0' : '#2B3674', margin: 0, fontWeight: '600' }}>Profile Information</Title>
        <Text style={{ color: isDarkMode ? '#a0a0a0' : '#6B7280', fontSize: '13px' }}>
          Last update: <Text strong style={{ color: isDarkMode ? '#d0d0d0' : '#4B5563' }}>{new Date(userData?.updated_at || Date.now()).toLocaleDateString()}</Text>
        </Text>
      </div>
      
      <Divider style={{ 
        margin: '0 0 24px 0',
        background: isDarkMode ? 'linear-gradient(to right, #303030, #3a3a3a, #303030)' : 'linear-gradient(to right, #e5e7eb, #d1d5db, #e5e7eb)',
      }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px', paddingTop: '8px' }}>
        <div>
          <div>
            <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>First Name</Text>
            <div style={{ 
              borderRadius: '10px', 
              padding: '12px 16px', 
              fontSize: '15px',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#f9fafb',
              color: isDarkMode ? '#e0e0e0' : '#1F2937',
              border: 'none',
              fontWeight: '500',
              boxShadow: isDarkMode ? 'inset 0 1px 2px rgba(0, 0, 0, 0.1)' : 'inset 0 1px 2px rgba(0, 0, 0, 0.02)'
            }}>
              {userData?.first_name || 'Not provided'}
            </div>
          </div>
        </div>
        <div>
          <div>
            <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>Last Name</Text>
            <div style={{ 
              borderRadius: '10px', 
              padding: '12px 16px', 
              fontSize: '15px',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#f9fafb',
              color: isDarkMode ? '#e0e0e0' : '#1F2937',
              border: 'none',
              fontWeight: '500',
              boxShadow: isDarkMode ? 'inset 0 1px 2px rgba(0, 0, 0, 0.1)' : 'inset 0 1px 2px rgba(0, 0, 0, 0.02)'
            }}>
              {userData?.last_name || 'Not provided'}
            </div>
          </div>
        </div>
        <div>
          <div>
            <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>Email</Text>
            <div style={{ 
              borderRadius: '10px', 
              padding: '12px 16px', 
              fontSize: '15px',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#f9fafb',
              color: isDarkMode ? '#e0e0e0' : '#1F2937',
              border: 'none',
              fontWeight: '500',
              boxShadow: isDarkMode ? 'inset 0 1px 2px rgba(0, 0, 0, 0.1)' : 'inset 0 1px 2px rgba(0, 0, 0, 0.02)'
            }}>
              {userData?.email || 'Not provided'}
            </div>
          </div>
        </div>
        <div>
          <div>
            <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>Username</Text>
            <div style={{ 
              borderRadius: '10px', 
              padding: '12px 16px', 
              fontSize: '15px',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#f9fafb',
              color: isDarkMode ? '#e0e0e0' : '#1F2937',
              border: 'none',
              fontWeight: '500',
              boxShadow: isDarkMode ? 'inset 0 1px 2px rgba(0, 0, 0, 0.1)' : 'inset 0 1px 2px rgba(0, 0, 0, 0.02)'
            }}>
              {userData?.username || 'Not provided'}
            </div>
          </div>
        </div>
        <div>
          <div>
            <Text style={{ display: 'block', color: isDarkMode ? '#a0a0a0' : '#4B5563', fontSize: '14px', marginBottom: '6px' }}>Role</Text>
            <div style={{ 
              borderRadius: '10px', 
              padding: '12px 16px', 
              fontSize: '15px',
              backgroundColor: isDarkMode ? '#2a2a2a' : '#f9fafb',
              color: isDarkMode ? '#e0e0e0' : '#1F2937',
              border: 'none',
              fontWeight: '500',
              boxShadow: isDarkMode ? 'inset 0 1px 2px rgba(0, 0, 0, 0.1)' : 'inset 0 1px 2px rgba(0, 0, 0, 0.02)'
            }}>
              {(userData?.role || '').replace('_', ' ')}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default GeneralInformation;