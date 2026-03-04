import React, { useState, useEffect, useContext } from 'react';
import { Modal, Form, Button, ConfigProvider, theme, message, Space, Input, Card, Typography, Tooltip, Tabs, Steps, Row, Col, Divider } from 'antd';
import { SaveOutlined, EyeOutlined, EditOutlined, DownloadOutlined, FileOutlined, ArrowLeftOutlined, ArrowRightOutlined, LeftOutlined, RightOutlined, CheckOutlined } from '@ant-design/icons';
import DOMPurify from 'dompurify';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useTheme } from '../../context/ThemeContext';
import { AuthContext } from '../../context/AuthContext';
import RichTextEditor from './RichTextEditor';
import MarkdownEditor from './MarkdownEditor';
import FileUpload from './FileUpload';
import AttemptInitialReportPreview from './AttemptInitialReportPreview';
import AttemptInitialReportModeSelector from './AttemptInitialReportModeSelector';
import api from '../../api';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;
const { Step } = Steps;

const defaultSections = [];

const SubmitAttemptInitialReportModal = ({ visible, incident, onCancel, onSuccess, viewMode = false }) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [form] = Form.useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [activeTab, setActiveTab] = useState('form');
  const [isEditMode, setIsEditMode] = useState(!viewMode);
  const [downloading, setDownloading] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [showModeSelector, setShowModeSelector] = useState(false);
  const [editorType, setEditorType] = useState('rich');
  const [sectionValues, setSectionValues] = useState({});
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [templateVisible, setTemplateVisible] = useState(false);
  const [reportSections, setReportSections] = useState(defaultSections);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [showAddSection, setShowAddSection] = useState(false);

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const { generateReportPDF } = await import('../../utils/pdfGenerator');
      
      const pdfReportData = {
        incident,
        ...sectionValues,
        ...reportData
      };
      
      await generateReportPDF(pdfReportData, 'attempt-initial');
      message.success('PDF generated successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      message.error('Failed to generate PDF');
    } finally {
      setDownloading(false);
    }
  };

  const updateCompletedSteps = (values) => {
    const completed = reportSections
      .filter((section) => values[section.key] && values[section.key].trim() !== "")
      .map((section) => section.key);
    setCompletedSteps(completed);
  };

  const addNewSection = () => {
    if (!newSectionTitle.trim()) return;
    const key = newSectionTitle.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newSection = {
      title: newSectionTitle.trim(),
      key,
      template: `Enter details for ${newSectionTitle.trim()}...`,
      placeholder: `Provide information about ${newSectionTitle.trim()}`
    };
    const newSections = [...reportSections, newSection];
    const newValues = {...sectionValues, [key]: ''};
    setReportSections(newSections);
    setSectionValues(newValues);
    form.setFieldsValue({...form.getFieldsValue(), [key]: ''});
    setNewSectionTitle('');
    setShowAddSection(false);
    // Save sections structure to localStorage
    localStorage.setItem(`attempt_sections_${incident?.id}`, JSON.stringify(newSections));
    localStorage.setItem(`attempt_report_${incident?.id}`, JSON.stringify(newValues));
  };

  const removeSection = (keyToRemove) => {
    setReportSections(reportSections.filter(s => s.key !== keyToRemove));
    const newValues = {...sectionValues};
    delete newValues[keyToRemove];
    setSectionValues(newValues);
    if (currentStep >= reportSections.length - 1) {
      setCurrentStep(Math.max(0, reportSections.length - 2));
    }
  };

  const isStepCompleted = (key) => completedSteps.includes(key);

  useEffect(() => {
    if (visible && incident?.id) {
      // Check localStorage first for unsaved work
      const savedData = localStorage.getItem(`attempt_report_${incident?.id}`);
      const savedSections = localStorage.getItem(`attempt_sections_${incident?.id}`);
      
      api
        .get(`/incidents/${incident.id}/get_attempt_initial_report/`)
        .then((response) => {
          const reportData = response.data;
          
          // If there's unsaved localStorage data, prioritize it
          if (savedData && savedSections) {
            try {
              const parsedData = JSON.parse(savedData);
              const parsedSections = JSON.parse(savedSections);
              
              if (parsedSections.length > 0 && Object.keys(parsedData).length > 0) {
                setSectionValues(parsedData);
                form.setFieldsValue(parsedData);
                setReportSections(parsedSections);
                updateCompletedSteps(parsedData);
                setReportData(null);
                setShowModeSelector(false);
                setIsEditMode(true);
                setActiveTab("form");
                return;
              }
            } catch (error) {
              console.error('Error parsing saved data:', error);
            }
          }
          
          setReportData(reportData);
          setShowModeSelector(true);
          setIsEditMode(false);
          
          if (reportData.file_upload) {
            setFileList([
              {
                uid: "-1",
                name: reportData.file_name || "attempt_report_file",
                status: "done",
                url: reportData.file_url,
              },
            ]);
            setSectionValues({});
            form.resetFields();
            setActiveTab("file");
          } else {
            const sections = reportData.sections || {};
            // Create sections array from loaded data
            const loadedSections = Object.keys(sections).map(key => {
              const existing = defaultSections.find(s => s.key === key);
              return existing || {
                title: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                key,
                template: `Enter details for ${key.replace(/_/g, ' ')}...`,
                placeholder: `Provide information about ${key.replace(/_/g, ' ')}`
              };
            });
            setReportSections(loadedSections.length > 0 ? loadedSections : []);
            setSectionValues(sections);
            // Set form values for all sections
            const formValues = {};
            loadedSections.forEach(section => {
              formValues[section.key] = sections[section.key] || '';
            });
            form.setFieldsValue(formValues);
            setFileList([]);
            setActiveTab("form");
            updateCompletedSteps(sections);
          }
        })
        .catch((error) => {
          console.error("Error fetching attempt report:", error);
          if (error.response?.status === 404) {
            // No report in database, check localStorage
            const savedData = localStorage.getItem(`attempt_report_${incident?.id}`);
            const savedSections = localStorage.getItem(`attempt_sections_${incident?.id}`);
            
            if (savedData && savedSections) {
              try {
                const parsedData = JSON.parse(savedData);
                const parsedSections = JSON.parse(savedSections);
                
                if (parsedSections.length > 0 && Object.keys(parsedData).length > 0) {
                  setSectionValues(parsedData);
                  form.setFieldsValue(parsedData);
                  setReportSections(parsedSections);
                  updateCompletedSteps(parsedData);
                  setReportData(null);
                  setShowModeSelector(false);
                  setIsEditMode(true);
                  setActiveTab("form");
                  return;
                }
              } catch (error) {
                console.error('Error parsing saved data:', error);
              }
            }
            
            // No report exists - show mode selector for new report
            setReportData(null);
            setSectionValues({});
            form.resetFields();
            setFileList([]);
            setCurrentStep(0);
            setCompletedSteps([]);
            setShowModeSelector(true);
            setIsEditMode(false); // Don't show edit mode, show mode selector first
          } else {
            message.error(error.response?.data?.detail || "Failed to fetch attempt report");
          }
        });
    } else if (visible) {
      // Try to restore from localStorage
      const savedData = localStorage.getItem(`attempt_report_${incident?.id}`);
      const savedSections = localStorage.getItem(`attempt_sections_${incident?.id}`);
      
      if (savedData || savedSections) {
        try {
          const parsedData = savedData ? JSON.parse(savedData) : {};
          const parsedSections = savedSections ? JSON.parse(savedSections) : [];
          
          setSectionValues(parsedData);
          form.setFieldsValue(parsedData);
          setReportSections(parsedSections);
          updateCompletedSteps(parsedData);
          
          console.log('Restored from localStorage:', { parsedData, parsedSections });
        } catch (error) {
          console.error('Error parsing saved data:', error);
        }
      } else {
        setReportSections([]);
        setSectionValues({});
        form.resetFields();
      }
      setFileList([]);
      setReportData(null);
      setActiveTab("form");
      setCurrentStep(0);
      setCompletedSteps([]);
      setShowModeSelector(true);
      setIsEditMode(false); // Show mode selector first for new reports
    }
  }, [visible, incident, form]);

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('incident', incident.id);
      
      const isFileUpload = activeTab === 'file' && fileList.length > 0;
      const isUpdate = reportData;
      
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
        if (isUpdate && reportData?.file_upload) {
          formData.append('clear_file', 'true');
        }
        
        // Collect sections data properly
        const sectionsToSubmit = {};
        reportSections.forEach(section => {
          const value = form.getFieldValue(section.key) || sectionValues[section.key] || '';
          sectionsToSubmit[section.key] = value;
        });
        
        console.log('Sections to submit:', sectionsToSubmit);
        
        // Send sections as JSON string
        formData.append('sections', JSON.stringify(sectionsToSubmit));
      }
      
      if (isUpdate) {
        formData.append('id', reportData.id);
      }
      
      const response = await api.post(`/incidents/${incident.id}/submit_initial_report_attempt/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      // Only call onSuccess if the backend confirms success
      if (response.status === 200 || response.status === 201) {
        message.success(isUpdate ? 'Attempt initial report updated successfully' : 'Attempt initial report submitted successfully');
        // Clear localStorage after successful submission
        localStorage.removeItem(`attempt_report_${incident.id}`);
        localStorage.removeItem(`attempt_sections_${incident.id}`);
        onSuccess();
      }
    } catch (error) {
      console.error('Error submitting attempt initial report:', error);
      message.error('Failed to submit attempt initial report');
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => {
    const currentSection = reportSections[currentStep];
    const currentValue = form.getFieldValue(currentSection.key);
    const newValues = { ...sectionValues, [currentSection.key]: currentValue };
    setSectionValues(newValues);
    updateCompletedSteps(newValues);
    if (currentStep < reportSections.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    const currentSection = reportSections[currentStep];
    const currentValue = form.getFieldValue(currentSection.key);
    const newValues = { ...sectionValues, [currentSection.key]: currentValue };
    setSectionValues(newValues);
    updateCompletedSteps(newValues);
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
    console.log('Saving to localStorage:', newValues);
    localStorage.setItem(`attempt_report_${incident?.id}`, JSON.stringify(newValues));
    localStorage.setItem(`attempt_sections_${incident?.id}`, JSON.stringify(reportSections));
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
        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={5} style={{ color: isDarkMode ? '#d0d0d0' : undefined, margin: 0 }}>
            Report Sections
          </Title>
          <Button 
            type="text" 
            size="small" 
            onClick={() => setShowAddSection(true)}
            style={{ color: isDarkMode ? '#1890ff' : '#1890ff' }}
          >
            + Add
          </Button>
        </div>
        <div>
          {reportSections.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: isDarkMode ? '#a0a0a0' : '#666' }}>
              <Text type="secondary">No sections yet</Text>
            </div>
          ) : (
            reportSections.map((section, index) => {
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
                <Button 
                  type="text" 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); removeSection(section.key); }}
                  style={{ marginLeft: 'auto', color: '#ff4d4f' }}
                >
                  ×
                </Button>
              </div>
            );
          })
          )}
        </div>
        {showAddSection && (
          <div style={{ marginTop: '16px', padding: '12px', backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5', borderRadius: '6px' }}>
            <Input
              placeholder="Section title"
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              onPressEnter={addNewSection}
              style={{ marginBottom: '8px' }}
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button size="small" type="primary" onClick={addNewSection}>Add</Button>
              <Button size="small" onClick={() => { setShowAddSection(false); setNewSectionTitle(''); }}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>
    );
  };

  const renderMainContent = () => {
    if (reportSections.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Text type="secondary" style={{ fontSize: '16px' }}>
            No sections added yet. Click "+ Add" to create your first section.
          </Text>
        </div>
      );
    }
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
                      value={sectionValues[section.key] || form.getFieldValue(section.key) || ''}
                      onChange={(value) => handleSectionChange(value, section.key)}
                      placeholder={section.placeholder}
                    />
                  ) : (
                    <MarkdownEditor 
                      form={form} 
                      isDarkMode={isDarkMode} 
                      fieldName={section.key}
                      value={sectionValues[section.key] || form.getFieldValue(section.key) || ''}
                      onChange={(value) => handleSectionChange(value, section.key)}
                      placeholder={section.placeholder}
                    />
                  )}
                </Form.Item>
              ))}
            </Card>
            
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
                  // Show all sections in live preview, even if empty
                  return (
                    <div key={section.key} style={{ marginBottom: '24px' }}>
                      <Title level={4} style={{ color: isDarkMode ? '#d0d0d0' : undefined, marginBottom: '12px' }}>
                        {section.title}
                      </Title>
                      {(() => {
                        const content = sectionValues[section.key] || '';
                        const containsHtml = /<[^>]*>/g.test(content);
                        
                        if (!content || content.trim() === '') {
                          return (
                            <div style={{ 
                              color: isDarkMode ? '#888' : '#999', 
                              fontStyle: 'italic',
                              padding: '20px',
                              textAlign: 'center',
                              backgroundColor: isDarkMode ? '#2a2a2a' : '#f5f5f5',
                              borderRadius: '4px'
                            }}>
                              {section.placeholder || 'No content yet...'}
                            </div>
                          );
                        }
                        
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
      <Modal
        title={
          <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
            {reportData ? 'View Attempt Initial Report' : 'Submit Attempt Initial Report'}
          </div>
        }
        open={visible}
        onCancel={() => {
          // Save current state before closing
          if (Object.keys(sectionValues).length > 0) {
            localStorage.setItem(`attempt_report_${incident?.id}`, JSON.stringify(sectionValues));
          }
          if (reportSections.length > 0) {
            localStorage.setItem(`attempt_sections_${incident?.id}`, JSON.stringify(reportSections));
          }
          onCancel();
        }}
        width={1400}
        footer={null}
        bodyStyle={{ 
          backgroundColor: isDarkMode ? '#141414' : undefined,
          padding: '20px',
          maxHeight: '80vh',
          overflowY: !isEditMode && reportData ? 'auto' : 'hidden',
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
        {!isEditMode && reportData ? (
          <div style={{ 
            background: isDarkMode ? '#1a1a1a' : '#ffffff',
            borderRadius: '12px',
            padding: '24px',
            minHeight: '50vh'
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
                  Attempt Initial Report
                </Title>
                <Text style={{ 
                  color: isDarkMode ? '#a0a0a0' : '#64748b',
                  fontSize: '14px'
                }}>
                  {reportData.file_upload ? 'File-based Report' : 'Form-based Report'}
                </Text>
              </div>
              <Space size="middle">
                <Button
                  type="primary"
                  onClick={() => {
                    setActiveTab(reportData.file_upload ? 'file' : 'form');
                    setIsEditMode(true);
                    setShowModeSelector(false);
                  }}
                  icon={<EditOutlined />}
                >
                  Edit Report
                </Button>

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
                  Preview
                </Button>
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
                      Attempt Report Attachment
                    </Text>
                  </div>
                </div>
              </Card>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {(reportData.sections?.title || reportData.title) && (
                  <Title level={2} style={{
                    color: isDarkMode ? '#ffffff' : '#1e293b',
                    margin: '0 0 24px 0',
                    fontSize: '28px',
                    fontWeight: '600',
                    textAlign: 'center',
                    lineHeight: '1.2'
                  }}>
                    {(reportData.sections?.title || reportData.title).replace(/<[^>]*>/g, '').trim()}
                  </Title>
                )}
                
                {reportData.sections && Object.entries(reportData.sections).map(
                  ([key, content]) =>
                    key !== 'title' && content && (
                      <Card key={key} style={{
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
                            {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </Title>
                        </div>
                        <div style={{ padding: '20px' }}>
                          {(() => {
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
        ) : !showModeSelector ? (
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            onValuesChange={(changedValues, allValues) => {
              // Update sectionValues in real-time for live preview
              const newSectionValues = { ...sectionValues };
              Object.keys(changedValues).forEach(key => {
                if (reportSections.some(section => section.key === key)) {
                  newSectionValues[key] = changedValues[key];
                }
              });
              setSectionValues(newSectionValues);
            }}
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
              <Button 
                onClick={() => {
                  // Save current state before canceling
                  if (Object.keys(sectionValues).length > 0) {
                    localStorage.setItem(`attempt_report_${incident?.id}`, JSON.stringify(sectionValues));
                  }
                  if (reportSections.length > 0) {
                    localStorage.setItem(`attempt_sections_${incident?.id}`, JSON.stringify(reportSections));
                  }
                  onCancel();
                }}
                style={{
                  backgroundColor: isDarkMode ? '#2a2a2a' : undefined,
                  color: isDarkMode ? '#d0d0d0' : undefined,
                  borderColor: isDarkMode ? '#444' : undefined,
                }}
              >
                Cancel
              </Button>
              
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
                Save
              </Button>
            </div>
          </Form>
        ) : null}
      </Modal>
      
      <AttemptInitialReportPreview
        visible={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        report={reportData || {
          file_upload: activeTab === 'file',
          file_name: fileList[0]?.name,
          sections: sectionValues
        }}
        isDarkMode={isDarkMode}
      />
      
      <AttemptInitialReportModeSelector
        visible={showModeSelector}
        onCancel={() => {
          setShowModeSelector(false);
          if (!reportData) {
            onCancel();
          } else {
            setIsEditMode(false);
          }
        }}
        onSelectMode={(mode) => {
          if (mode === 'view') {
            setShowModeSelector(false);
            setIsEditMode(false);
          } else {
            setActiveTab(mode);
            setShowModeSelector(false);
            setIsEditMode(true);
          }
        }}
        onDeleteExisting={async () => {
          try {
            await api.delete(`/incidents/${incident.id}/delete_attempt_initial_report/`);
            setReportData(null);
            setSectionValues({});
            form.resetFields();
            setFileList([]);
            setCurrentStep(0);
            setCompletedSteps([]);
            setActiveTab(reportData?.file_upload ? 'form' : 'file');
            setShowModeSelector(false);
            setIsEditMode(true);
            message.success('Report deleted successfully');
          } catch (error) {
            console.error('Error deleting report:', error);
            message.error('Failed to delete report');
          }
        }}
        isDarkMode={isDarkMode}
        hasExistingReport={!!reportData}
        existingReportType={reportData?.file_upload ? 'file' : 'form'}
      />
      

    </ConfigProvider>
  );
};

export default SubmitAttemptInitialReportModal;