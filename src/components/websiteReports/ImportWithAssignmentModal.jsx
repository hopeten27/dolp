import React, { useState, useEffect } from 'react';
import {
  Modal,
  Steps,
  Button,
  Descriptions,
  Select,
  Input,
  message,
  Space,
  Checkbox,
  Switch,
  Radio,
  Tooltip,
  Avatar,
  ConfigProvider,
  theme,
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  UnlockOutlined,
  StarOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import api from '../../api';
import { useTheme } from '../../context/ThemeContext';
import PriorityGridCalculator from '../common/PriorityGridCalculator';
import { importReportAsIncident } from '../../services/websiteReportsApi';

const { Step } = Steps;
const { TextArea } = Input;
const { Option } = Select;

const ImportWithAssignmentModal = ({ 
  visible, 
  report, 
  reportType, 
  onCancel, 
  onSuccess 
}) => {
  const { isDarkMode } = useTheme();
  const [currentStep, setCurrentStep] = useState(0);
  const [importing, setImporting] = useState(false);
  
  // Import details
  const [reviewerNotes, setReviewerNotes] = useState('');
  
  // Assignment details
  const [irAnalysts, setIrAnalysts] = useState([]);
  const [selectedAnalysts, setSelectedAnalysts] = useState([]);
  const [leadAnalystId, setLeadAnalystId] = useState(null);
  const [isConfidential, setIsConfidential] = useState(false);
  const [priority, setPriority] = useState(null);
  const [impact, setImpact] = useState(null);
  const [urgency, setUrgency] = useState(null);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (visible) {
      fetchIrAnalysts();
      resetForm();
    }
  }, [visible]);

  const resetForm = () => {
    setCurrentStep(0);
    setReviewerNotes('');
    setSelectedAnalysts([]);
    setLeadAnalystId(null);
    setIsConfidential(false);
    setPriority(null);
    setImpact(null);
    setUrgency(null);
    setSearchText('');
  };

  const fetchIrAnalysts = async () => {
    try {
      const response = await api.get('/users/ir-analysts/');
      const analysts = response.data.results || response.data;
      setIrAnalysts(analysts.filter(u => u.is_active !== false));
    } catch (error) {
      console.error('Error fetching IR Analysts:', error);
      message.error('Failed to fetch IR Analysts');
    }
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      // Map report type to backend format
      const reportTypeMap = {
        'personal': 'PERSONAL',
        'organizational': 'ORGANIZATIONAL',
        'vulnerability': 'VULNERABILITY',
        'cop': 'COP',
        'malware': 'MALWARE',
        'abuse': 'ABUSE'
      };

      const reportData = {
        external_report_id: report.id.toString(),
        report_type: reportTypeMap[reportType] || 'PERSONAL',
        report_data: report,
        reviewer_notes: reviewerNotes || `Imported from ${reportType} reports`,
        // Include assignment data in import request
        assignment_data: selectedAnalysts.length > 0 ? {
          analyst_ids: selectedAnalysts,
          lead_analyst_id: leadAnalystId || (selectedAnalysts.length === 1 ? selectedAnalysts[0] : null),
          is_confidential: isConfidential,
          priority: priority,
          impact: impact,
          urgency: urgency,
        } : null
      };

      const response = await importReportAsIncident(reportData);

      message.success('Report imported and assigned successfully!');
      onSuccess && onSuccess();
      onCancel();
    } catch (error) {
      console.error('Error importing report:', error);
      message.error(error.response?.data?.error || 'Failed to import report');
    } finally {
      setImporting(false);
    }
  };

  const toggleAnalystSelection = (analystId) => {
    setSelectedAnalysts(prev => {
      if (prev.includes(analystId)) {
        if (leadAnalystId === analystId) {
          setLeadAnalystId(null);
        }
        return prev.filter(id => id !== analystId);
      }
      const newSelected = [...prev, analystId];
      if (newSelected.length === 1 && !leadAnalystId) {
        setLeadAnalystId(analystId);
      }
      return newSelected;
    });
  };

  const filteredAnalysts = irAnalysts.filter(analyst =>
    `${analyst.first_name} ${analyst.last_name}`
      .toLowerCase()
      .includes(searchText.toLowerCase())
  );

  const steps = [
    {
      title: 'Review Report',
      content: (
        <div>
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Report ID">{report?.id}</Descriptions.Item>
            <Descriptions.Item label="Reporter">
              {report?.full_name || report?.organization_name || 'N/A'}
            </Descriptions.Item>
            <Descriptions.Item label="Email">{report?.email || 'N/A'}</Descriptions.Item>
            <Descriptions.Item label="Type">{reportType}</Descriptions.Item>
          </Descriptions>
          
          <div style={{ marginTop: 16 }}>
            <p><strong>Reviewer Notes:</strong></p>
            <TextArea
              placeholder="Add your review comments here..."
              value={reviewerNotes}
              onChange={(e) => setReviewerNotes(e.target.value)}
              rows={3}
              maxLength={500}
              showCount
            />
          </div>
        </div>
      )
    },
    {
      title: 'Assignment (Optional)',
      content: (
        <div>
          <div style={{ 
            marginBottom: 16,
            backgroundColor: isDarkMode ? '#2a2a2a' : '#f0f2f5',
            padding: 16,
            borderRadius: 8
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Tooltip title="Mark incident as confidential">
                  <span style={{ marginRight: 8, color: isDarkMode ? '#a0a0a0' : '#666' }}>
                    Confidential:
                  </span>
                </Tooltip>
                <Switch
                  checkedChildren={<LockOutlined />}
                  unCheckedChildren={<UnlockOutlined />}
                  checked={isConfidential}
                  onChange={setIsConfidential}
                />
              </div>
              {selectedAnalysts.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ marginRight: 8, color: isDarkMode ? '#a0a0a0' : '#666' }}>
                    Lead Required
                  </span>
                  <StarOutlined style={{ color: '#faad14' }} />
                </div>
              )}
            </div>
            
            <PriorityGridCalculator
              onPriorityChange={setPriority}
              onPriorityDataChange={({ impact, urgency }) => {
                setImpact(impact);
                setUrgency(urgency);
              }}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Search analysts..."
              onChange={(e) => setSearchText(e.target.value)}
              style={{ borderRadius: 8 }}
            />
          </div>

          <div style={{
            maxHeight: 300,
            overflowY: 'auto',
            backgroundColor: isDarkMode ? '#2a2a2a' : 'white',
            borderRadius: 8,
            padding: 8
          }}>
            {filteredAnalysts.map(analyst => (
              <div
                key={analyst.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px 8px',
                  borderBottom: `1px solid ${isDarkMode ? '#3a3a3a' : '#f0f0f0'}`,
                  backgroundColor: selectedAnalysts.includes(analyst.id)
                    ? isDarkMode ? '#1f3a58' : '#e6f7ff'
                    : 'transparent',
                  borderRadius: 4,
                  marginBottom: 4
                }}
              >
                <Checkbox
                  checked={selectedAnalysts.includes(analyst.id)}
                  onChange={() => toggleAnalystSelection(analyst.id)}
                  style={{ marginRight: 12 }}
                />
                
                <Avatar
                  src={analyst.photo}
                  icon={<UserOutlined />}
                  style={{ marginRight: 12 }}
                />
                
                <div style={{ flexGrow: 1 }}>
                  <div style={{ fontWeight: 500 }}>
                    {analyst.first_name} {analyst.last_name}
                  </div>
                  <div style={{ fontSize: 12, color: isDarkMode ? '#a0a0a0' : '#666' }}>
                    {analyst.username}
                  </div>
                </div>

                {selectedAnalysts.includes(analyst.id) && selectedAnalysts.length > 1 && (
                  <Radio
                    checked={leadAnalystId === analyst.id}
                    onChange={() => setLeadAnalystId(analyst.id)}
                  >
                    <Tooltip title="Set as lead analyst">
                      <StarOutlined style={{ 
                        color: leadAnalystId === analyst.id ? '#faad14' : '#a0a0a0' 
                      }} />
                    </Tooltip>
                  </Radio>
                )}
              </div>
            ))}
          </div>

          {selectedAnalysts.length > 0 && (
            <div style={{
              marginTop: 16,
              padding: 12,
              backgroundColor: isDarkMode ? '#2a2a2a' : '#f0f2f5',
              borderRadius: 8
            }}>
              <div>Selected: {selectedAnalysts.length} analyst(s)</div>
              {leadAnalystId && (
                <div>
                  Lead: {irAnalysts.find(a => a.id === leadAnalystId)?.first_name} {irAnalysts.find(a => a.id === leadAnalystId)?.last_name}
                </div>
              )}
            </div>
          )}
        </div>
      )
    }
  ];

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <Modal
        title="Import Report as Incident"
        open={visible}
        onCancel={onCancel}
        width={600}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>
              {currentStep > 0 && (
                <Button onClick={() => setCurrentStep(currentStep - 1)}>
                  Previous
                </Button>
              )}
            </div>
            <Space>
              <Button onClick={onCancel}>Cancel</Button>
              {currentStep < steps.length - 1 ? (
                <Button 
                  type="primary" 
                  onClick={() => setCurrentStep(currentStep + 1)}
                >
                  Next
                </Button>
              ) : (
                <Button 
                  type="primary" 
                  loading={importing}
                  onClick={handleImport}
                >
                  Import {selectedAnalysts.length > 0 ? '& Assign' : ''}
                </Button>
              )}
            </Space>
          </div>
        }
      >
        <Steps current={currentStep} style={{ marginBottom: 24 }}>
          {steps.map(step => (
            <Step key={step.title} title={step.title} />
          ))}
        </Steps>
        
        <div>{steps[currentStep].content}</div>
      </Modal>
    </ConfigProvider>
  );
};

export default ImportWithAssignmentModal;