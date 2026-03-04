import React from 'react';
import { Modal, Select, Avatar, Badge, Spin, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';
const { Text } = Typography;

const StartChatModal = ({
  open,
  users = [],
  value,
  onChange,
  onOk,
  onCancel,
  loading = false,
  isDarkMode = false,
  ...rest
}) => (
  <Modal
    open={open}
    title={<span style={{ color: isDarkMode ? '#e1e1e1' : '#333' }}>Start New Conversation</span>}
    onOk={onOk}
    onCancel={onCancel}
    okText="Start Chat"
    confirmLoading={loading}
    width={400}
    centered
    styles={{
      content: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff' },
      header: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderBottom: isDarkMode ? '1px solid #303030' : '1px solid #f0f0f0', color: isDarkMode ? '#e1e1e1' : '#333' },
      body: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', color: isDarkMode ? '#e1e1e1' : '#333' },
      footer: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff' },
      mask: { backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.45)' },
    }}
    {...rest}
  >
    <div style={{ marginBottom: 12 }}>
      <label className="block text-sm font-medium text-gray-500 mb-1">
        Who would you like to chat with?
      </label>
      <Select
        showSearch
        placeholder="Search users.."
        value={value}
        onChange={onChange}
        optionFilterProp="label"
        filterOption={(input, option) => (option.label || '').toLowerCase().includes(input.toLowerCase())}
        loading={loading}
        style={{ width: '100%', color: isDarkMode ? '#ffffff' : '#333', backgroundColor: isDarkMode ? '#2a2a2a' : '#ffffff' }}
        dropdownRender={menu => (
          <div>
            {menu}
            {loading && <div style={{ padding: 8, textAlign: 'center' }}><Spin size="small" /></div>}
          </div>
        )}
        optionLabelProp="label"
        dropdownStyle={{ backgroundColor: isDarkMode ? '#2a2a2a' : '#ffffff', color: isDarkMode ? '#ffffff' : '#333' }}
      >
        {users.map(user => (
          <Select.Option
            key={user.id}
            value={user.id}
            label={`${user.username} ${user.first_name} ${user.last_name} ${user.role}`}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '8px' }}>
              <Badge dot status={user.is_online ? 'success' : 'default'} offset={[-1, 35]}>
                <Avatar src={user.photo} size="large" icon={<UserOutlined />} />
              </Badge>
              <div style={{ marginLeft: 8 }}>
                <Text strong style={{ color: isDarkMode ? '#cccccc' : '#666666' }}>{user.username}</Text>
                {(user.first_name || user.last_name) && (
                  <Text type="secondary" style={{ marginLeft: 8, color: isDarkMode ? '#cccccc' : '#666666' }}>
                    {user.first_name} {user.last_name}
                  </Text>
                )}
                <div className="flex flex-col">
                  {user.role && (
                    <Text type="secondary" style={{ color: isDarkMode ? '#aaaaaa' : '#888888' }}>{user.role}</Text>
                  )}
                </div>
              </div>
            </div>
          </Select.Option>
        ))}
      </Select>
    </div>
  </Modal>
);

export default StartChatModal; 