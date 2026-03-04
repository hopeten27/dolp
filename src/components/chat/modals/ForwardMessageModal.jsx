import React from 'react';
import { Modal, Select, Button, Spin, Avatar } from 'antd';
import { SendOutlined, SaveOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';

const ForwardMessageModal = ({
  open,
  message,
  allChats = [],
  forwardTargetChat,
  setForwardTargetChat,
  forwardContent,
  setForwardContent,
  onOk,
  onCancel,
  okButtonProps = {},
  cancelButtonProps = {},
  loading = false,
  loadingChats = false,
  currentUser,
  isDarkMode,
}) => (
  <Modal
    title={<span style={{display:'flex',alignItems:'center',gap:8, color: isDarkMode ? '#e1e1e1' : '#222'}}><SendOutlined style={{color:'#1890ff'}}/> Forward Message</span>}
    open={open}
    onOk={onOk}
    onCancel={onCancel}
    okButtonProps={okButtonProps}
    cancelButtonProps={cancelButtonProps}
    width={420}
    centered
    styles={{
      content: { borderRadius: 16, background: isDarkMode ? '#181c24' : '#fff', color: isDarkMode ? '#e1e1e1' : '#222' },
      header: { borderRadius: '16px 16px 0 0', background: isDarkMode ? '#181c24' : '#fff', color: isDarkMode ? '#e1e1e1' : '#222' },
      body: { padding: 20, color: isDarkMode ? '#e1e1e1' : '#222' },
      footer: { borderRadius: '0 0 16px 16px', background: isDarkMode ? '#181c24' : '#fff', color: isDarkMode ? '#e1e1e1' : '#222' },
    }}
  >
    <div style={{ marginBottom: 16 }}>
      <b>Message:</b>
      <div style={{ background: isDarkMode ? '#232323' : '#f5f5f5', padding: 10, borderRadius: 8, marginTop: 4, fontSize: 14 }}>
        {message?.content}
      </div>
    </div>
    <div style={{ marginBottom: 16 }}>
      <b>Select chat to forward to:</b>
      <Select
        showSearch
        style={{ width: '100%', marginTop: 6 }}
        placeholder={loadingChats ? 'Loading chats...' : 'Select chat'}
        value={forwardTargetChat}
        onChange={setForwardTargetChat}
        optionFilterProp="label"
        filterOption={(input, option) => (option?.label || '').toLowerCase().includes(input.toLowerCase())}
        dropdownStyle={{ maxHeight: 350, overflowY: 'auto', borderRadius: 12, background: isDarkMode ? '#232323' : '#fff' }}
        listHeight={350}
        loading={loadingChats}
        notFoundContent={loadingChats ? <span style={{color: isDarkMode ? '#aaa' : '#888'}}>Loading...</span> : null}
        disabled={loadingChats}
      >
        {allChats.map(chat => {
          let label;
          if (chat.is_saved_messages) {
            label = 'Saved Messages';
          } else if (chat.is_group) {
            label = chat.name || `Group ${chat.id}`;
          } else {
            const other = chat.members?.find(m => m.user.id !== currentUser.id)?.user;
            label = other ? (other.first_name && other.last_name ? `${other.first_name} ${other.last_name}` : other.username) : chat.name || `Chat ${chat.id}`;
          }
          return (
            <Select.Option key={chat.id} value={chat.id} label={label} chat={chat}>
              {label}
            </Select.Option>
          );
        })}
      </Select>
    </div>
    {/* Show avatar and name of selected chat */}
    {forwardTargetChat && (() => {
      const chat = allChats.find(c => c.id === forwardTargetChat);
      if (!chat) return null;
      let avatar = null, name = '', sub = '', badge = null;
      if (chat.is_saved_messages) {
        avatar = <SaveOutlined style={{ color: '#fadb14', fontSize: 32 }} />;
        name = 'Saved Messages';
        sub = 'Only you';
        badge = <span style={{ background: '#fadb14', color: '#222', fontWeight: 600, fontSize: 12, borderRadius: 6, padding: '2px 8px', marginLeft: 8 }}>Saved</span>;
      } else if (chat.is_group) {
        avatar = <TeamOutlined style={{ color: '#1890ff', fontSize: 32 }} />;
        name = chat.name || `Group ${chat.id}`;
        sub = `${chat.members?.length || 0} members`;
        badge = <span style={{ background: '#1890ff', color: '#fff', fontWeight: 600, fontSize: 12, borderRadius: 6, padding: '2px 8px', marginLeft: 8 }}>Group</span>;
      } else {
        const other = chat.members?.find(m => m.user.id !== currentUser.id)?.user;
        avatar = other && other.photo ? (
          <Avatar src={other.photo} size={32} icon={<UserOutlined />} />
        ) : (
          <Avatar size={32} icon={<UserOutlined />} style={{ background: '#52c41a' }} />
        );
        name = other ? (other.first_name && other.last_name ? `${other.first_name} ${other.last_name}` : other.username) : chat.name || `Chat ${chat.id}`;
        sub = other ? other.username : 'Unknown User';
        badge = <span style={{ background: '#52c41a', color: '#fff', fontWeight: 600, fontSize: 12, borderRadius: 6, padding: '2px 8px', marginLeft: 8 }}>Direct</span>;
      }
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '16px 0 18px 0', padding: 12, borderRadius: 12, background: isDarkMode ? '#232323' : '#f5f5f5' }}>
          {avatar}
          <div>
            <div style={{ fontWeight: 700, fontSize: 17, color: isDarkMode ? '#e1e1e1' : '#222', display: 'flex', alignItems: 'center' }}>{name} {badge}</div>
            <div style={{ fontSize: 14, color: isDarkMode ? '#aaa' : '#888' }}>{sub}</div>
          </div>
        </div>
      );
    })()}
  </Modal>
);

export default ForwardMessageModal; 