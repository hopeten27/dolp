import React from 'react';
import { Modal, Input } from 'antd';

const InputModal = ({
  open,
  title,
  value,
  onChange,
  onOk,
  onCancel,
  okText = 'Save',
  cancelText = 'Cancel',
  okButtonProps = {},
  cancelButtonProps = {},
  placeholder = '',
  autoSize,
  textarea = false,
  styles = {},
  ...rest
}) => (
  <Modal
    open={open}
    title={title}
    onOk={onOk}
    onCancel={onCancel}
    okText={okText}
    cancelText={cancelText}
    okButtonProps={okButtonProps}
    cancelButtonProps={cancelButtonProps}
    styles={styles}
    {...rest}
  >
    {textarea ? (
      <Input.TextArea
        value={value}
        onChange={onChange}
        autoSize={autoSize || { minRows: 3, maxRows: 6 }}
        placeholder={placeholder}
        style={{ marginTop: 8 }}
      />
    ) : (
      <Input
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        style={{ marginTop: 8 }}
      />
    )}
  </Modal>
);

export default InputModal; 