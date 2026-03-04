import React from 'react';
import { Modal, Button, Typography, ConfigProvider, theme } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const SystemNotificationPopup = ({ notification, onClose, isDarkMode }) => {
  if (!notification) return null;

  // Extract title and message from system notification
  const message = notification.message || '';
  const titleMatch = message.match(/^System Update: (.+?) - (.+)$/);
  const title = titleMatch ? titleMatch[1] : 'System Update';
  const content = titleMatch ? titleMatch[2] : message;

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorBgContainer: isDarkMode ? '#1f1f1f' : '#ffffff',
          colorText: isDarkMode ? '#e0e0e0' : '#000000',
          colorBorderSecondary: isDarkMode ? '#303030' : '#f0f0f0',
          borderRadius: 12,
        },
      }}
    >
      <Modal
        open={true}
        onCancel={onClose}
        footer={null}
        closable={false}
        centered
        width={420}
        styles={{
          mask: { backgroundColor: 'rgba(0, 0, 0, 0.6)' },
          content: {
            borderRadius: '16px',
            padding: 0,
            overflow: 'hidden',
            boxShadow: isDarkMode 
              ? '0 20px 40px rgba(0, 0, 0, 0.4)' 
              : '0 20px 40px rgba(0, 0, 0, 0.15)',
          }
        }}
      >
        <div style={{ 
          padding: '32px 24px',
          textAlign: 'center',
          background: isDarkMode 
            ? 'linear-gradient(135deg, #1f1f1f 0%, #2a2a2a 100%)'
            : 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
        }}>
          <div style={{ 
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #1890ff 0%, #40a9ff 100%)',
              borderRadius: '50%',
              width: '72px',
              height: '72px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(24, 144, 255, 0.3)',
            }}>
              <BellOutlined style={{ fontSize: '32px', color: '#fff' }} />
            </div>
          </div>
          
          <Title 
            level={3} 
            style={{ 
              color: isDarkMode ? '#ffffff' : '#1a237e',
              marginBottom: '16px',
              fontWeight: 600,
              fontSize: '24px'
            }}
          >
            {title}
          </Title>
          
          <Text 
            style={{ 
              color: isDarkMode ? '#b0b0b0' : '#666666',
              fontSize: '16px',
              lineHeight: '1.6',
              display: 'block',
              marginBottom: '28px'
            }}
          >
            {content}
          </Text>
          
          <Button 
            type="primary" 
            icon={<CheckOutlined />}
            onClick={onClose}
            size="large"
            style={{
              height: '48px',
              paddingLeft: '24px',
              paddingRight: '24px',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: 500,
              background: 'linear-gradient(135deg, #1890ff 0%, #40a9ff 100%)',
              border: 'none',
              boxShadow: '0 4px 12px rgba(24, 144, 255, 0.3)',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 16px rgba(24, 144, 255, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 12px rgba(24, 144, 255, 0.3)';
            }}
          >
            Got it
          </Button>
        </div>
      </Modal>
    </ConfigProvider>
  );
};

export default SystemNotificationPopup;