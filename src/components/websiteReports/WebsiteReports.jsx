import React, { useState, useEffect } from 'react';
import {
  Card,
  Tabs,
  Table,
  Tag,
  Space,
  Button,
  Input,
  DatePicker,
  Select,
  message,
  Typography,
  Row,
  Col,
  Statistic,
  Badge,
  Modal,
  Descriptions
} from 'antd';
import { useAuth } from '../../context/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

import {
  EyeOutlined,
  SearchOutlined,
  ReloadOutlined,
  ExportOutlined,
  FilterOutlined,
  UserOutlined,
  PhoneOutlined,
  MailOutlined,
  HomeOutlined,
  CalendarOutlined,
  FlagOutlined,
  WarningOutlined,
  SafetyOutlined,
  TeamOutlined,
  GlobalOutlined,
  FileTextOutlined,
  SecurityScanOutlined,
  BugOutlined,
  ExclamationCircleOutlined,
  ImportOutlined,
  LinkOutlined,
  PaperClipOutlined,
  DownloadOutlined,
  InboxOutlined
} from '@ant-design/icons';

import {
  fetchPersonalReports,
  fetchOrganizationalReports,
  fetchCOPReports,
  fetchVulnerabilityReports,
  fetchMalwareReports,
  fetchAbuseReports,
  importReportAsIncident
} from '../../services/websiteReportsApi';
import ImportWithAssignmentModal from './ImportWithAssignmentModal';
import moment from 'moment';
import '../../styles/WebsiteReports.css';
import api from '../../api';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const WebsiteReports = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get available tabs based on user role
  const getAvailableTabs = () => {
    if (!user) return [];

    const allTabs = [
      { key: 'personal', label: 'Personal Reports' },
      { key: 'organizational', label: 'Organizational Reports' },
      { key: 'cop', label: 'COP Reports' },
      { key: 'vulnerability', label: 'Vulnerability Reports' },
      { key: 'malware', label: 'Malware Reports' },
      { key: 'abuse', label: 'Abuse Reports' }
    ];

    const { role } = user;

    if (role === 'IR_ADMIN') {
      return allTabs;
    }

    if (role === 'SOC_ADMIN') {
      return [];
    }

    return allTabs;
  };

  const [activeTab, setActiveTab] = useState(getAvailableTabs()[0]?.key || 'personal');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [impactFilter, setImpactFilter] = useState('all');
  const [dateRange, setDateRange] = useState([null, null]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [selectedReportToImport, setSelectedReportToImport] = useState(null);
  const [assignedTo, setAssignedTo] = useState(null);
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [socAnalysts, setSocAnalysts] = useState([]);
  const [importing, setImporting] = useState(false);
  const [enhancedImportModalVisible, setEnhancedImportModalVisible] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [importedReports, setImportedReports] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });

  // Fetch data based on active tab
  const fetchData = React.useCallback(async () => {
    setLoading(true);
    try {
      let response;
      switch (activeTab) {
        case 'personal':
          response = await fetchPersonalReports();
          break;
        case 'organizational':
          response = await fetchOrganizationalReports();
          break;
        case 'cop':
          response = await fetchCOPReports();
          break;
        case 'vulnerability':
          response = await fetchVulnerabilityReports();
          break;
        case 'malware':
          response = await fetchMalwareReports();
          break;
        case 'abuse':
          response = await fetchAbuseReports();
          break;
        default:
          response = [];
      }

      // Get imported report IDs from backend - filter by report type
      try {
        const reportTypeMap = {
          'personal': 'PERSONAL',
          'organizational': 'ORGANIZATIONAL',
          'cop': 'COP',
          'vulnerability': 'VULNERABILITY',
          'malware': 'MALWARE',
          'abuse': 'ABUSE'
        };
        const reportType = reportTypeMap[activeTab];

        const importedResponse = await api.get(`/external-reports/?report_type=${reportType}`);
        const importedIds = importedResponse.data.map(report => parseInt(report.external_report_id));
        const filteredResponse = response.filter(report => !importedIds.includes(report.id));

        setData(filteredResponse);
        setFilteredData(filteredResponse);
        setPagination(prev => ({ ...prev, total: filteredResponse.length }));
      } catch {
        // If can't fetch imported reports, show all
        setData(response);
        setFilteredData(response);
        setPagination(prev => ({ ...prev, total: response.length }));
      }
    } catch {
      message.error(`Failed to fetch ${activeTab} reports`);
      setData([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  // Apply filters
  useEffect(() => {
    const sourceData = showArchived ? importedReports : data;
    let filtered = [...sourceData];

    // Search filter
    if (searchText) {
      filtered = filtered.filter(item =>
        Object.values(item).some(value =>
          value && value.toString().toLowerCase().includes(searchText.toLowerCase())
        )
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => item.status === statusFilter);
    }

    // Impact/Severity/Urgency filter
    if (impactFilter !== 'all') {
      filtered = filtered.filter(item =>
        item.impact === impactFilter ||
        item.severity === impactFilter ||
        item.urgency_level === impactFilter
      );
    }

    // Date range filter
    if (dateRange[0] && dateRange[1]) {
      filtered = filtered.filter(item => {
        const itemDate = moment(item.created_at);
        return itemDate.isBetween(dateRange[0], dateRange[1], 'day', '[]');
      });
    }

    setFilteredData(filtered);
    setPagination(prev => ({ ...prev, total: filtered.length, current: 1 }));
  }, [data, importedReports, showArchived, searchText, statusFilter, impactFilter, dateRange]);

  // Fetch archived reports for current tab
  const fetchArchivedReports = React.useCallback(async () => {
    try {
      // Map all tab types to backend report types
      const reportTypeMap = {
        'personal': 'PERSONAL',
        'organizational': 'ORGANIZATIONAL',
        'cop': 'COP',
        'vulnerability': 'VULNERABILITY',
        'malware': 'MALWARE',
        'abuse': 'ABUSE'
      };

      const reportType = reportTypeMap[activeTab];
      if (!reportType) {
        setImportedReports([]);
        return;
      }

      const importedResponse = await api.get(`/external-reports/?report_type=${reportType}`);
      const importedReportIds = importedResponse.data.map(report => parseInt(report.external_report_id));

      let allReports = [];
      switch (activeTab) {
        case 'personal':
          allReports = await fetchPersonalReports();
          break;
        case 'organizational':
          allReports = await fetchOrganizationalReports();
          break;
        case 'cop':
          allReports = await fetchCOPReports();
          break;
        case 'vulnerability':
          allReports = await fetchVulnerabilityReports();
          break;
        case 'malware':
          allReports = await fetchMalwareReports();
          break;
        case 'abuse':
          allReports = await fetchAbuseReports();
          break;
        default:
          allReports = [];
      }

      const imported = allReports.filter(report => importedReportIds.includes(report.id));
      setImportedReports(imported);
    } catch {
      setImportedReports([]);
    }
  }, [activeTab]);

  // Fetch data when tab changes
  useEffect(() => {
    if (showArchived) {
      fetchArchivedReports();
    } else {
      fetchData();
    }
  }, [activeTab, showArchived, fetchData, fetchArchivedReports]);



  // Get status color
  const getStatusColor = (status) => {
    const colors = {
      pending: 'orange',
      in_progress: 'blue',
      resolved: 'green',
      closed: 'gray'
    };
    return colors[status] || 'default';
  };

  // Get impact color
  const getImpactColor = (impact) => {
    const colors = {
      high: 'red',
      medium: 'orange',
      low: 'green'
    };
    return colors[impact] || 'default';
  };

  // Common columns for all report types
  const getCommonColumns = () => [
    {
      title: 'Tracking ID',
      dataIndex: 'tracking_id',
      key: 'tracking_id',
      width: 150,
      render: (trackingId, record) => <Text strong>{trackingId || `#${record.id}`}</Text>
    },
    {
      title: 'Reporter',
      dataIndex: 'full_name',
      key: 'full_name',
      render: (name, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{name || 'Anonymous'}</Text>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {record.email || 'N/A'}
          </Text>
        </Space>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {status?.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Impact',
      dataIndex: 'impact',
      key: 'impact',
      render: (impact) => (
        <Tag color={getImpactColor(impact)}>
          {impact?.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      sorter: (a, b) => moment(a.created_at).unix() - moment(b.created_at).unix(),
      defaultSortOrder: 'descend',
      render: (date) => moment(date).format('MMM DD, YYYY HH:mm')
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetails(record)}
            size="small"
            title="View Details"
          />
          {(activeTab === 'personal' || activeTab === 'organizational' || activeTab === 'vulnerability' || activeTab === 'cop' || activeTab === 'malware' || activeTab === 'abuse') && (
            <Button
              type="primary"
              icon={<ImportOutlined style={{ color: '#000' }} />}
              onClick={() => {
                setSelectedReportToImport(record);
                setEnhancedImportModalVisible(true);
              }}
              size="small"
              title="Import & Assign"
            />
          )}
        </Space>
      )
    }
  ];

  // Personal reports specific columns
  const personalColumns = [
    ...getCommonColumns().slice(0, -2),
    {
      title: 'Attack Type',
      dataIndex: 'attack_type',
      key: 'attack_type',
      render: (type, record) => (
        <Text>{typeof type === 'object' && type?.name ? type.name : (type || record.other_attack_type || 'N/A')}</Text>
      )
    },
    ...getCommonColumns().slice(-2)
  ];

  // Organizational reports specific columns
  const organizationalColumns = [
    ...getCommonColumns().slice(0, 2),
    {
      title: 'Organization',
      dataIndex: 'organization_name',
      key: 'organization_name',
      render: (name, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{name}</Text>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {record.organization_type}
          </Text>
        </Space>
      )
    },
    ...getCommonColumns().slice(2, -2),
    {
      title: 'Affected Systems',
      dataIndex: 'affected_systems',
      key: 'affected_systems',
      render: (count) => (
        <Badge count={count} style={{ backgroundColor: '#52c41a' }} />
      )
    },
    ...getCommonColumns().slice(-2)
  ];

  // COP reports specific columns
  const copColumns = [
    ...getCommonColumns().slice(0, -2),
    {
      title: 'Incident Type',
      dataIndex: 'incident_type',
      key: 'incident_type',
      render: (type) => (
        <Tag color="purple">{type?.replace('_', ' ').toUpperCase()}</Tag>
      )
    },
    {
      title: 'Platform',
      dataIndex: 'platform',
      key: 'platform',
      render: (platform) => (
        <Tag color="blue">{platform}</Tag>
      )
    },
    {
      title: 'Victim Age',
      dataIndex: 'victim_age_range',
      key: 'victim_age_range',
      render: (age) => (
        <Tag color="orange">{age?.replace('_', '-')}</Tag>
      )
    },
    ...getCommonColumns().slice(-2)
  ];

  // Vulnerability reports specific columns
  const vulnerabilityColumns = [
    ...getCommonColumns().slice(0, 2),
    {
      title: 'Vulnerability Type',
      dataIndex: 'vulnerability_type',
      key: 'vulnerability_type',
      render: (type) => (
        <Tag color="red">{type?.replace('_', ' ').toUpperCase()}</Tag>
      )
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity) => {
        const colors = {
          critical: 'red',
          high: 'orange',
          medium: 'yellow',
          low: 'green'
        };
        return (
          <Tag color={colors[severity] || 'default'}>
            {severity?.toUpperCase()}
          </Tag>
        );
      }
    },
    {
      title: 'Affected System',
      dataIndex: 'affected_system',
      key: 'affected_system',
      render: (system) => <Text>{system}</Text>
    },
    ...getCommonColumns().slice(2, -2),
    ...getCommonColumns().slice(-2)
  ];

  // Malware reports specific columns
  const malwareColumns = [
    ...getCommonColumns().slice(0, 2),
    {
      title: 'Malware Type',
      dataIndex: 'malware_type',
      key: 'malware_type',
      render: (type) => (
        <Tag color="volcano">{type?.replace('_', ' ').toUpperCase()}</Tag>
      )
    },
    {
      title: 'Platform',
      dataIndex: 'affected_platform',
      key: 'affected_platform',
      render: (platform) => (
        <Tag color="blue">{platform?.toUpperCase()}</Tag>
      )
    },
    {
      title: 'Detection Method',
      dataIndex: 'detection_method',
      key: 'detection_method',
      render: (method) => (
        <Tag color="cyan">{method?.replace('_', ' ').toUpperCase()}</Tag>
      )
    },
    ...getCommonColumns().slice(2, -2),
    ...getCommonColumns().slice(-2)
  ];

  // Abuse reports specific columns
  const abuseColumns = [
    ...getCommonColumns().slice(0, 2),
    {
      title: 'Abuse Type',
      dataIndex: 'abuse_type',
      key: 'abuse_type',
      render: (type) => (
        <Tag color="magenta">{type?.replace('_', ' ').toUpperCase()}</Tag>
      )
    },
    {
      title: 'Platform',
      dataIndex: 'platform_name',
      key: 'platform_name',
      render: (platform) => (
        <Tag color="blue">{platform}</Tag>
      )
    },
    {
      title: 'Urgency',
      dataIndex: 'urgency_level',
      key: 'urgency_level',
      render: (urgency) => {
        const colors = {
          high: 'red',
          medium: 'orange',
          low: 'green'
        };
        return (
          <Tag color={colors[urgency] || 'default'}>
            {urgency?.toUpperCase()}
          </Tag>
        );
      }
    },
    ...getCommonColumns().slice(2, -2),
    ...getCommonColumns().slice(-2)
  ];

  const handleViewDetails = (record) => {
    setSelectedReport(record);
    setDetailModalVisible(true);
  };

  const handleImportClick = async (record) => {
    setSelectedReportToImport(record);

    // Fetch SOC analysts from API
    try {
      const response = await api.get('/users/soc-analysts/');
      const analysts = response.data;
      setSocAnalysts(analysts);
    } catch (error) {
      console.error('Error fetching SOC analysts:', error);
      message.error('Failed to fetch SOC analysts');
    }

    setImportModalVisible(true);
  };

  const handleImport = async () => {
    if (!selectedReportToImport) return;

    setImporting(true);
    try {
      // Determine report type
      let reportType = 'PERSONAL';
      if (activeTab === 'organizational') {
        reportType = 'ORGANIZATIONAL';
      }

      const reportData = {
        external_report_id: selectedReportToImport.id.toString(),
        report_type: reportType,
        report_data: selectedReportToImport,
        assigned_to: assignedTo,
        reviewer_notes: reviewerNotes || `Imported from ${activeTab} reports`
      };

      const response = await importReportAsIncident(reportData);

      // Show success message with link to view incident
      const incidentUrl = `/incidents/${response.incident_id}`;
      message.success({
        content: (
          <span>
            Report imported successfully!&nbsp;
            <a
              href={incidentUrl}
              onClick={(e) => {
                e.preventDefault();
                window.location.href = incidentUrl;
              }}
              style={{ textDecoration: 'underline' }}
            >
              View Incident <LinkOutlined />
            </a>
          </span>
        ),
        duration: 5
      });

      setImportModalVisible(false);
      setSelectedReportToImport(null);
      setAssignedTo(null);
      setReviewerNotes('');

      // Add to imported reports and remove from current data
      setImportedReports(prev => [...prev, { ...selectedReportToImport, importedFromTab: activeTab }]);
      setData(prev => prev.filter(item => item.id !== selectedReportToImport.id));
      setFilteredData(prev => prev.filter(item => item.id !== selectedReportToImport.id));

      // Force refresh of sidebar badge with multiple approaches
      queryClient.invalidateQueries({ queryKey: ['website-reports-counts'] });
      queryClient.removeQueries({ queryKey: ['website-reports-counts'] });

      // Also try to trigger a window event as fallback
      window.dispatchEvent(new CustomEvent('websiteReportImported'));

    } catch (error) {
      console.error('Error importing report:', error);
      message.error(error.response?.data?.error || 'Failed to import report');
    } finally {
      setImporting(false);
    }
  };

  const handleRefresh = () => {
    fetchData();
  };

  const handleExport = () => {
    // TODO: Implement export functionality
    message.info('Export functionality will be implemented');
  };



  const resetFilters = () => {
    setSearchText('');
    setStatusFilter('all');
    setImpactFilter('all');
    setDateRange([null, null]);
  };

  // Get current columns based on active tab
  const getCurrentColumns = () => {
    switch (activeTab) {
      case 'personal':
        return personalColumns;
      case 'organizational':
        return organizationalColumns;
      case 'cop':
        return copColumns;
      case 'vulnerability':
        return vulnerabilityColumns;
      case 'malware':
        return malwareColumns;
      case 'abuse':
        return abuseColumns;
      default:
        return getCommonColumns();
    }
  };

  // Get statistics
  const getStatistics = () => {
    const sourceData = showArchived ? importedReports : data;
    const total = sourceData.length;
    const pending = sourceData.filter(item => item.status === 'pending').length;
    const inProgress = sourceData.filter(item => item.status === 'in_progress').length;
    const resolved = sourceData.filter(item => item.status === 'resolved').length;
    const highImpact = sourceData.filter(item =>
      item.impact === 'high' ||
      item.severity === 'critical' ||
      item.severity === 'high' ||
      item.urgency_level === 'high'
    ).length;

    return { total, pending, inProgress, resolved, highImpact };
  };

  const stats = getStatistics();

  return (
    <div className="website-reports-container">
      <div className="website-reports-header">
        <Title level={2} className="website-reports-title">
          <GlobalOutlined style={{ marginRight: '12px' }} />
          ETHIO-CERT Website Reports Dashboard
        </Title>
        <Text className="website-reports-subtitle">
          Monitor and manage incident reports from external sources
        </Text>
      </div>



      {/* Statistics Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }} className="website-reports-stats">
        <Col xs={24} sm={12} md={12} lg={12} xl={12} xxl={4}>
          <Card style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)' }}>
            <Statistic
              title={showArchived ? "Imported Reports" : "Total Reports"}
              value={stats.total}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={12} xl={12} xxl={4}>
          <Card style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)' }}>
            <Statistic
              title="Pending"
              value={stats.pending}
              prefix={<WarningOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={12} xl={12} xxl={4}>
          <Card style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)' }}>
            <Statistic
              title="In Progress"
              value={stats.inProgress}
              prefix={<SafetyOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={12} xl={12} xxl={4}>
          <Card style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)' }}>
            <Statistic
              title="Resolved"
              value={stats.resolved}
              prefix={<SafetyOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={12} lg={12} xl={12} xxl={4}>
          <Card style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)' }}>
            <Statistic
              title="High Priority"
              value={stats.highImpact}
              prefix={<FlagOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        className="website-reports-main-card"
        style={{
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)',
          overflow: 'hidden'
        }}
      >
        {/* Filters */}
        <div style={{ marginBottom: '16px' }}>
          <Row gutter={[12, 12]} align="middle">
            <Col xs={24} sm={24} md={8} lg={6}>
              <Input
                placeholder="Search reports..."
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
                style={{ minWidth: 200 }}
              />
            </Col>
            <Col xs={12} sm={8} md={4} lg={3}>
              <Select
                placeholder="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                style={{ width: '100%', minWidth: 120 }}
              >
                <Option value="all">All Status</Option>
                <Option value="pending">Pending</Option>
                <Option value="in_progress">In Progress</Option>
                <Option value="resolved">Resolved</Option>
                <Option value="closed">Closed</Option>
              </Select>
            </Col>
            <Col xs={12} sm={8} md={4} lg={3}>
              <Select
                placeholder="Impact"
                value={impactFilter}
                onChange={setImpactFilter}
                style={{ width: '100%', minWidth: 120 }}
              >
                <Option value="all">All Levels</Option>
                <Option value="critical">Critical</Option>
                <Option value="high">High</Option>
                <Option value="medium">Medium</Option>
                <Option value="low">Low</Option>
              </Select>
            </Col>
            <Col xs={24} sm={8} md={6} lg={4}>
              <RangePicker
                value={dateRange}
                onChange={setDateRange}
                style={{ width: '100%', minWidth: 200 }}
              />
            </Col>
            <Col xs={24} sm={24} md={6} lg={8}>
              <Space wrap style={{ width: '100%', justifyContent: 'flex-end' }}>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleRefresh}
                  loading={loading}
                  title="Refresh Data"
                  style={{ borderRadius: 6 }}
                />
                <Button
                  icon={<FilterOutlined />}
                  onClick={resetFilters}
                  title="Reset Filters"
                  style={{ borderRadius: 6 }}
                />
                <Button
                  icon={<ExportOutlined />}
                  onClick={handleExport}
                  title="Export Data"
                  style={{ borderRadius: 6 }}
                />
                <Button
                  icon={showArchived ? <EyeOutlined /> : <InboxOutlined />}
                  onClick={() => {
                    setShowArchived(!showArchived);
                  }}
                  title={showArchived ? "Show Active Reports" : "Show Imported Reports"}
                  style={{ borderRadius: 6 }}
                >
                  {showArchived ? 'Active' : 'Archive'}
                </Button>
              </Space>
            </Col>
          </Row>
        </div>

        {/* Tabs */}
        <Tabs
          activeKey={activeTab}
          onChange={(key) => {
            setActiveTab(key);
            // Don't reset archive when switching tabs
            if (!showArchived) {
              setImportedReports([]);
            }
          }}
          type="card"
          items={getAvailableTabs().map(tab => ({
            key: tab.key,
            label: (
              <span>
                {tab.key === 'personal' && <UserOutlined />}
                {tab.key === 'organizational' && <TeamOutlined />}
                {tab.key === 'cop' && <SafetyOutlined />}
                {tab.key === 'vulnerability' && <SecurityScanOutlined />}
                {tab.key === 'malware' && <BugOutlined />}
                {tab.key === 'abuse' && <ExclamationCircleOutlined />}
                {tab.label}
              </span>
            ),
            children: (
              <div>
                {showArchived && (
                  <div style={{ marginBottom: '16px', padding: '8px', backgroundColor: '#f0f8ff', borderRadius: '4px' }}>
                    <Text type="secondary">
                      Showing {importedReports.length} imported reports. These reports have been converted to incidents.
                    </Text>
                  </div>
                )}
                <Table
                  columns={showArchived ? getCurrentColumns().filter(col => col.key !== 'actions') : getCurrentColumns()}
                  dataSource={filteredData}
                  loading={loading}
                  rowKey="id"
                  pagination={{
                    ...pagination,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total, range) =>
                      `${range[0]}-${range[1]} of ${total} items`,
                  }}
                  onChange={(paginationInfo) => setPagination(paginationInfo)}
                  scroll={{ x: 1300 }}
                  size="middle"
                />
              </div>
            )
          }))}
        />
      </Card>

      {/* Detail Modal */}
      <Modal
        title={`Report Details - ${selectedReport?.tracking_id || `#${selectedReport?.id}`}`}
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={800}
        style={{ borderRadius: 12 }}
      >
        {selectedReport && (
          <ReportDetailContent report={selectedReport} reportType={activeTab} />
        )}
      </Modal>

      {/* Enhanced Import Modal */}
      <ImportWithAssignmentModal
        visible={enhancedImportModalVisible}
        report={selectedReportToImport}
        reportType={activeTab}
        onCancel={() => {
          setEnhancedImportModalVisible(false);
          setSelectedReportToImport(null);
        }}
        onSuccess={() => {
          // Refresh data and update counts
          fetchData();
          queryClient.invalidateQueries({ queryKey: ['website-reports-counts'] });
        }}
      />

      {/* Legacy Import Modal (keep for backward compatibility) */}
      <Modal
        title="Import Report as Incident"
        open={importModalVisible}
        onCancel={() => {
          setImportModalVisible(false);
          setSelectedReportToImport(null);
          setAssignedTo(null);
          setReviewerNotes('');
        }}
        onOk={handleImport}
        confirmLoading={importing}
        okText="Import"
        okButtonProps={{ type: 'primary' }}
      >
        <div style={{ marginTop: '16px' }}>
          <p><strong>Report Details:</strong></p>
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Tracking ID">
              {selectedReportToImport?.tracking_id || `#${selectedReportToImport?.id}`}
            </Descriptions.Item>
            <Descriptions.Item label="Reporter">
              {selectedReportToImport?.full_name || selectedReportToImport?.organization_name || 'N/A'}
            </Descriptions.Item>
            <Descriptions.Item label="Email">
              {selectedReportToImport?.email || 'N/A'}
            </Descriptions.Item>
          </Descriptions>

          <div style={{ marginTop: '16px' }}>
            <p><strong>Assign to IR Analyst (Optional):</strong></p>
            <Select
              placeholder="Select IR Analyst"
              style={{ width: '100%' }}
              value={assignedTo}
              onChange={setAssignedTo}
              allowClear
              showSearch
              optionFilterProp="children"
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            >
              {socAnalysts.map(analyst => (
                <Option key={analyst.id} value={analyst.id} label={`${analyst.first_name} ${analyst.last_name}`}>
                  {analyst.first_name} {analyst.last_name} ({analyst.username})
                </Option>
              ))}
            </Select>
            <Text type="secondary" style={{ fontSize: '12px', display: 'block', marginTop: '8px' }}>
              If no analyst is selected, the incident will be created as PENDING_SOC_REVIEW
            </Text>
          </div>

          <div style={{ marginTop: '16px' }}>
            <p><strong>Reviewer Notes:</strong></p>
            <Input.TextArea
              placeholder="Add your review comments here..."
              value={reviewerNotes}
              onChange={(e) => setReviewerNotes(e.target.value)}
              rows={3}
              maxLength={500}
              showCount
            />
            <Text type="secondary" style={{ fontSize: '12px', display: 'block', marginTop: '8px' }}>
              Optional notes about your review of this report
            </Text>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Report Detail Component
const ReportDetailContent = ({ report, reportType }) => {
  const renderPersonalDetails = () => (
    <Descriptions column={2} bordered>
      <Descriptions.Item label="Tracking ID" span={2}>
        <Text strong>{report.tracking_id || `#${report.id}`}</Text>
      </Descriptions.Item>
      <Descriptions.Item label="Reporter Name" span={2}>
        <Space>
          <UserOutlined />
          {report.full_name || 'Anonymous'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Email">
        <Space>
          <MailOutlined />
          {report.email}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Phone">
        <Space>
          <PhoneOutlined />
          {report.phone_number || 'N/A'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Address" span={2}>
        <Space>
          <HomeOutlined />
          {report.address || 'N/A'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Attack Type" span={2}>
        {typeof report.attack_type === 'object' && report.attack_type?.name
          ? report.attack_type.name
          : (report.attack_type || report.other_attack_type || 'N/A')}
      </Descriptions.Item>
      <Descriptions.Item label="System Functions" span={2}>
        {Array.isArray(report.system_functions)
          ? report.system_functions.map(sf => sf.name || sf).join(', ')
          : (report.system_functions || report.other_system_function || 'N/A')}
      </Descriptions.Item>
      <Descriptions.Item label="Impact">
        <Tag color={report.impact === 'high' ? 'red' : report.impact === 'medium' ? 'orange' : 'green'}>
          {report.impact?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Status">
        <Tag color={report.status === 'pending' ? 'orange' : report.status === 'resolved' ? 'green' : 'blue'}>
          {report.status?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Incident Time" span={2}>
        <Space>
          <CalendarOutlined />
          {moment(report.time).format('YYYY-MM-DD HH:mm:ss')}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Description" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '200px', overflowY: 'auto' }}>
          {report.incident_description}
        </div>
      </Descriptions.Item>
    </Descriptions>
  );

  const renderOrganizationalDetails = () => (
    <Descriptions column={2} bordered>
      <Descriptions.Item label="Tracking ID" span={2}>
        <Text strong>{report.tracking_id || `#${report.id}`}</Text>
      </Descriptions.Item>
      <Descriptions.Item label="Organization" span={2}>
        <Space>
          <TeamOutlined />
          {report.organization_name}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Organization Type">
        <Tag color="blue">{report.organization_type}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Job Title">
        {report.job_title || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Reporter Name">
        <Space>
          <UserOutlined />
          {report.full_name || 'Anonymous'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Email">
        <Space>
          <MailOutlined />
          {report.email}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Phone">
        <Space>
          <PhoneOutlined />
          {report.phone_number || 'N/A'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Address" span={2}>
        <Space>
          <HomeOutlined />
          {report.address || 'N/A'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Attack Type" span={2}>
        {typeof report.attack_type === 'object' && report.attack_type?.name
          ? report.attack_type.name
          : (report.attack_type || report.other_attack_type || 'N/A')}
      </Descriptions.Item>
      <Descriptions.Item label="System Functions" span={2}>
        {Array.isArray(report.system_functions)
          ? report.system_functions.map(sf => sf.name || sf).join(', ')
          : (report.system_functions || report.other_system_function || 'N/A')}
      </Descriptions.Item>
      <Descriptions.Item label="Affected Systems">
        <Badge count={report.affected_systems} style={{ backgroundColor: '#52c41a' }} />
      </Descriptions.Item>
      <Descriptions.Item label="Impact">
        <Tag color={report.impact === 'high' ? 'red' : report.impact === 'medium' ? 'orange' : 'green'}>
          {report.impact?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Status">
        <Tag color={report.status === 'pending' ? 'orange' : report.status === 'resolved' ? 'green' : 'blue'}>
          {report.status?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Incident Time" span={2}>
        <Space>
          <CalendarOutlined />
          {moment(report.time).format('YYYY-MM-DD HH:mm:ss')}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Description" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '200px', overflowY: 'auto' }}>
          {report.incident_description}
        </div>
      </Descriptions.Item>
    </Descriptions>
  );

  const renderCOPDetails = () => (
    <Descriptions column={2} bordered>
      <Descriptions.Item label="Reporter Name">
        <Space>
          <UserOutlined />
          {report.full_name || 'Anonymous'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Email">
        <Space>
          <MailOutlined />
          {report.email}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Phone">
        <Space>
          <PhoneOutlined />
          {report.phone_number || 'N/A'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Address">
        <Space>
          <HomeOutlined />
          {report.address || 'N/A'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Incident Type" span={2}>
        <Tag color="purple">{report.incident_type?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Platform">
        <Tag color="blue">{report.platform}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="URL">
        <a href={report.url} target="_blank" rel="noopener noreferrer">
          {report.url}
        </a>
      </Descriptions.Item>
      <Descriptions.Item label="Username">
        {report.username || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Suspect Username">
        {report.suspect_username || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Victim Age Range">
        <Tag color="orange">{report.victim_age_range?.replace('_', '-')}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Relationship to Reporter">
        {report.relationship_to_reporter || report.other_relationship || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Victim Location">
        {report.victim_location || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Impact">
        <Tag color={report.impact === 'high' ? 'red' : report.impact === 'medium' ? 'orange' : 'green'}>
          {report.impact?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Status">
        <Tag color={report.status === 'pending' ? 'orange' : report.status === 'resolved' ? 'green' : 'blue'}>
          {report.status?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Incident Time" span={2}>
        <Space>
          <CalendarOutlined />
          {moment(report.time).format('YYYY-MM-DD HH:mm:ss')}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Description" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '200px', overflowY: 'auto' }}>
          {report.incident_description}
        </div>
      </Descriptions.Item>
    </Descriptions>
  );

  const renderVulnerabilityDetails = () => (
    <Descriptions column={2} bordered>
      <Descriptions.Item label="Reporter Name" span={2}>
        <Space>
          <UserOutlined />
          {report.full_name || 'Anonymous'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Email">
        <Space>
          <MailOutlined />
          {report.email}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Organization">
        {report.organization || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Reporter Type">
        <Tag color="blue">{report.reporter_type?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Vulnerability Type">
        <Tag color="red">{report.vulnerability_type?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Severity">
        <Tag color={report.severity === 'critical' ? 'red' : report.severity === 'high' ? 'orange' : report.severity === 'medium' ? 'yellow' : 'green'}>
          {report.severity?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Affected System" span={2}>
        {report.affected_system} - {report.affected_system_entity}
      </Descriptions.Item>
      <Descriptions.Item label="Version Info">
        {report.version_info || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Discovery Method">
        <Tag color="cyan">{report.discovery_method?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Affected Components" span={2}>
        {report.affected_components}
      </Descriptions.Item>
      <Descriptions.Item label="Steps to Reproduce" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto' }}>
          {report.steps_to_reproduce}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Impact Assessment" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '100px', overflowY: 'auto' }}>
          {report.impact_assessment}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Suggested Remediation" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '100px', overflowY: 'auto' }}>
          {report.suggested_remediation}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Proof of Concept" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '100px', overflowY: 'auto', fontFamily: 'monospace', backgroundColor: '#f5f5f5', padding: '8px', borderRadius: '4px' }}>
          {report.proof_of_concept}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Status">
        <Tag color={report.status === 'pending' ? 'orange' : report.status === 'resolved' ? 'green' : 'blue'}>
          {report.status?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
    </Descriptions>
  );

  const renderMalwareDetails = () => (
    <Descriptions column={2} bordered>
      <Descriptions.Item label="Reporter Name" span={2}>
        <Space>
          <UserOutlined />
          {report.full_name || 'Anonymous'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Email">
        <Space>
          <MailOutlined />
          {report.email}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Organization">
        {report.organization || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Reporter Type">
        <Tag color="blue">{report.reporter_type?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Malware Type">
        <Tag color="volcano">{report.malware_type?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Detection Method">
        <Tag color="cyan">{report.detection_method?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Affected Platform">
        <Tag color="blue">{report.affected_platform?.toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="First Detection">
        <Space>
          <CalendarOutlined />
          {moment(report.first_detection_date).format('YYYY-MM-DD')}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Infection Vector">
        <Tag color="orange">{report.infection_vector?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Status">
        <Tag color={report.status === 'pending' ? 'orange' : report.status === 'resolved' ? 'green' : 'blue'}>
          {report.status?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Observed Behavior" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto' }}>
          {report.observed_behavior}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Impact Assessment" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto' }}>
          {report.impact_assessment}
        </div>
      </Descriptions.Item>
      {report.archive_password && (
        <Descriptions.Item label="Archive Password" span={2}>
          <Text code copyable style={{ backgroundColor: '#f5f5f5', padding: '4px 8px', borderRadius: '4px' }}>
            {report.archive_password}
          </Text>
        </Descriptions.Item>
      )}
    </Descriptions>
  );

  const renderAbuseDetails = () => (
    <Descriptions column={2} bordered>
      <Descriptions.Item label="Reporter Name" span={2}>
        <Space>
          <UserOutlined />
          {report.full_name || 'Anonymous'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Email">
        <Space>
          <MailOutlined />
          {report.email}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Phone">
        <Space>
          <PhoneOutlined />
          {report.phone_number || 'N/A'}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Organization">
        {report.organization || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Relationship to Victim">
        <Tag color="purple">{report.relationship_to_victim?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Abuse Type">
        <Tag color="magenta">{report.abuse_type?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Platform Type">
        <Tag color="blue">{report.platform_type?.replace('_', ' ').toUpperCase()}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Platform Name">
        <Tag color="blue">{report.platform_name}</Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Incident URL" span={2}>
        {report.incident_url ? (
          <a href={report.incident_url} target="_blank" rel="noopener noreferrer">
            {report.incident_url}
          </a>
        ) : 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Perpetrator Username">
        {report.perpetrator_username || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Victim Username">
        {report.victim_username || 'N/A'}
      </Descriptions.Item>
      <Descriptions.Item label="Incident Date">
        <Space>
          <CalendarOutlined />
          {moment(report.incident_date).format('YYYY-MM-DD')}
        </Space>
      </Descriptions.Item>
      <Descriptions.Item label="Is Ongoing">
        <Tag color={report.is_ongoing ? 'red' : 'green'}>
          {report.is_ongoing ? 'YES' : 'NO'}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Urgency Level">
        <Tag color={report.urgency_level === 'high' ? 'red' : report.urgency_level === 'medium' ? 'orange' : 'green'}>
          {report.urgency_level?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Status">
        <Tag color={report.status === 'pending' ? 'orange' : report.status === 'resolved' ? 'green' : 'blue'}>
          {report.status?.toUpperCase()}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Abuse Description" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto' }}>
          {report.abuse_description}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Evidence Description" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '100px', overflowY: 'auto' }}>
          {report.evidence_description}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Impact on Victim" span={2}>
        <div style={{ whiteSpace: 'pre-wrap', maxHeight: '100px', overflowY: 'auto' }}>
          {report.impact_on_victim}
        </div>
      </Descriptions.Item>
      {report.additional_notes && (
        <Descriptions.Item label="Additional Notes" span={2}>
          <div style={{ whiteSpace: 'pre-wrap', maxHeight: '100px', overflowY: 'auto' }}>
            {report.additional_notes}
          </div>
        </Descriptions.Item>
      )}
    </Descriptions>
  );

  return (
    <div>
      {reportType === 'personal' && renderPersonalDetails()}
      {reportType === 'organizational' && renderOrganizationalDetails()}
      {reportType === 'cop' && renderCOPDetails()}
      {reportType === 'vulnerability' && renderVulnerabilityDetails()}
      {reportType === 'malware' && renderMalwareDetails()}
      {reportType === 'abuse' && renderAbuseDetails()}

      {/* File Attachments */}
      {report.files && report.files.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          <Descriptions column={1} bordered>
            <Descriptions.Item label="Attachments" span={2}>
              <Space direction="vertical" style={{ width: '100%' }}>
                {report.files.map((file, index) => {
                  const fileName = file.original_filename || file.name || file.file_name || `File ${index + 1}`;
                  const fileSize = file.file_size || file.size;

                  return (
                    <div key={index} style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px',
                      border: '1px solid #d9d9d9',
                      borderRadius: '4px',
                      backgroundColor: '#fafafa'
                    }}>
                      <Space>
                        <PaperClipOutlined />
                        <div>
                          <Text>{fileName}</Text>
                          {fileSize && (
                            <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>
                              Size: {(fileSize / 1024).toFixed(1)} KB
                            </Text>
                          )}
                          {(file.content_type || file.file_type) && (
                            <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>
                              Type: {file.content_type || file.file_type}
                            </Text>
                          )}
                          <Text type="secondary" style={{ fontSize: '12px', display: 'block' }}>
                            Uploaded: {moment(file.uploaded_at).format('MMM DD, YYYY')}
                          </Text>
                        </div>
                      </Space>
                      <Space>
                        {file.download_url && (
                          <Button
                            type="primary"
                            size="small"
                            icon={<DownloadOutlined />}
                            onClick={async () => {
                              try {
                                const response = await api.get('/website-reports/download-file/', {
                                  params: { url: file.download_url },
                                  responseType: 'blob'
                                });

                                const blob = response.data;
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = fileName;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                URL.revokeObjectURL(url);
                              } catch (error) {
                                console.error('Download error:', error);
                                message.error('Failed to download file');
                              }
                            }}
                          >
                            Download
                          </Button>
                        )}
                        {(file.preview_url || (file.download_url && (fileName.toLowerCase().endsWith('.pdf') || file.content_type?.startsWith('image/')))) && (
                          <Button
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={async () => {
                              try {
                                const previewUrl = file.preview_url || file.download_url;
                                const response = await api.get('/website-reports/download-file/', {
                                  params: { url: previewUrl },
                                  responseType: 'blob'
                                });

                                const blob = response.data;
                                const url = URL.createObjectURL(blob);
                                window.open(url, '_blank');
                              } catch (error) {
                                console.error('Preview error:', error);
                                message.error('Failed to preview file');
                              }
                            }}
                          >
                            Preview
                          </Button>
                        )}
                      </Space>
                    </div>
                  );
                })}
              </Space>
            </Descriptions.Item>
          </Descriptions>
        </div>
      )}



      <div style={{ marginTop: '16px' }}>
        <Text type="secondary">
          Created: {moment(report.created_at).format('YYYY-MM-DD HH:mm:ss')} |
          Updated: {moment(report.updated_at).format('YYYY-MM-DD HH:mm:ss')}
        </Text>
      </div>
    </div>
  );
};

export default WebsiteReports;