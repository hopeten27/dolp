import React from 'react';
import { Modal, Select, Avatar, Badge, Spin, Tag, Typography } from 'antd';
import { TeamOutlined, UserOutlined } from '@ant-design/icons';
const { Text } = Typography;

const AddMembersModal = ({
  open,
  users = [],
  selectedMembers = [],
  onChange,
  onOk,
  onCancel,
  loading = false,
  adding = false,
  groupName = '',
  isDarkMode = false,
  ...rest
}) => (
  <Modal
    open={open}
    title={<div style={{ color: isDarkMode ? '#e1e1e1' : '#333' }}><TeamOutlined style={{ marginRight: 8, color: isDarkMode ? '#a1a1a1' : '#666' }} />Add Members to Group</div>}
    onOk={onOk}
    onCancel={onCancel}
    okButtonProps={{ disabled: selectedMembers.length === 0, loading: adding, style: { background: isDarkMode ? '#177ddc' : '#1890ff', color: '#fff', border: 'none' } }}
    cancelButtonProps={{ style: { color: isDarkMode ? '#d9d9d9' : '#666', background: isDarkMode ? 'transparent' : '#fff', borderColor: isDarkMode ? '#434343' : '#d9d9d9' } }}
    confirmLoading={loading}
    okText={`Add ${selectedMembers.length} Member${selectedMembers.length !== 1 ? 's' : ''}`}
    width={450}
    styles={{
      content: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderRadius: '8px' },
      header: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderBottom: isDarkMode ? '1px solid #303030' : '1px solid #f0f0f0' },
      body: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', padding: '20px' },
      footer: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff' },
      mask: { backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.45)' },
    }}
    {...rest}
  >
    <div style={{ marginBottom: 16 }}>
      <Text style={{ color: isDarkMode ? '#a1a1a1' : '#666' }}>
        Select users to add to "{groupName}"
      </Text>
    </div>
    <Select
      showSearch
      mode="multiple"
      placeholder="Search and select members"
      value={selectedMembers}
      onChange={onChange}
      optionFilterProp="label"
      filterOption={(input, option) => (option.label || '').toLowerCase().includes(input.toLowerCase())}
      loading={loading}
      style={{ width: '100%', backgroundColor: isDarkMode ? '#141414' : '#fff', color: isDarkMode ? '#e1e1e1' : '#333' }}
      dropdownStyle={{ backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderColor: isDarkMode ? '#434343' : '#d9d9d9' }}
      dropdownRender={menu => (
        <div style={{ backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', color: isDarkMode ? '#e1e1e1' : '#333' }}>
          {menu}
          {loading && <div style={{ padding: 8, textAlign: 'center' }}><Spin size="small" /></div>}
        </div>
      )}
      optionLabelProp="label"
      notFoundContent={<div style={{ padding: 16, color: isDarkMode ? '#a1a1a1' : '#999', textAlign: 'center' }}>No users found</div>}
    >
      {users.map(u => (
        <Select.Option
          key={u.id}
          value={u.id}
          label={`${u.username} ${u.first_name} ${u.last_name} ${u.role}`}
        >
          <div style={{ display: 'flex', alignItems: 'center', padding: '8px 12px', backgroundColor: isDarkMode ? '#1f1f1f' : '#fff' }}>
            <Badge dot status={u.is_online ? 'success' : 'default'} offset={[-1, 35]}>
              <Avatar src={u.photo} size="large" icon={<UserOutlined />} />
            </Badge>
            <div style={{ marginLeft: 8 }}>
              <div style={{ color: isDarkMode ? '#e1e1e1' : '#333', fontWeight: 500 }}>{u.username}</div>
              {(u.first_name || u.last_name) && (
                <div style={{ color: isDarkMode ? '#a1a1a1' : '#666', fontSize: '0.875rem' }}>{u.first_name} {u.last_name}</div>
              )}
              {u.role && (
                <div style={{ color: isDarkMode ? '#8a8a8a' : '#8c8c8c', fontSize: '0.75rem' }}>{u.role}</div>
              )}
            </div>
          </div>
        </Select.Option>
      ))}
    </Select>
    {selectedMembers.length > 0 && (
      <div style={{ marginTop: 16 }}>
        <Text strong style={{ color: isDarkMode ? '#e1e1e1' : '#333' }}>Selected:</Text>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {selectedMembers.map(userId => {
            const user = users.find(u => u.id === userId);
            return user ? (
              <Tag
                key={user.id}
                closable
                onClose={() => onChange(selectedMembers.filter(id => id !== user.id))}
                style={{ display: 'flex', alignItems: 'center', background: isDarkMode ? '#434343' : '#f5f5f5', color: isDarkMode ? '#e1e1e1' : 'rgba(0, 0, 0, 0.65)', borderColor: isDarkMode ? '#434343' : '#d9d9d9' }}
              >
                <Avatar src={user.photo} size={20} style={{ marginRight: 4 }} icon={<UserOutlined />} />
                {user.username}
              </Tag>
            ) : null;
          })}
        </div>
      </div>
    )}
  </Modal>
);

export default AddMembersModal; 