import React from 'react';
import InputModal from './InputModal';

const EditMessageModal = ({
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
    title={<span style={{ color: isDarkMode ? '#e1e1e1' : '#333' }}>Edit Message</span>}
    value={value}
    onChange={onChange}
    onOk={onOk}
    onCancel={onCancel}
    okText="Save"
    cancelText="Cancel"
    placeholder="Edit your message..."
    textarea
    styles={{
      content: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderRadius: '8px' },
      header: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', borderBottom: isDarkMode ? '1px solid #303030' : '1px solid #f0f0f0' },
      body: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff', padding: '20px' },
      footer: { backgroundColor: isDarkMode ? '#1f1f1f' : '#fff' },
      mask: { backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.45)' },
    }}
    {...rest}
  />
);

export default EditMessageModal; 