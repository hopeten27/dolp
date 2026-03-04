import React from 'react';
import { Modal, Input, Select, Avatar, Badge, Spin, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';
const { Text } = Typography;

const CreateGroupModal = ({
  open,
  groupName,
  onGroupNameChange,
  members,
  onMembersChange,
  users = [],
  onOk,
  onCancel,
  loading = false,
  isDarkMode = false,
  ...rest
}) => (
  <Modal
    open={open}
    title={<span style={{ color: isDarkMode ? '#e1e1e1' : '#333', fontSize: '1.25rem', fontWeight: 600 }}>Create New Group</span>}
    onOk={onOk}
    onCancel={onCancel}
    okText="Create Group"
    confirmLoading={loading}
    width={400}
    centered
    styles={{
      content: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderRadius: '16px' },
      header: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderBottom: isDarkMode ? '1px solid #303030' : '1px solid #f0f0f0', borderRadius: '16px 16px 0 0' },
      body: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', padding: '20px' },
      footer: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderRadius: '0 0 16px 16px' },
      mask: { backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.45)' },
    }}
    {...rest}
  >
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: isDarkMode ? '#a1a1a1' : '#666', marginBottom: '0.5rem' }}>Group Name</label>
      <Input
        placeholder="Enter a group name"
        value={groupName}
        onChange={onGroupNameChange}
        style={{ backgroundColor: isDarkMode ? '#141414' : '#fff', color: isDarkMode ? '#e1e1e1' : '#333', borderColor: isDarkMode ? '#434343' : '#d9d9d9', borderRadius: '12px', height: '40px', padding: '0 12px' }}
      />
    </div>
    <div>
      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: isDarkMode ? '#a1a1a1' : '#666', marginBottom: '0.5rem' }}>Add Members</label>
      <Select
        showSearch
        mode="multiple"
        placeholder="Select member..."
        value={members}
        onChange={onMembersChange}
        loading={loading}
        optionFilterProp="label"
        filterOption={(input, option) => (option.label || '').toLowerCase().includes(input.toLowerCase())}
        style={{ width: '100%', backgroundColor: isDarkMode ? '#141414' : '#fff', color: isDarkMode ? '#e1e1e1' : '#333' }}
        dropdownStyle={{ backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderColor: isDarkMode ? '#434343' : '#d9d9d9' }}
        popupClassName={isDarkMode ? 'ant-select-dropdown-dark' : ''}
        dropdownRender={menu => (
          <div>
            {menu}
            {loading && <div style={{ padding: 8, textAlign: 'center' }}><Spin size="small" /></div>}
          </div>
        )}
        optionLabelProp="label"
      >
        {users.map(user => (
          <Select.Option
            key={user.id}
            value={user.id}
            label={`${user.username} ${user.first_name} ${user.last_name} ${user.role}`}
          >
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <Badge dot status={user.is_online ? 'success' : 'default'} offset={[-1, 35]}>
                <Avatar src={user.photo} size="large" icon={<UserOutlined />} />
              </Badge>
              <div style={{ marginLeft: 8 }}>
                <Text strong style={{ color: isDarkMode ? '#8a8a8a' : '#8c8c8c' }}>{user.username}</Text>
                <br />
                <Text type="secondary" style={{ color: isDarkMode ? '#a1a1a1' : '#666' }}>{user.first_name} {user.last_name}</Text>
                {user.role && (
                  <Text type="secondary" style={{ marginLeft: 8, color: isDarkMode ? '#8a8a8a' : '#8c8c8c' }}>{user.role}</Text>
                )}
              </div>
            </div>
          </Select.Option>
        ))}
      </Select>
    </div>
  </Modal>
);

export default CreateGroupModal; 