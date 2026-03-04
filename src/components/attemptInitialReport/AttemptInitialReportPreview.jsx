import React, { useState } from 'react';
import { Modal, Button, Typography, Space, Card, message } from 'antd';
import { DownloadOutlined, FileOutlined, EyeOutlined, FilePdfOutlined } from '@ant-design/icons';
import DOMPurify from 'dompurify';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { generateReportPDF } from '../../utils/pdfGenerator';

const { Title, Text } = Typography;

const canEmbedFile = (filename) => {
  if (!filename) return false;
  const extension = filename.toLowerCase().split('.').pop();
  return ['pdf', 'jpg', 'jpeg', 'png', 'gif'].includes(extension);
};

const AttemptInitialReportPreview = ({ visible, onCancel = () => {}, report, isDarkMode }) => {
  const [showFileViewer, setShowFileViewer] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  if (!report) {
    return (
      <Modal
        title="Attempt Report Preview"
        open={visible}
        onCancel={onCancel}
        footer={[
          <Button key="close" onClick={onCancel}>
            Close
          </Button>
        ]}
      >
        <p>No attempt report data available for preview.</p>
      </Modal>
    );
  }
  
  const fileUrl = report.file_url || report.file;
  const canEmbed = report.file_name ? canEmbedFile(report.file_name) : false;
  
  const downloadAttachment = async () => {
    try {
      setIsDownloading(true);
      const reportData = {
        ...report,
        incident: report.incident || { id: report.incident }
      };
      await generateReportPDF(reportData, 'attempt-initial');
      message.success('PDF generated successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      message.error('Failed to generate PDF');
    } finally {
      setIsDownloading(false);
    }
  };

  const generatePDF = async () => {
    try {
      setIsGeneratingPDF(true);
      const reportData = {
        ...report,
        incident: report.incident || { id: report.incident }
      };
      await generateReportPDF(reportData, 'attempt-initial');
      message.success('PDF generated successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      message.error('Failed to generate PDF');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
          {showFileViewer ? `Viewing: ${report.file_name}` : 'Attempt Initial Report Preview'}
        </div>
      }
      open={visible}
      onCancel={() => {
        setShowFileViewer(false);
        onCancel();
      }}
      width={800}
      footer={[
        <Button key="close" onClick={onCancel}>
          Close
        </Button>,
        <Button
          key="pdf"
          type="default"
          icon={<FilePdfOutlined />}
          onClick={generatePDF}
          loading={isGeneratingPDF}
        >
          Download PDF
        </Button>,
      ]}
      bodyStyle={{
        backgroundColor: isDarkMode ? '#141414' : undefined,
        padding: '20px',
        maxHeight: '70vh',
        overflowY: 'auto',
      }}
      className={isDarkMode ? 'dark' : ''}
    >
      {showFileViewer && report.file_name && fileUrl ? (
        <div style={{ height: '65vh' }}>
          {canEmbed ? (
            <div style={{ height: '100%', border: '1px solid #d9d9d9', borderRadius: '4px' }}>
              <div style={{ 
                padding: '8px 12px', 
                backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5',
                borderBottom: '1px solid #d9d9d9',
                fontSize: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>{report.file_name}</span>
                <a href={fileUrl} target="_blank" rel="noopener noreferrer">Open in new tab</a>
              </div>
              <iframe
                src={report.file_name?.toLowerCase().endsWith('.pdf') 
                  ? `${fileUrl}#toolbar=1&navpanes=0&scrollbar=1&view=FitH` 
                  : fileUrl}
                style={{
                  width: '100%',
                  height: 'calc(100% - 40px)',
                  border: 'none',
                  backgroundColor: isDarkMode ? '#2a2a2a' : '#ffffff',
                }}
                title="Document Viewer"
                onError={() => {
                  console.error('Error loading full-screen viewer:', fileUrl);
                  message.error('Failed to load file in viewer');
                }}
              />
            </div>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: isDarkMode ? '#d0d0d0' : '#333',
              textAlign: 'center',
              padding: '20px'
            }}>
              <FileOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
              <p>This file type cannot be previewed directly.</p>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={downloadAttachment}
                loading={isDownloading}
              >
                Download File
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="attempt-initial-report-preview">
          {report.file_name && report.file_upload && (
            <Card
              style={{
                marginBottom: '20px',
                backgroundColor: isDarkMode ? '#1f1f1f' : '#f9f9f9',
                borderColor: isDarkMode ? '#303030' : '#d9d9d9',
              }}
            >
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <Space>
                  <FileOutlined />
                  <Text style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
                    Attachment: {report.file_name}
                  </Text>
                  <Button
                    type="primary"
                    icon={<EyeOutlined />}
                    size="small"
                    onClick={() => setShowFileViewer(true)}
                    style={{ marginRight: '8px' }}
                    disabled={!canEmbed || !fileUrl}
                    title={canEmbed ? 'View file' : 'Preview not available for this file type'}
                  >
                    View
                  </Button>
                  <Button
                    type="primary"
                    icon={<DownloadOutlined />}
                    size="small"
                    onClick={downloadAttachment}
                    loading={isDownloading}
                    disabled={!fileUrl}
                    style={{ backgroundColor: '#1890ff', borderColor: '#1890ff' }}
                  >
                    Download
                  </Button>
                </Space>

                {!canEmbed && fileUrl && (
                  <div style={{ 
                    marginTop: '16px', 
                    padding: '20px', 
                    textAlign: 'center',
                    backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5',
                    borderRadius: '4px'
                  }}>
                    <FileOutlined style={{ fontSize: '24px', marginBottom: '8px' }} />
                    <p>Preview not available for this file type</p>
                  </div>
                )}
                {!fileUrl && (
                  <div style={{ 
                    marginTop: '16px', 
                    padding: '20px', 
                    textAlign: 'center',
                    backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5',
                    borderRadius: '4px'
                  }}>
                    <FileOutlined style={{ fontSize: '24px', marginBottom: '8px' }} />
                    <p>File URL not available</p>
                  </div>
                )}
              </Space>
            </Card>
          )}
          {(!report.file_name || !report.file_upload) && (
            <div
              className="rich-text-content"
              style={{
                backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                color: isDarkMode ? '#d0d0d0' : '#000000',
                padding: '20px',
                borderRadius: '8px',
                border: isDarkMode ? '1px solid #303030' : '1px solid #e8e8e8',
              }}
            >
              <Title level={3} style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '20px' }}>
                Attempt Initial Report
              </Title>
              {(report.full_report || report.sections) && (() => {
                if (report.full_report) {
                  const content = report.full_report;
                  const containsHtml = /<[^>]*>/g.test(content);
                  
                  if (containsHtml) {
                    return (
                      <div
                        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content) }}
                        style={{ color: isDarkMode ? '#d0d0d0' : undefined }}
                      />
                    );
                  } else {
                    return (
                      <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            p: ({ ...props }) => <div style={{ marginBottom: '8px' }} {...props} />,
                            h1: ({ ...props }) => <h1 style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '16px' }} {...props} />,
                            h2: ({ ...props }) => <h2 style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '12px' }} {...props} />,
                            h3: ({ ...props }) => <h3 style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '8px' }} {...props} />,
                            ul: ({ ...props }) => <ul style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginLeft: '20px' }} {...props} />,
                            ol: ({ ...props }) => <ol style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginLeft: '20px' }} {...props} />,
                            code: ({ ...props }) => <code style={{ backgroundColor: isDarkMode ? '#1a1a1a' : '#f0f0f0', padding: '2px 4px', borderRadius: '3px' }} {...props} />,
                            blockquote: ({ ...props }) => <blockquote style={{ borderLeft: '3px solid #1890ff', paddingLeft: '12px', margin: '16px 0', fontStyle: 'italic' }} {...props} />
                          }}
                        >
                          {content}
                        </ReactMarkdown>
                      </div>
                    );
                  }
                } else if (report.sections) {
                  return Object.entries(report.sections).map(([key, content]) => {
                    if (!content) return null;
                    const containsHtml = /<[^>]*>/g.test(content);
                    const sectionTitle = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                    
                    return (
                      <div key={key} style={{ marginBottom: '24px' }}>
                        <Title level={4} style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '12px' }}>
                          {sectionTitle}
                        </Title>
                        {containsHtml ? (
                          <div
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content) }}
                            style={{ color: isDarkMode ? '#d0d0d0' : undefined }}
                          />
                        ) : (
                          <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                p: ({ ...props }) => <div style={{ marginBottom: '8px' }} {...props} />,
                                h1: ({ ...props }) => <h1 style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '16px' }} {...props} />,
                                h2: ({ ...props }) => <h2 style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '12px' }} {...props} />,
                                h3: ({ ...props }) => <h3 style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '8px' }} {...props} />,
                                ul: ({ ...props }) => <ul style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginLeft: '20px' }} {...props} />,
                                ol: ({ ...props }) => <ol style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginLeft: '20px' }} {...props} />,
                                code: ({ ...props }) => <code style={{ backgroundColor: isDarkMode ? '#1a1a1a' : '#f0f0f0', padding: '2px 4px', borderRadius: '3px' }} {...props} />,
                                blockquote: ({ ...props }) => <blockquote style={{ borderLeft: '3px solid #1890ff', paddingLeft: '12px', margin: '16px 0', fontStyle: 'italic' }} {...props} />
                              }}
                            >
                              {content}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>
                    );
                  });
                }
              })()}
              {!report.full_report && !report.sections && (
                <p>No content provided.</p>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default AttemptInitialReportPreview;