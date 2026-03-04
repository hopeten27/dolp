import React from "react";
import { Modal, Button, Image, Typography } from "antd";
import { PaperClipOutlined, DownloadOutlined } from "@ant-design/icons";

const { Text } = Typography;

const AttachmentModal = ({
  visible,
  url,
  name,
  onClose,
  themeColors,
}) => {
  return (
    <Modal
      title={
        <span>
          <PaperClipOutlined /> {name}
        </span>
      }
      open={visible}
      onCancel={onClose}
      footer={[
        <Button
          key="download"
          type="primary"
          href={url}
          download
        >
          <DownloadOutlined /> Download
        </Button>,
        <Button
          key="close"
          onClick={onClose}
        >
          Close
        </Button>,
      ]}
      width={800}
    >
      {url && (
        <div style={{ textAlign: "center" }}>
          {url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
            <Image
              src={url}
              alt="Attachment"
              style={{ maxWidth: "100%", maxHeight: "500px" }}
              fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYzMPBHMDBsayhILEqEO4DxG0txmrERhM29nYGBddr//5/DGRjYNRkY/l7////39v///y4Dmn+LgeHANwDrkl1AuO+pmgAAADhlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAAqACAAQAAAABAAAAwqADAAQAAAABAAAAwwAAAAD9b/HnAAAHlklEQVR4Ae3dP3Ik1RnG4W+FgYxN"
            />
          ) : url.match(/\.(pdf)$/i) ? (
            <iframe
              title="Attachment PDF"
              src={url}
              style={{ width: "100%", height: 500, border: "none" }}
            />
          ) : (
            <div style={{ padding: "40px", textAlign: "center" }}>
              <PaperClipOutlined
                style={{
                  fontSize: "48px",
                  color: themeColors.textSecondary,
                }}
              />
              <div
                style={{
                  marginTop: "16px",
                  color: themeColors.text,
                }}
              >
                <Text>File preview not available</Text>
                <br />
                <Text type="secondary">
                  Click download to view the file
                </Text>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default AttachmentModal;