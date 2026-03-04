import React, { useState } from 'react';
import { Modal, Button, Typography, Divider, Space, Card, message } from 'antd';
import { DownloadOutlined, FileOutlined, EyeOutlined, FilePdfOutlined } from '@ant-design/icons';
import DOMPurify from 'dompurify';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Document, Page, pdfjs } from 'react-pdf';
import { downloadUploadedFile } from '../../services/incidentUtils';
import { generateReportPDF } from '../../utils/pdfGenerator';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const { Title, Text } = Typography;

// Report sections (aligned with SubmitInitialReportModal.jsx)
const reportSections = [
  { title: 'Title', key: 'title' },
  { title: 'Incident Overview', key: 'incident_overview' },
  { title: 'System Information', key: 'system_info' },
  { title: 'Nature of Attack', key: 'nature_of_attack' },
  { title: 'Initial Assessment', key: 'initial_assessment' },
  { title: 'Action Plan', key: 'action_plan' },
  { title: 'Initial Mitigation', key: 'initial_mitigation' },
  { title: 'Duration', key: 'duration' },
  { title: 'Impact', key: 'impact' },
  { title: 'Actions Taken', key: 'actions_taken' },
];

// Function to check if a file can be embedded
const canEmbedFile = (filename) => {
  if (!filename) return false;
  const extension = filename.toLowerCase().split('.').pop();
  return ['pdf', 'jpg', 'jpeg', 'png', 'gif'].includes(extension);
};

const InitialReportPreview = ({ visible, onCancel = () => {}, report, isDarkMode }) => {
  const [showFileViewer, setShowFileViewer] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };
  
  // Handle case where report is null or undefined
  if (!report) {
    return (
      <Modal
        title="Report Preview"
        open={visible}
        onCancel={onCancel}
        footer={[
          <Button key="close" onClick={onCancel}>
            Close
          </Button>
        ]}
      >
        <p>No report data available for preview.</p>
      </Modal>
    );
  }
  
  const fileUrl = report.file_url || report.file; // Use file_url from API or fallback to file
  const canEmbed = report.file_name ? canEmbedFile(report.file_name) : false;
  
  // Debug logging
  console.log('InitialReportPreview Debug:', {
    file_url: report.file_url,
    file: report.file,
    file_name: report.file_name,
    file_upload: report.file_upload,
    finalFileUrl: fileUrl,
    canEmbed
  });
  
  const downloadAttachment = async () => {
    try {
      setIsDownloading(true);
      if (report.file_upload && fileUrl) {
        await downloadUploadedFile(fileUrl, report.file_name, 'File downloaded successfully');
        return;
      }
      const reportData = {
        ...report,
        incident: report.incident || { id: report.incident }
      };
      await generateReportPDF(reportData, 'initial');
      message.success('PDF generated successfully!');
    } catch (error) {
      console.error('Error downloading initial report attachment:', error);
      if (!(report.file_upload && fileUrl)) {
        message.error('Failed to generate PDF');
      }
    } finally {
      setIsDownloading(false);
    }
  };

  const generatePDF = async () => {
    if (report.file_upload && fileUrl) {
      try {
        await downloadUploadedFile(fileUrl, report.file_name, 'File downloaded successfully');
      } catch (error) {
        console.error('Error downloading uploaded file:', error);
      }
      return;
    }

    try {
      setIsGeneratingPDF(true);
      const reportData = {
        ...report,
        incident: report.incident || { id: report.incident }
      };
      await generateReportPDF(reportData, 'initial');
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
          {showFileViewer ? `Viewing: ${report.file_name}` : 'Initial Report Preview'}
        </div>
      }
      open={visible}
      onCancel={() => {
        setShowFileViewer(false);
        setPageNumber(1);
        setNumPages(null);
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

      ].filter(Boolean)}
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
        <div className="initial-report-preview">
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
              {/* Edit History Section */}
              {(report.last_edited_by || (report.edit_history && report.edit_history.length > 0)) && (
                <div style={{ marginBottom: '20px', fontSize: '12px', color: isDarkMode ? '#a0a0a0' : '#666666' }}>
                  <div>Created: {new Date(report.created_at).toLocaleString()}</div>
                  {report.updated_at && new Date(report.updated_at).getTime() !== new Date(report.created_at).getTime() && (
                    <div>Updated: {new Date(report.updated_at).toLocaleString()}</div>
                  )}
                  {report.last_edited_by && (
                    <div>Last edited by: {report.last_edited_by.first_name} {report.last_edited_by.last_name}</div>
                  )}
                  {report.edit_history && report.edit_history.length > 0 && (
                    <div style={{ marginTop: '8px' }}>
                      <Text strong style={{ color: isDarkMode ? '#d0d0d0' : '#000000' }}>Edit History:</Text>
                      {report.edit_history.map((edit) => (
                        <div key={edit.id} style={{ marginLeft: '16px', marginTop: '4px' }}>
                          <Text style={{ color: isDarkMode ? '#a0a0a0' : '#666666', fontSize: '11px' }}>
                            {edit.edited_by.first_name} {edit.edited_by.last_name} - {new Date(edit.edited_at).toLocaleString()}
                            {edit.changes_summary && ` (${edit.changes_summary})`}
                          </Text>
                        </div>
                      ))}
                    </div>
                  )}
                  <Divider style={{ margin: '12px 0' }} />
                </div>
              )}
              {reportSections.map(section => (
                report[section.key] && (
                  <div key={section.key} style={{ marginBottom: '16px' }}>
                    <Title level={section.key === 'title' ? 3 : 4} style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
                      {section.key === 'title' ? report[section.key]?.replace(/<[^>]*>/g, '') : section.title}
                    </Title>
                    {section.key !== 'title' && (() => {
                      const content = report[section.key];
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
                    })()}
                  </div>
                )
              ))}
              {!reportSections.some(section => report[section.key]) && (
                <p>No content provided.</p>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default InitialReportPreview;