import React, { useEffect } from 'react';
import { Form, Upload, Button, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';

const FileUpload = ({ fileList, setFileList, setUploadedFileContent, isDarkMode, isEditMode }) => {
  useEffect(() => {
    return () => {
      fileList.forEach(file => {
        if (file.url && file.url.startsWith('blob:')) {
          URL.revokeObjectURL(file.url);
        }
      });
    };
  }, [fileList]);

  const uploadProps = {
    name: 'file',
    accept: '.docx,.pdf,.rtf',
    beforeUpload: (file) => {
      const isValidType =
        file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        file.type === 'application/pdf' ||
        file.type === 'application/rtf' ||
        file.name.endsWith('.docx') ||
        file.name.endsWith('.pdf') ||
        file.name.endsWith('.rtf');
      if (!isValidType) {
        message.error('You can only upload DOCX, PDF, or RTF files!');
        return Upload.LIST_IGNORE;
      }

      const isLessThan10MB = file.size / 1024 / 1024 < 10;
      if (!isLessThan10MB) {
        message.error('File must be smaller than 10MB!');
        return Upload.LIST_IGNORE;
      }

      const fileWithUrl = {
        ...file,
        uid: file.uid || Date.now().toString(),
        name: file.name,
        status: 'done',
        url: URL.createObjectURL(file),
        originFileObj: file,
      };

      setFileList([fileWithUrl]);
      if (setUploadedFileContent) {
        setUploadedFileContent(fileWithUrl);
      }
      return false;
    },
    onRemove: () => {
      fileList.forEach(file => {
        if (file.url && file.url.startsWith('blob:')) {
          URL.revokeObjectURL(file.url);
        }
      });
      setFileList([]);
      if (setUploadedFileContent) {
        setUploadedFileContent(null);
      }
    },
    fileList,
    showUploadList: {
      showPreviewIcon: true,
      showRemoveIcon: isEditMode,
      showDownloadIcon: true,
    },
  };

  return (
    <Form.Item>
      {isEditMode && (
        <Upload {...uploadProps}>
          <Button
            icon={<UploadOutlined />}
            style={{
              backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
              color: isDarkMode ? '#d0d0d0' : undefined,
              borderColor: isDarkMode ? '#444' : undefined,
            }}
          >
            Upload DOCX, PDF or RTF File
          </Button>
        </Upload>
      )}
      {fileList.length > 0 && (
        <div
          style={{
            padding: 16,
            backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5',
            border: `1px solid ${isDarkMode ? '#444' : '#d9d9d9'}`,
            borderRadius: 4,
            marginTop: 16,
          }}
        >
          <p style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
            File: {fileList[0].name}
          </p>
        </div>
      )}
    </Form.Item>
  );
};

export default FileUpload;