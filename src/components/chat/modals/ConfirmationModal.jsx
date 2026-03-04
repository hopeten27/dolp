import React from 'react';
import { Modal } from 'antd';

const ConfirmationModal = ({
  open,
  title,
  content,
  onOk,
  onCancel,
  okText = 'OK',
  cancelText = 'Cancel',
  okButtonProps = {},
  cancelButtonProps = {},
  centered = true,
  width = 360,
  styles = {},
  danger = false,
}) => (
  <Modal
    open={open}
    title={title}
    onOk={onOk}
    onCancel={onCancel}
    okText={okText}
    cancelText={cancelText}
    okButtonProps={{ danger, ...okButtonProps }}
    cancelButtonProps={cancelButtonProps}
    centered={centered}
    width={width}
    styles={styles}
  >
    {content}
  </Modal>
);

export default ConfirmationModal; 