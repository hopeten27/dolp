import React, { useState, useEffect, useContext } from "react";
import {
  Card,
  Typography,
  Table,
  Tag,
  Space,
  Row,
  Col,
  Select,
  Spin,
  DatePicker,
  Avatar,
  Tooltip as AntdTooltip,
} from "antd";
import {
  AlertOutlined,
  ClockCircleOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import api from "../../api";
import { useTheme } from '../../context/ThemeContext';
import { AuthContext } from '../../context/AuthContext';
import '../../styles/dashboard.css';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, PieChart, Pie, Cell, Legend as RechartsLegend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line, XAxis as RechartsXAxis, YAxis as RechartsYAxis, Tooltip as RechartsTooltip, ResponsiveContainer as RechartsResponsiveContainer, AreaChart, Area } from 'recharts';

// Import modular components
import OverviewCard from "./OverviewCard";
import StatusChart from "./StatusChart";
import SeverityChart from "./SeverityChart";
import TypeChart from "./TypeChart";
import RecentIncidentsTable from "./RecentIncidentsTable";
import AttackOriginMap from "./AttackOriginMap";

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

// Add a beautiful color palette for asset bars
const BEAUTIFUL_COLORS = [
  "#22c55e", // green
  "#ec4899", // pink
  "#f59e0b", // amber
  "#10b981", // emerald
  "#3b82f6", // blue
  "#ef4444", // red
  "#06b6d4", // cyan
  "#84cc16", // lime
  "#f97316", // orange
  "#14b8a6", // teal
  "#0ea5e9", // sky
  "#65a30d", // green-600
];

const DashboardPage = () => {
  const { isDarkMode } = useTheme();
  const { user, loading: authLoading } = useContext(AuthContext);
  const [statusData, setStatusData] = useState([]);
  const [severityData, setSeverityData] = useState([]);
  const [typeData, setTypeData] = useState([]);
  const [filteredIncidents, setFilteredIncidents] = useState([]);

  // Date filtering state
  const [selectedYear, setSelectedYear] = useState(null);
  const [dateRange, setDateRange] = useState(null);
  const [filterType, setFilterType] = useState('all'); // 'all', 'year', 'range'

  // Executive analytics state
  const [executiveAnalytics, setExecutiveAnalytics] = useState(null);
  const [falsePositiveRate, setFalsePositiveRate] = useState(null);

  const { data: overviewData = {}, isLoading: summaryLoading } = useQuery({
    queryKey: ['incidents', 'dashboard_summary', user?.id, filterType, selectedYear, dateRange],
    queryFn: async () => {
      const params = {};
      
      if (filterType === 'year' && selectedYear) {
        params.year = selectedYear;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.date_from = dateRange[0].format('YYYY-MM-DD');
        params.date_to = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get("/incidents/dashboard_summary/", { params });
      return response.data;
    },
    enabled: !authLoading && !!user,
    staleTime: 30000,
  });

  const { data: executiveAnalyticsData } = useQuery({
    queryKey: ['incidents', 'executive_analytics', filterType, selectedYear, dateRange],
    queryFn: async () => {
      const params = {};
      
      if (filterType === 'year' && selectedYear) {
        params.year = selectedYear;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.date_from = dateRange[0].format('YYYY-MM-DD');
        params.date_to = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get('/incidents/executive_analytics/', { params });
      return response.data;
    },
    enabled: !!user && (user.role === 'HIGHER_MANAGER' || user.role === 'SUPER_USER'),
    staleTime: 30000,
  });

  const { data: falsePositiveData } = useQuery({
    queryKey: ['incidents', 'false_positive_rate', filterType, selectedYear, dateRange],
    queryFn: async () => {
      const params = {};
      
      if (filterType === 'year' && selectedYear) {
        params.year = selectedYear;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.date_from = dateRange[0].format('YYYY-MM-DD');
        params.date_to = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get('/incidents/false_positive_rate/', { params });
      return response.data;
    },
    enabled: !!user && (user.role === 'HIGHER_MANAGER' || user.role === 'SUPER_USER'),
    staleTime: 30000,
  });

  useEffect(() => {
    if (executiveAnalyticsData) {
      setExecutiveAnalytics(executiveAnalyticsData);
    }
  }, [executiveAnalyticsData]);

  useEffect(() => {
    if (falsePositiveData) {
      setFalsePositiveRate(falsePositiveData.false_positive_rate);
    }
  }, [falsePositiveData]);

  const processData = (data) => {
    // Calculate Status Data
    const statusCounts = data.reduce((acc, incident) => {
      const status = incident.status || "Unknown";
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});
    const statusArray = Object.entries(statusCounts).map(([label, value]) => ({
      label,
      value,
    }));
    setStatusData(statusArray);

    // Calculate Severity Data
    const severityCounts = data.reduce((acc, incident) => {
      const severity = incident.severity || "Unknown";
      acc[severity] = (acc[severity] || 0) + 1;
      return acc;
    }, {});
    const severityArray = Object.entries(severityCounts).map(([label, value]) => ({
      label,
      value,
    }));
    setSeverityData(severityArray);

    // Calculate Type Data
    const typeCounts = data.reduce((acc, incident) => {
      const type = incident.attack_type || "Unknown";
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
    const typeArray = Object.entries(typeCounts).map(([label, value]) => ({
      label,
      value,
    }));
    setTypeData(typeArray);

    // Recent Incidents (last 5, sorted by created_at)
    // const recent = data.slice(0, 10).map((incident) => ({
    //   ...incident,
    //   created_by: incident.created_by || { username: "Unknown", photo: null },
    // }));
  };

  // Define color maps for charts
  const statusColors = {
    Resolved: "#52c41a",
    Rejected: "#f5222d",
    "In Progress": "#1890ff",
    InProgress: "#1890ff",
    Pending: "#faad14",
    PENDING_SOC_REVIEW: "#faad14",
    Closed: "#d9d9d9",
    "Attempt": "#722ed1",
    "In Review": "#eb2f96",
    Unknown: "#d9d9d9",
  };

  const severityColors = {
    Low: "#3498db",
    Medium: "#b8c61f",
    High: "#f39c12",
    Critical: "#e74c3c",
    Unknown: "#d9d9d9",
  };

  const typeColors = {
    Malware: "#4caf50",
    Phishing: "#1890ff",
    DDoS: "#f44336",
    "Insider Threat": "#ff9800",
    "SQL Injection": "#722ed1",
    "Man-in-the-Middle": "#8c6d51",
    Others: "#333333",
    Unknown: "#d9d9d9",
  };

  // Fetch incident trends for higher manager chart
  const { data: trendsData = { data: [] } } = useQuery({
    queryKey: ["incidents", "trends", "dashboard", filterType, selectedYear, dateRange],
    queryFn: async () => {
      const params = { group_by: 'week' };
      
      if (filterType === 'year' && selectedYear) {
        params.start_date = `${selectedYear}-01-01`;
        params.end_date = `${selectedYear}-12-31`;
      } else if (filterType === 'range' && dateRange && dateRange.length === 2) {
        params.start_date = dateRange[0].format('YYYY-MM-DD');
        params.end_date = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get("/incidents/trends/", { params });
      return response.data;
    },
    staleTime: 60000,
    enabled: !!executiveAnalytics && (user.role === 'HIGHER_MANAGER' || user.role === 'SUPER_USER'),
  });

  const trends = (trendsData.data || []).map(row => ({
    date: row.date,
    cases: row.count
  }));

  // Executive analytics cards (modular, after main cards)
  const executiveCards = (executiveAnalytics && (user.role === 'HIGHER_MANAGER' || user.role === 'SUPER_USER')) ? (
    <Row gutter={16} style={{ marginTop: 16, marginBottom: 8 }}>
      <Col xs={24} sm={12} md={8} id="dashboard-mean-time-to-resolution">
        <OverviewCard
          title="Mean Time To Resolution"
          value={executiveAnalytics.avg_resolution_time}
          icon={<ClockCircleOutlined />}
          tagText="days"
          iconColor="#1890ff"
          iconBgColor={isDarkMode ? '#2a2a2a' : '#e6f7ff'}
          isDarkMode={isDarkMode}
        />
      </Col>
      <Col xs={24} sm={12} md={8} id="dashboard-top-affected-asset">
        <OverviewCard
          title="Top Affected Asset"
          value={
            executiveAnalytics.top_assets && executiveAnalytics.top_assets.length > 0
              ? `${executiveAnalytics.top_assets[0].asset_name} (${executiveAnalytics.top_assets[0].count})`
              : (executiveAnalytics.top_asset || "N/A")
          }
          icon={<AlertOutlined />}
          tagText="Most Targeted"
          iconColor="#faad14"
          iconBgColor={isDarkMode ? '#2a2a2a' : '#fffbe6'}
          isDarkMode={isDarkMode}
        />
      </Col>
      <Col xs={24} sm={12} md={8} id="dashboard-attempt-rate">
        <OverviewCard
          title="Attempt Rate"
          value={falsePositiveRate !== null ? `${falsePositiveRate}%` : 'N/A'}
          icon={<ExclamationCircleOutlined />}
          tagText="of all cases"
          iconColor="#fa541c"
          iconBgColor={isDarkMode ? '#2a2a2a' : '#fff1f0'}
          isDarkMode={isDarkMode}
        />
      </Col>
    </Row>
  ) : null;

  // Executive analytics charts (modular, after main charts)
  const executiveCharts = (executiveAnalytics && (user.role === 'HIGHER_MANAGER' || user.role === 'SUPER_USER')) ? (
    <Row gutter={24} style={{ marginBottom: 24 }}>
      <Col xs={24} md={12}>
        <Card
          title={<Text strong style={{ fontSize: 16, color: isDarkMode ? '#e0e0e0' : '#1F2937' }}>Incident Trends (Weekly)</Text>}
          style={{ 
            borderRadius: 10, 
            boxShadow: isDarkMode ? '0 4px 12px rgba(0,0,0,0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
            backgroundColor: isDarkMode ? '#1a1a1a' : '#fff',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : 'none'
          }}
          bodyStyle={{ height: 300, padding: '8px' }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trends} margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
              <defs>
                <linearGradient id="colorIncidents" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid 
                strokeDasharray="3 3" 
                stroke={isDarkMode ? '#333' : '#eee'} 
                strokeOpacity={0.5}
              />
              <XAxis
                dataKey="date"
                tick={{ fill: isDarkMode ? '#a0a0a0' : '#666', fontSize: 12, fontWeight: 400 }}
                tickFormatter={(tick) => {
                  const date = new Date(tick + 'T00:00:00Z');
                  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
                }}
                axisLine={{ stroke: isDarkMode ? '#444' : '#ddd', strokeWidth: 1 }}
                tickLine={false}
                height={60}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: isDarkMode ? '#a0a0a0' : '#666', fontSize: 12, fontWeight: 400 }}
                axisLine={{ stroke: isDarkMode ? '#444' : '#ddd', strokeWidth: 1 }}
                tickLine={false}
                width={40}
              />
              <RechartsTooltip
                contentStyle={{ 
                  backgroundColor: isDarkMode ? '#1a1a1a' : '#fff', 
                  color: isDarkMode ? '#e0e0e0' : '#333', 
                  borderRadius: 8, 
                  border: isDarkMode ? '1px solid #333' : '1px solid #e8e8e8', 
                  fontSize: 13, 
                  fontWeight: 500, 
                  boxShadow: isDarkMode ? '0 4px 16px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.1)',
                  padding: '8px 12px'
                }}
                cursor={{ fill: isDarkMode ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.1)' }}
                formatter={(value, name) => [
                  <span key="value" style={{ color: '#10b981', fontWeight: 600 }}>{value} incidents</span>,
                  <span key="label" style={{ color: isDarkMode ? '#a0a0a0' : '#666' }}>Weekly Total</span>
                ]}
                labelFormatter={(label) => {
                  const date = new Date(label + 'T00:00:00Z');
                  return `Week of ${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`;
                }}
              />
              <Area
                type="monotone"
                dataKey="cases"
                stroke="#10b981"
                strokeWidth={3}
                fill="url(#colorIncidents)"
                fillOpacity={1}
                dot={false}
                activeDot={{
                  r: 6,
                  fill: '#10b981',
                  stroke: isDarkMode ? '#1a1a1a' : '#fff',
                  strokeWidth: 2,
                  style: { filter: 'drop-shadow(0 2px 4px rgba(16,185,129,0.3))' }
                }}
                isAnimationActive={true}
                animationDuration={1000}
                animationBegin={200}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </Col>
      <Col xs={24} md={12}>
        <Card
          title={<Text strong style={{ fontSize: 16, color: isDarkMode ? '#e0e0e0' : '#1F2937' }}>Top 5 Affected Assets</Text>}
          style={{ 
            borderRadius: 10, 
            boxShadow: isDarkMode ? '0 4px 12px rgba(0,0,0,0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
            backgroundColor: isDarkMode ? '#1a1a1a' : '#fff',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : 'none'
          }}
          bodyStyle={{ 
            height: 300, 
            padding: '16px 8px',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {(executiveAnalytics.top_assets || []).length === 0 ? (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              height: '100%',
              flexDirection: 'column',
              color: isDarkMode ? '#666' : '#999'
            }}>
              <AlertOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
              <Text style={{ color: isDarkMode ? '#666' : '#999' }}>No asset data available</Text>
            </div>
          ) : (
            <div style={{ display: 'flex', height: '100%', alignItems: 'center', gap: 8 }}>
              <div style={{ flex: '0 0 55%', minWidth: 0 }}>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={(executiveAnalytics.top_assets || []).map(a => ({ asset: a.asset_name, count: a.count }))}
                      dataKey="count"
                      nameKey="asset"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={85}
                      paddingAngle={3}
                      strokeWidth={2}
                      stroke={isDarkMode ? '#2a2a2a' : '#fff'}
                    >
                      {(executiveAnalytics.top_assets || []).map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={BEAUTIFUL_COLORS[index % BEAUTIFUL_COLORS.length]}
                          style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }}
                        />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: isDarkMode ? '#1a1a1a' : '#fff',
                        color: isDarkMode ? '#e0e0e0' : '#333',
                        borderRadius: 8,
                        border: isDarkMode ? '1px solid #333' : '1px solid #e8e8e8',
                        fontSize: 13,
                        fontWeight: 500,
                        boxShadow: isDarkMode ? '0 4px 16px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.1)',
                        padding: '8px 12px'
                      }}
                      formatter={(value, name, props) => {
                        const { payload, percent } = props;
                        return [
                          <div key="asset" style={{ marginBottom: 4 }}>
                            <strong>{payload.asset}</strong>
                          </div>,
                          <div key="count" style={{ color: isDarkMode ? '#a0a0a0' : '#666' }}>
                            {value} incidents ({(percent * 100).toFixed(1)}%)
                          </div>
                        ];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ 
                flex: '1', 
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}>
                {(executiveAnalytics.top_assets || []).slice(0, 5).map((asset, index) => {
                  const totalIncidents = (executiveAnalytics.top_assets || []).reduce((sum, a) => sum + a.count, 0);
                  const percentage = ((asset.count / totalIncidents) * 100).toFixed(1);
                  return (
                    <div key={index} style={{ 
                      display: 'flex', 
                      alignItems: 'center',
                      padding: '6px 8px',
                      borderRadius: 6,
                      backgroundColor: isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                      border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`
                    }}>
                      <div style={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: '50%', 
                        backgroundColor: BEAUTIFUL_COLORS[index % BEAUTIFUL_COLORS.length],
                        marginRight: 8,
                        flexShrink: 0
                      }} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ 
                          fontSize: 12, 
                          fontWeight: 500,
                          color: isDarkMode ? '#e0e0e0' : '#333',
                          lineHeight: '1.3',
                          wordBreak: 'break-word'
                        }}>
                          {asset.asset_name}
                        </div>
                        <div style={{ 
                          fontSize: 11, 
                          color: isDarkMode ? '#a0a0a0' : '#666',
                          marginTop: 2
                        }}>
                          {asset.count} ({percentage}%)
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </Col>
    </Row>
  ) : null;

  return (
    <div className="dashboard-page">
      <div
        style={{
          padding: "24px",
          backgroundColor: isDarkMode ? '#121212' : '#E6F0FA',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        }}
        data-theme={isDarkMode ? 'dark' : 'light'}
      >
        <Spin spinning={summaryLoading}>
          <Space direction="vertical" size="large" style={{ width: "100%" }}>
            {/* Date Filter Controls */}
            <div style={{ 
              marginBottom: 16, 
              padding: '12px 16px',
              borderRadius: 8,
              backgroundColor: isDarkMode ? '#1a1a1a' : '#fff',
              border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid #e8e8e8',
              boxShadow: isDarkMode ? '0 2px 8px rgba(0,0,0,0.1)' : '0 1px 3px rgba(0,0,0,0.03)'
            }} id="tour-dashboard-filters">
              <Row gutter={12} align="middle">
                <Col>
                  <Text style={{ 
                    color: isDarkMode ? '#a0a0a0' : '#666', 
                    fontSize: 13,
                    fontWeight: 500
                  }}>Filter:</Text>
                </Col>
                <Col>
                  <Select
                    value={filterType}
                    onChange={(value) => {
                      setFilterType(value);
                      if (value === 'all') {
                        setSelectedYear(null);
                        setDateRange(null);
                      }
                    }}
                    size="small"
                    style={{ width: 100 }}
                  >
                    <Option value="all">All Time</Option>
                    <Option value="year">Year</Option>
                    <Option value="range">Range</Option>
                  </Select>
                </Col>
                {filterType === 'year' && (
                  <Col>
                    <Select
                      placeholder="Year"
                      value={selectedYear}
                      onChange={setSelectedYear}
                      size="small"
                      style={{ width: 80 }}
                      allowClear
                    >
                      {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(year => (
                        <Option key={year} value={year}>{year}</Option>
                      ))}
                    </Select>
                  </Col>
                )}
                {filterType === 'range' && (
                  <Col>
                    <RangePicker
                      value={dateRange}
                      onChange={setDateRange}
                      format="YYYY-MM-DD"
                      placeholder={['Start', 'End']}
                      size="small"
                    />
                  </Col>
                )}
              </Row>
            </div>
            
            {/* Overview Cards with Icons */}
            {overviewData && (
            <Row gutter={[16, 16]} id="tour-dashboard-overview">
              <Col xs={24} sm={12} md={6} id="tour-dashboard-overview-total">
                <OverviewCard
                  title="Total Cases"
                  value={overviewData.total}
                  icon={<AlertOutlined />}
                  iconColor="#1890ff"
                  iconBgColor={isDarkMode ? '#2a2a2a' : '#e6f7ff'}
                  tagText={`${overviewData.total_change}% (30 days)`}
                  tagColor={overviewData.total_change >= 0 ? (isDarkMode ? "cyan" : "success") : (isDarkMode ? "volcano" : "error")}
                  isDarkMode={isDarkMode}
                />
              </Col>
              <Col xs={24} sm={12} md={6} id="tour-dashboard-overview-pending">
                <OverviewCard
                  title={user?.role === 'SOC_ANALYST' ? "Under Review" : "Pending"}
                  value={overviewData.pending}
                  icon={<ClockCircleOutlined />}
                  iconColor="#fa8c16"
                  iconBgColor={isDarkMode ? '#2a2a2a' : "#fff7e6"}
                  tagText={`${overviewData.pending_change}% (30 days)`}
                  tagColor={overviewData.pending_change <= 0 ? (isDarkMode ? "cyan" : "success") : (isDarkMode ? "volcano" : "error")}
                  isDarkMode={isDarkMode}
                />
              </Col>
              <Col xs={24} sm={12} md={6} id="tour-dashboard-overview-inprogress">
                <OverviewCard
                  title="In Progress"
                  value={overviewData.in_progress}
                  icon={<PlayCircleOutlined />}
                  iconColor="#52c41a"
                  iconBgColor={isDarkMode ? '#2a2a2a' : "#f6ffed"}
                  tagText={`${overviewData.in_progress_change}% (30 days)`}
                  tagColor={overviewData.in_progress_change >= 0 ? (isDarkMode ? "cyan" : "success") : (isDarkMode ? "volcano" : "error")}
                  isDarkMode={isDarkMode}
                />
              </Col>
              <Col xs={24} sm={12} md={6} id="tour-dashboard-overview-closed">
                <OverviewCard
                  title="Closed"
                  value={overviewData.closed}
                  icon={<CheckCircleOutlined />}
                  iconColor="#722ed1"
                  iconBgColor={isDarkMode ? '#2a2a2a' : "#f9f0ff"}
                  tagText={`${overviewData.closed_change}% (30 days)`}
                  tagColor={overviewData.closed_change >= 0 ? (isDarkMode ? "cyan" : "success") : (isDarkMode ? "volcano" : "error")}
                  isDarkMode={isDarkMode}
                />
              </Col>
            </Row>
            )}
            
            {/* Executive Overview Cards */}
            {executiveCards}
            {/* Charts */}
            <Row gutter={[16, 16]} id="tour-dashboard-charts">
              <Col xs={24} md={8} style={{ width: '100%' }} id="tour-dashboard-charts-status">
                <StatusChart
                  statusData={statusData}
                  incidents={filteredIncidents}
                  statusColors={statusColors}
                  isDarkMode={isDarkMode}
                  filterType={filterType}
                  selectedYear={selectedYear}
                  dateRange={dateRange}
                />
              </Col>
              <Col xs={24} md={8} style={{ width: '100%' }} id="tour-dashboard-charts-severity">
                <SeverityChart
                  severityData={severityData}
                  severityColors={severityColors}
                  isDarkMode={isDarkMode}
                  filterType={filterType}
                  selectedYear={selectedYear}
                  dateRange={dateRange}
                />
              </Col>
              <Col xs={24} md={8} style={{ width: '100%' }} id="tour-dashboard-charts-type">
                <TypeChart
                  typeData={typeData}
                  typeColors={typeColors}
                  isDarkMode={isDarkMode}
                  filterType={filterType}
                  selectedYear={selectedYear}
                  dateRange={dateRange}
                />
              </Col>
            </Row>
            {/* Executive Analytics Charts */}
            {executiveCharts}
            {/* Attack Origin Map */}
            <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
              <Col xs={24}>
                <AttackOriginMap
                  incidents={filteredIncidents}
                  isDarkMode={isDarkMode}
                  filterType={filterType}
                  selectedYear={selectedYear}
                  dateRange={dateRange}
                />
              </Col>
            </Row>
          </Space>
        </Spin>
      </div>
    </div>
  );
};

export default DashboardPage;
