import React from 'react';
import InputModal from './InputModal';

const RenameGroupModal = ({
  open,
  value,
  onChange,
  onOk,
  onCancel,
  isDarkMode = false,
  ...rest
}) => (
  <InputModal
    open={open}
    title={<span style={{ color: isDarkMode ? '#e1e1e1' : '#333' }}>Rename Group</span>}
    value={value}
    onChange={onChange}
    onOk={onOk}
    onCancel={onCancel}
    okText="Save"
    cancelText="Cancel"
    placeholder="Enter new group name"
    styles={{
      content: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderRadius: '12px' },
      header: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff' },
      body: { backgroundColor: isDarkMode ? '#232323' : '#fff', padding: '24px 12px 16px 12px', textAlign: 'center' },
      footer: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff' },
      mask: { backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.45)' },
    }}
    {...rest}
  />
);

export default RenameGroupModal; 