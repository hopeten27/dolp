import React, { useState, useEffect, useContext } from 'react';
import { Modal, Form, Button, ConfigProvider, theme, message, Space, Select, Input, Steps, Row, Col, Card, Tabs, Divider, Typography, Tooltip } from 'antd';
import { RobotOutlined, SaveOutlined, EyeOutlined, EditOutlined, ArrowLeftOutlined, ArrowRightOutlined, LeftOutlined, RightOutlined, CheckOutlined, DownloadOutlined, FileOutlined } from '@ant-design/icons';
import DOMPurify from 'dompurify';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { downloadUploadedFile } from '../../services/incidentUtils';
import { useTheme } from '../../context/ThemeContext';
import { AuthContext } from '../../context/AuthContext';
import RichTextEditor from './RichTextEditor';
import FileUpload from './FileUpload';
import InitialReportPreview from './InitialReportPreview';
import InitialReportModeSelector from './InitialReportModeSelector';
import MarkdownEditor from './MarkdownEditor';
import api from '../../api';

const { Step } = Steps;
const { TabPane } = Tabs;
const { Title, Text, Paragraph } = Typography;

const reportSections = [
  { title: 'Title', key: 'title', template: 'Enter the incident report title...', placeholder: 'E.g., "Ransomware Attack on Finance Department Servers"' },
  { title: 'Incident Overview', key: 'incident_overview', template: 'Describe how the incident was discovered and provide an overview...', placeholder: 'Describe when and how the incident was discovered, initial symptoms observed, etc.' },
  { title: 'System Information', key: 'system_info', template: 'List affected systems and technical details...', placeholder: 'List affected systems, IP addresses, operating systems, applications, etc.' },
  { title: 'Nature of Attack', key: 'nature_of_attack', template: 'Describe the type of attack and methods used...', placeholder: 'Describe attack vectors, malware types, exploitation methods, etc.' },
  { title: 'Initial Assessment', key: 'initial_assessment', template: 'Provide your initial assessment of the incident...', placeholder: 'Assess severity, potential impact, data compromise, etc.' },
  { title: 'Action Plan', key: 'action_plan', template: 'List the actions to be taken to address the incident...', placeholder: 'Detail immediate response actions, containment strategies, investigation steps, etc.' },
  { title: 'Initial Mitigation', key: 'initial_mitigation', template: 'Describe any initial mitigation steps taken...', placeholder: 'E.g., isolated affected systems, disabled accounts, blocked network traffic, etc.' },
  { title: 'Duration', key: 'duration', template: 'Estimate the duration of the incident (if known)...', placeholder: 'E.g., "Approx. 2 hours before detection"' },
  { title: 'Impact', key: 'impact', template: 'Describe the impact of the incident...', placeholder: 'E.g., "Systems unavailable for 3 hours, sensitive data accessed"' },
  { title: 'Actions Taken', key: 'actions_taken', template: 'List any actions taken so far...', placeholder: 'E.g., notified management, started forensic analysis, etc.' },
];

const SubmitInitialReportModal = ({ visible, incident, onCancel, onSuccess }) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [form] = Form.useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [sectionValues, setSectionValues] = useState({});
  const [reportData, setReportData] = useState(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('form');
  const [currentStep, setCurrentStep] = useState(0);
  const [editorType, setEditorType] = useState('rich');
  const [templateVisible, setTemplateVisible] = useState(false);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [showModeSelector, setShowModeSelector] = useState(false);
  const [selectedMode, setSelectedMode] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [viewOnly, setViewOnly] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    try {
      setDownloading(true);

      if (reportData?.file_upload) {
        const targetUrl = reportData.file_url || reportData.file;
        if (!targetUrl) {
          message.error('File URL not available for download');
          return;
        }
        await downloadUploadedFile(targetUrl, reportData.file_name, 'File downloaded successfully');
        return;
      }

      const { generateReportPDF } = await import('../../utils/pdfGenerator');
      
      // Prepare report data
      const pdfReportData = {
        incident,
        ...sectionValues,
        ...reportData
      };
      
      await generateReportPDF(pdfReportData, 'initial');
      message.success('PDF generated successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      if (!reportData?.file_upload) {
        message.error('Failed to generate PDF');
      }
    } finally {
      setDownloading(false);
    }
  };

  const initialReportSubmitted = incident?.initial_report_submitted ?? false;

  const updateCompletedSteps = (values) => {
    const completed = reportSections
      .filter((section) => values[section.key] && values[section.key].trim() !== "")
      .map((section) => section.key);
    setCompletedSteps(completed);
  };

  const isStepCompleted = (key) => completedSteps.includes(key);

  useEffect(() => {
    if (visible && !initialReportSubmitted) {
      // Check localStorage first for unsaved work
      const savedData = localStorage.getItem(`initial_report_${incident?.id}`);
      
      if (savedData) {
        try {
          const parsedData = JSON.parse(savedData);
          if (Object.keys(parsedData).length > 0) {
            setSectionValues(parsedData);
            form.setFieldsValue(parsedData);
            updateCompletedSteps(parsedData);
            setActiveTab('form');
            setIsEditMode(true);
            setShowModeSelector(false);
            return;
          }
        } catch (error) {
          console.error('Error parsing saved data:', error);
        }
      }
      
      // Show mode selector for new reports (except IR_ADMIN)
      if (user?.role !== 'IR_ADMIN') {
        setShowModeSelector(true);
        return;
      } else {
        // IR_ADMIN defaults to form mode
        setActiveTab('form');
        setIsEditMode(true);
        setShowModeSelector(false);
        return;
      }
    }
    
    if (visible && initialReportSubmitted && incident?.id) {
      api
        .get(`/incidents/${incident.id}/get_initial_report_role_based/`)
        .then((response) => {
          const reportData = response.data;
          setReportData(reportData);
          setShowModeSelector(true);
          setIsEditMode(false);
          
          if (reportData.file_upload) {
            setFileList([
              {
                uid: "-1",
                name: reportData.file_name || "report_file",
                status: "done",
                url: reportData.file_url,
              },
            ]);
            setSectionValues({});
            form.resetFields();
            setActiveTab("file");
          } else {
            const sections = {};
            reportSections.forEach((section) => {
              sections[section.key] = reportData[section.key] || "";
            });
            setSectionValues(sections);
            form.setFieldsValue(sections);
            setFileList([]);
            setActiveTab("form");
            updateCompletedSteps(sections);
          }
        })
        .catch((error) => {
          console.error("Error fetching report:", error);
          if (error.response?.status === 404) {
            setReportData(null);
            setSectionValues({});
            form.resetFields();
            setFileList([]);
            setCompletedSteps([]);
            setShowModeSelector(true);
          } else {
            message.error(error.response?.data?.detail || "Failed to fetch report");
          }
        });
    } else {
      const initialValues = {};
      reportSections.forEach((section) => {
        initialValues[section.key] = "";
      });
      setSectionValues(initialValues);
      form.resetFields();
      setFileList([]);
      setReportData(null);
      setActiveTab("form");
      setCurrentStep(0);
      setCompletedSteps([]);
    }
  }, [visible, initialReportSubmitted, incident, form]);

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('incident', incident.id);
      
      const isFileUpload = activeTab === 'file' && fileList.length > 0;
      const isUpdate = initialReportSubmitted && reportData;
      
      formData.append('file_upload', isFileUpload.toString());
      
      if (isFileUpload) {
        if (fileList[0]?.originFileObj) {
          formData.append('file', fileList[0].originFileObj);
          formData.append('file_name', fileList[0].name);
        }
        
        reportSections.forEach((section) => {
          formData.append(section.key, '');
        });
      } else {
        await form.validateFields();
        
        // Sync current editor value before submitting
        const currentSection = reportSections[currentStep];
        const currentValue = form.getFieldValue(currentSection.key);
        const updatedSectionValues = { ...sectionValues, [currentSection.key]: currentValue };
        
        if (isUpdate && reportData?.file_upload) {
          formData.append('clear_file', 'true');
        }
        
        reportSections.forEach((section) => {
          formData.append(section.key, updatedSectionValues[section.key] || '');
        });
      }
      
      if (isUpdate) {
        formData.append('id', reportData.id);
        formData.append('report_id', reportData.id);
      }
      
      // Use the attempt-specific endpoint if incident status is ATTEMPT
      const endpoint = incident?.status === 'ATTEMPT' 
        ? `/incidents/${incident.id}/submit_initial_report_attempt/`
        : `/incidents/${incident.id}/submit_initial_report_role_based/`;
      
      await api.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      message.success(isUpdate ? 'Initial report updated successfully' : 'Initial report submitted successfully');
      // Clear localStorage after successful submission
      localStorage.removeItem(`initial_report_${incident.id}`);
      onSuccess();
    } catch (error) {
      console.error('Error submitting initial report:', error);
      message.error('Failed to submit initial report');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModeSelect = (mode, action = 'view') => {
    setSelectedMode(mode);
    setActiveTab(mode);
    setShowModeSelector(false);
    setIsEditMode(action === 'edit');
    
    if (reportData) {
      if (mode === 'file' && reportData.file_upload) {
        setFileList([
          {
            uid: '-1',
            name: reportData.file_name || 'report_file',
            status: 'done',
            url: reportData.file_url,
          },
        ]);
        setSectionValues({});
        form.resetFields();
      } else if (mode === 'form' && !reportData.file_upload) {
        const sections = {};
        reportSections.forEach((section) => {
          sections[section.key] = reportData[section.key] || "";
        });
        setSectionValues(sections);
        form.setFieldsValue(sections);
        setFileList([]);
        updateCompletedSteps(sections);
      }
    }
  };

  const handleDeleteExisting = async () => {
    try {
      setIsSubmitting(true);
      await api.delete(`/incidents/${incident.id}/delete_initial_report/`);
      
      setReportData(null);
      setSectionValues({});
      form.resetFields();
      setFileList([]);
      setCurrentStep(0);
      setCompletedSteps([]);
      
      setShowModeSelector(true);
      
      message.success('Existing report deleted successfully');
    } catch (error) {
      console.error('Error deleting report:', error);
      message.error('Failed to delete existing report');
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => {
    const currentSection = reportSections[currentStep];
    const currentValue = form.getFieldValue(currentSection.key);
    setSectionValues(prev => ({ ...prev, [currentSection.key]: currentValue }));
    form.setFieldsValue({ [currentSection.key]: currentValue });
    form.validateFields([currentSection.key])
      .then(() => {
        if (currentStep < reportSections.length - 1) {
          setCurrentStep(currentStep + 1);
        }
      })
      .catch(error => {
        console.error('Validation error:', error);
      });
  };

  const prevStep = () => {
    const currentSection = reportSections[currentStep];
    const currentValue = form.getFieldValue(currentSection.key);
    setSectionValues(prev => ({ ...prev, [currentSection.key]: currentValue }));
    form.setFieldsValue({ [currentSection.key]: currentValue });
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSectionChange = (value, sectionKey) => {
    const newValues = { ...sectionValues, [sectionKey]: value };
    setSectionValues(newValues);
    form.setFieldsValue({ [sectionKey]: value });
    updateCompletedSteps(newValues);
    // Auto-save to localStorage
    localStorage.setItem(`initial_report_${incident?.id}`, JSON.stringify(newValues));
  };

  const handleStepClick = (index) => {
    if (index > currentStep) {
      form.validateFields([reportSections[currentStep].key])
        .then(() => {
          setCurrentStep(index);
        })
        .catch(error => {
          console.error('Validation error:', error);
        });
    } else {
      setCurrentStep(index);
    }
  };

  const renderStepsSidebar = () => {
    return (
      <Card
        className="steps-sidebar"
        style={{
          backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
          borderColor: isDarkMode ? '#303030' : '#d9d9d9',
          height: '100%',
          width: '100%',
        }}
        bodyStyle={{
          padding: '16px',
          height: '100%',
          overflowY: 'auto',
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <Title level={5} style={{ color: isDarkMode ? '#d0d0d0' : undefined, margin: 0 }}>
            Report Sections
          </Title>
        </div>
        <div>
          {reportSections.map((section, index) => {
            const isCompleted = isStepCompleted(section.key);
            const isActive = currentStep === index;
            
            return (
              <div
                key={section.key}
                className={`step-item ${isActive ? 'active' : ''}`}
                onClick={() => handleStepClick(index)}
              >
                <div 
                  className={`step-number ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}`}
                >
                  {isCompleted ? <CheckOutlined /> : index + 1}
                </div>
                <span className="step-title">{section.title}</span>
              </div>
            );
          })}
        </div>
      </Card>
    );
  };

  const renderMainContent = () => {
    const currentSection = reportSections[currentStep];
    
    return (
      <div className="content-area" style={{ height: '100%', overflowY: 'auto' }}>
        <Row gutter={[16, 16]} style={{ height: '100%' }}>
          <Col span={templateVisible ? 18 : 24} style={{ transition: 'all 0.3s ease' }}>
            <Card
              className="editor-container"
              title={
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
                    {currentSection.title}
                  </span>
                  <Tabs 
                    activeKey={editorType} 
                    onChange={setEditorType}
                    style={{ marginBottom: 0 }}
                    size="small"
                    className="editor-tabs"
                  >
                    <TabPane tab="Rich Text" key="rich" />
                    <TabPane tab="Markdown" key="markdown" />
                  </Tabs>
                </div>
              }
              style={{
                backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                borderColor: isDarkMode ? '#303030' : '#d9d9d9',
              }}
              headStyle={{
                backgroundColor: isDarkMode ? '#303030' : '#f5f5f5',
                borderBottom: isDarkMode ? '1px solid #303030' : '1px solid #e8e8e8',
              }}
              bodyStyle={{
                padding: 0,
                backgroundColor: isDarkMode ? '#1f1f1f' : undefined,
              }}
            >
              {reportSections.map((section, index) => (
                <Form.Item
                  key={section.key}
                  name={section.key}
                  style={{ marginBottom: 0, display: currentStep === index ? 'block' : 'none', minHeight: '400px' }}
                >
                  {editorType === 'rich' ? (
                    <RichTextEditor 
                      form={form} 
                      isDarkMode={isDarkMode} 
                      fieldName={section.key}
                      value={form.getFieldValue(section.key) || ''}
                      onChange={(value) => handleSectionChange(value, section.key)}
                      placeholder={section.placeholder}
                    />
                  ) : (
                    <MarkdownEditor 
                      form={form} 
                      isDarkMode={isDarkMode} 
                      fieldName={section.key}
                      value={form.getFieldValue(section.key) || ''}
                      onChange={(value) => handleSectionChange(value, section.key)}
                      placeholder={section.placeholder}
                    />
                  )}
                </Form.Item>
              ))}
            </Card>
            
            {/* Live Preview */}
            <Card
              className="preview-container"
              title={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>Live Report Preview</span>
                  <Space>
                    <Button 
                      onClick={prevStep} 
                      disabled={currentStep === 0}
                      icon={<ArrowLeftOutlined />}
                      style={{
                        backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                        color: isDarkMode ? '#d0d0d0' : undefined,
                        borderColor: isDarkMode ? '#444' : undefined,
                      }}
                      size="small"
                    >
                      Previous
                    </Button>
                    <Button 
                      type="primary" 
                      onClick={nextStep}
                      disabled={currentStep === reportSections.length - 1}
                      icon={<ArrowRightOutlined />}
                      size="small"
                    >
                      Next
                    </Button>
                    <Button 
                      type="default" 
                      icon={<EyeOutlined />} 
                      onClick={() => setPreviewVisible(true)}
                      size="small"
                      style={{
                        marginLeft: '8px',
                        color: isDarkMode ? '#d0d0d0' : undefined,
                        borderColor: isDarkMode ? '#444' : undefined,
                      }}
                    >
                      Full Preview
                    </Button>
                    {!templateVisible && (
                      <Tooltip title="Show Template">
                        <Button 
                          type="text" 
                          icon={<RightOutlined />} 
                          size="small"
                          onClick={() => setTemplateVisible(true)}
                          style={{
                            color: isDarkMode ? '#d0d0d0' : undefined,
                          }}
                        />
                      </Tooltip>
                    )}
                  </Space>
                </div>
              }
              style={{
                backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                borderColor: isDarkMode ? '#303030' : '#d9d9d9',
                marginTop: '16px',
              }}
              headStyle={{
                backgroundColor: isDarkMode ? '#303030' : '#f5f5f5',
                borderBottom: isDarkMode ? '1px solid #303030' : '1px solid #e8e8e8',
              }}
              bodyStyle={{
                padding: '20px',
                maxHeight: '300px',
                overflowY: 'auto',
              }}
            >
              <div className="live-report-preview">
                {sectionValues.title && (
                  <div style={{ marginBottom: '24px' }}>
                    <Title level={2} style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '0' }}>
                      {(() => {
                        const titleContent = sectionValues.title;
                        const containsHtml = /<[^>]*>/g.test(titleContent);
                        
                        if (containsHtml) {
                          return (
                            <span
                              dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(titleContent),
                              }}
                            />
                          );
                        } else {
                          return titleContent;
                        }
                      })()}
                    </Title>
                  </div>
                )}

                {reportSections.map((section, index) => {
                  if (index === 0 || !sectionValues[section.key]) return null;
                  
                  return (
                    <div key={section.key} style={{ marginBottom: '24px' }}>
                      <Title level={4} style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '12px' }}>
                        {section.title}
                      </Title>
                      {(() => {
                        const content = sectionValues[section.key];
                        const containsHtml = /<[^>]*>/g.test(content);
                        
                        if (editorType === 'rich' || containsHtml) {
                          return (
                            <div 
                              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content) }}
                              style={{ color: isDarkMode ? '#d0d0d0' : undefined }} 
                              className="rich-text-content"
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
                  );
                })}

                {currentStep > 0 && !sectionValues[reportSections[currentStep].key] && (
                  <div style={{ 
                    padding: '16px', 
                    backgroundColor: isDarkMode ? '#2a2a2a' : '#f0f0f0',
                    borderRadius: '8px',
                    borderLeft: '4px solid #1890ff',
                    marginBottom: '16px'
                  }}>
                    <Text type="secondary">
                      Currently editing: <strong>{reportSections[currentStep].title}</strong>
                    </Text>
                  </div>
                )}

                {Object.values(sectionValues).every(val => !val) && (
                  <div style={{ textAlign: 'center', padding: '32px 0' }}>
                    <Text type="secondary" style={{ fontSize: '16px' }}>
                      Your report preview will appear here as you complete each section.
                    </Text>
                  </div>
                )}
              </div>
            </Card>
          </Col>
          
          {templateVisible && (
            <Col span={6} style={{ transition: 'all 0.3s ease' }}>
              <Card
                className="template-panel"
                title={
                  <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
                    Template Guide
                  </div>
                }
                extra={
                  <Button 
                    type="text" 
                    icon={<LeftOutlined />} 
                    size="small"
                    onClick={() => setTemplateVisible(false)}
                    style={{
                      color: isDarkMode ? '#d0d0d0' : undefined,
                    }}
                  />
                }
                style={{
                  backgroundColor: isDarkMode ? '#1f1f1f' : '#f5f5f5',
                  borderColor: isDarkMode ? '#303030' : '#d9d9d9',
                  height: '100%',
                }}
                headStyle={{
                  backgroundColor: isDarkMode ? '#303030' : '#e6e6e6',
                  borderBottom: isDarkMode ? '1px solid #303030' : '1px solid #e8e8e8',
                }}
                bodyStyle={{
                  padding: '16px',
                  height: 'calc(100% - 58px)',
                  overflowY: 'auto',
                }}
              >
                <div style={{ 
                  color: isDarkMode ? '#a0a0a0' : '#666666',
                  fontSize: '14px',
                }}>
                  <Paragraph strong>Template:</Paragraph>
                  <Paragraph>{currentSection.template}</Paragraph>
                  <Divider style={{ margin: '12px 0' }} />
                  <Paragraph strong>Guidance:</Paragraph>
                  <Paragraph>{currentSection.placeholder}</Paragraph>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </div>
    );
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      {!showModeSelector && (
        <Modal
          title={
            <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
              {initialReportSubmitted ? 'View Initial Report' : 'Submit Initial Report'}
            </div>
          }
          open={visible}
          onCancel={() => {
            // Save current state before closing
            if (Object.keys(sectionValues).length > 0) {
              localStorage.setItem(`initial_report_${incident?.id}`, JSON.stringify(sectionValues));
            }
            onCancel();
          }}
          width={1400}
          footer={null}
          bodyStyle={{ 
            backgroundColor: isDarkMode ? '#141414' : undefined,
            padding: '20px',
            maxHeight: '90vh',
            overflowY: !isEditMode && initialReportSubmitted ? 'auto' : 'hidden',
          }}
          style={{ top: 20 }}
          styles={{
            mask: { backdropFilter: 'blur(8px)' },
            content: {
              borderRadius: '20px',
              border: 'none',
              boxShadow: isDarkMode ? '0 25px 50px rgba(0, 0, 0, 0.5)' : '0 25px 50px rgba(0, 0, 0, 0.15)'
            }
          }}
          className={isDarkMode ? 'dark' : ''}
        >
        {!isEditMode && initialReportSubmitted && reportData ? (
          <div style={{ 
            background: isDarkMode ? '#1a1a1a' : '#ffffff',
            borderRadius: '12px',
            padding: '24px',
            minHeight: '60vh'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '32px',
              paddingBottom: '16px',
              borderBottom: `1px solid ${isDarkMode ? '#333333' : '#f0f0f0'}`
            }}>
              <div>
                <Title level={3} style={{ 
                  color: isDarkMode ? '#ffffff' : '#1e293b',
                  margin: 0,
                  fontSize: '20px',
                  fontWeight: '600'
                }}>
                  Initial Report
                </Title>
                <Text style={{ 
                  color: isDarkMode ? '#a0a0a0' : '#64748b',
                  fontSize: '14px'
                }}>
                  {reportData.file_upload ? 'File-based Report' : 'Form-based Report'}
                </Text>
              </div>
              <Space size="middle">
                {!viewOnly && (
                  <Button
                    type="primary"
                    onClick={() => setIsEditMode(true)}
                    icon={<EditOutlined />}
                  >
                    {reportData.file_upload ? "Replace Report" : "Edit Report"}
                  </Button>
                )}
                {reportData.file_upload && (
                  <Button
                    type="default"
                    icon={<EyeOutlined />}
                    onClick={() => setPreviewVisible(true)}
                    style={{
                      borderRadius: '8px',
                      height: '36px',
                      paddingLeft: '16px',
                      paddingRight: '16px',
                      fontSize: '14px',
                      fontWeight: '500',
                      background: isDarkMode ? '#2a2a2a' : '#ffffff',
                      borderColor: isDarkMode ? '#404040' : '#d9d9d9',
                      color: isDarkMode ? '#d0d0d0' : '#333333'
                    }}
                  >
                    View
                  </Button>
                )}
                <Button
                  type="default"
                  icon={<DownloadOutlined />}
                  onClick={handleDownload}
                  loading={downloading}
                  style={{
                    borderRadius: '8px',
                    height: '36px',
                    paddingLeft: '16px',
                    paddingRight: '16px',
                    fontSize: '14px',
                    fontWeight: '500',
                    background: isDarkMode ? '#2a2a2a' : '#ffffff',
                    borderColor: isDarkMode ? '#404040' : '#d9d9d9',
                    color: isDarkMode ? '#d0d0d0' : '#333333'
                  }}
                >
                  Download
                </Button>
              </Space>
            </div>
            {reportData.file_upload ? (
              <Card style={{ 
                background: isDarkMode ? '#1f1f1f' : '#ffffff',
                borderRadius: '12px',
                border: `1px solid ${isDarkMode ? '#333333' : '#f0f0f0'}`,
                boxShadow: isDarkMode ? '0 4px 12px rgba(0, 0, 0, 0.2)' : '0 4px 12px rgba(0, 0, 0, 0.08)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '16px'
                }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    borderRadius: '12px',
                    padding: '12px',
                    marginRight: '16px'
                  }}>
                    <FileOutlined style={{ color: '#ffffff', fontSize: '24px' }} />
                  </div>
                  <div>
                    <Text style={{ 
                      color: isDarkMode ? '#ffffff' : '#1e293b',
                      fontSize: '18px',
                      fontWeight: '600',
                      display: 'block'
                    }}>
                      {reportData.file_name}
                    </Text>
                    <Text style={{ 
                      color: isDarkMode ? '#a0a0a0' : '#64748b',
                      fontSize: '14px'
                    }}>
                      Report Attachment
                    </Text>
                  </div>
                </div>
              </Card>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Display title separately if it exists */}
                {reportData.title && (
                  <Title level={2} style={{
                    color: isDarkMode ? '#ffffff' : '#1e293b',
                    margin: '0 0 24px 0',
                    fontSize: '28px',
                    fontWeight: '600',
                    textAlign: 'center',
                    lineHeight: '1.2'
                  }}>
                    {reportData.title.replace(/<[^>]*>/g, '').trim()}
                  </Title>
                )}
                
                {reportSections.map(
                  (section) =>
                    section.key !== 'title' && reportData[section.key] && (
                      <Card key={section.key} style={{
                        background: isDarkMode ? '#1f1f1f' : '#ffffff',
                        borderRadius: '12px',
                        border: `1px solid ${isDarkMode ? '#333333' : '#f0f0f0'}`,
                        boxShadow: isDarkMode ? '0 2px 8px rgba(0, 0, 0, 0.15)' : '0 2px 8px rgba(0, 0, 0, 0.06)',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          background: isDarkMode ? '#2a2a2a' : '#f8f9fa',
                          padding: '16px 20px',
                          borderBottom: `1px solid ${isDarkMode ? '#333333' : '#f0f0f0'}`
                        }}>
                          <Title level={4} style={{
                            color: isDarkMode ? '#ffffff' : '#1e293b',
                            margin: 0,
                            fontSize: '16px',
                            fontWeight: '600'
                          }}>
                            {section.title}
                          </Title>
                        </div>
                        <div style={{ padding: '20px' }}>
                          {(() => {
                            const content = reportData[section.key];
                            const containsHtml = /<[^>]*>/g.test(content);
                            
                            if (containsHtml) {
                              return (
                                <div
                                  dangerouslySetInnerHTML={{
                                    __html: DOMPurify.sanitize(content),
                                  }}
                                  className="rich-text-content"
                                  style={{ 
                                    color: isDarkMode ? '#d1d5db' : '#374151',
                                    fontSize: '14px',
                                    lineHeight: '1.6'
                                  }}
                                />
                              );
                            } else {
                              return (
                                <div style={{ 
                                  color: isDarkMode ? '#d1d5db' : '#374151',
                                  fontSize: '14px',
                                  lineHeight: '1.6'
                                }}>
                                  <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                      p: ({ ...props }) => <div style={{ marginBottom: '12px' }} {...props} />,
                                      h1: ({ ...props }) => <h1 style={{ color: isDarkMode ? '#ffffff' : '#1e293b', marginBottom: '20px', fontSize: '24px' }} {...props} />,
                                      h2: ({ ...props }) => <h2 style={{ color: isDarkMode ? '#ffffff' : '#1e293b', marginBottom: '16px', fontSize: '20px' }} {...props} />,
                                      h3: ({ ...props }) => <h3 style={{ color: isDarkMode ? '#ffffff' : '#1e293b', marginBottom: '12px', fontSize: '18px' }} {...props} />,
                                      ul: ({ ...props }) => <ul style={{ color: isDarkMode ? '#d1d5db' : '#374151', marginLeft: '24px', marginBottom: '12px' }} {...props} />,
                                      ol: ({ ...props }) => <ol style={{ color: isDarkMode ? '#d1d5db' : '#374151', marginLeft: '24px', marginBottom: '12px' }} {...props} />,
                                      code: ({ ...props }) => <code style={{ backgroundColor: isDarkMode ? '#1f2937' : '#f1f5f9', padding: '4px 8px', borderRadius: '6px', fontSize: '14px' }} {...props} />,
                                      blockquote: ({ ...props }) => <blockquote style={{ borderLeft: '4px solid #3b82f6', paddingLeft: '16px', margin: '20px 0', fontStyle: 'italic', background: isDarkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)', padding: '16px', borderRadius: '8px' }} {...props} />
                                    }}
                                  >
                                    {content}
                                  </ReactMarkdown>
                                </div>
                              );
                            }
                          })()}
                        </div>
                      </Card>
                    )
                )}
              </div>
            )}
          </div>
        ) : (
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
          >
            {activeTab === 'file' ? (
            <div style={{
              backgroundColor: isDarkMode ? 'transparent' : 'transparent',
              minHeight: '400px',
              padding: '20px',
            }}>
              <div
                style={{
                  backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
                  padding: '20px',
                  borderRadius: '8px',
                  border: `1px solid ${isDarkMode ? '#303030' : '#d9d9d9'}`,
                }}
              >
                <FileUpload
                  fileList={fileList}
                  setFileList={setFileList}
                  isDarkMode={isDarkMode}
                  isEditMode={true}
                />
              </div>
            </div>
          ) : (
            <div className="report-container" style={{ display: 'flex', gap: '20px', height: 'calc(70vh - 80px)' }}>
              <div style={{ width: '220px', flexShrink: 0 }}>
                {renderStepsSidebar()}
              </div>
              
              <div style={{ flex: 1, overflow: 'auto', maxHeight: '100%' }}>
                {renderMainContent()}
              </div>
            </div>
          )}
          
          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
            <Space>
              <Button 
                onClick={onCancel}
                style={{
                  backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                  color: isDarkMode ? '#d0d0d0' : undefined,
                  borderColor: isDarkMode ? '#444' : undefined,
                }}
              >
                Cancel
              </Button>
            </Space>
            
            <Space>
              <Button 
                type="primary" 
                icon={<SaveOutlined />} 
                onClick={() => form.submit()}
                loading={isSubmitting}
                style={{ 
                  backgroundColor: isDarkMode ? '#177ddc' : undefined,
                  borderColor: isDarkMode ? '#177ddc' : undefined,
                }}
              >
                {initialReportSubmitted ? 'Update Report' : 'Submit Report'}
              </Button>
            </Space>
          </div>
          </Form>
        )}
        </Modal>
      )}
      
      <InitialReportPreview
        visible={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        report={reportData || {
          file_upload: activeTab === 'file',
          file_name: fileList[0]?.name,
          ...sectionValues
        }}
        isDarkMode={isDarkMode}
        onEdit={() => {
          setPreviewVisible(false);
          handleModeSelect(reportData?.file_upload ? 'file' : 'form');
        }}
      />
      
      <InitialReportModeSelector
        visible={showModeSelector}
        onCancel={() => {
          setShowModeSelector(false);
          onCancel();
        }}
        onSelectMode={handleModeSelect}
        isDarkMode={isDarkMode}
        hasExistingReport={initialReportSubmitted && reportData}
        existingReportType={reportData?.file_upload ? 'file' : 'form'}
        onDeleteExisting={handleDeleteExisting}
      />
    </ConfigProvider>
  );
};

export default SubmitInitialReportModal;