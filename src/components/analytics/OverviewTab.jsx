import React, { useImperativeHandle, forwardRef, useRef, useContext } from "react";
import { Row, Col, Card, Statistic, Spin, Alert, Tooltip as AntdTooltip, ConfigProvider, theme, Select, Table, Switch } from "antd";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from "recharts";
import { useQuery } from "@tanstack/react-query";
import api from "../../api";
import { ExclamationCircleOutlined, CheckCircleOutlined, FileTextOutlined, FieldTimeOutlined, AlertOutlined, DatabaseOutlined, GlobalOutlined, UserOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { Tooltip as RechartsTooltip } from "recharts";
import { useTheme } from "../../context/ThemeContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { InfoCircleOutlined } from '@ant-design/icons';
import { AuthContext } from "../../context/AuthContext";

// Simple color palette matching dashboard style - professional and modern
const COLORS = [
  "#22c55e", // green
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // purple
  "#06b6d4", // cyan
  "#ec4899", // pink
  "#14b8a6", // teal
  "#64748b", // slate
];

const cardMeta = [
  {
    key: "total_incidents",
    title: "Total Cases",
    icon: <FileTextOutlined />,
    color: '#64748b',
    tooltip: "Total number of cases recorded in the system.",
    filter: {},
  },
  {
    key: "critical_incidents",
    title: "Critical Cases",
    icon: <ExclamationCircleOutlined />,
    color: '#ef4444',
    tooltip: "Number of cases with critical severity.",
    filter: { severity: "CRITICAL" },
  },
  {
    key: "avg_resolution_time",
    title: "Mean Time To Resolution",
    icon: <FieldTimeOutlined />,
    color: '#8b5cf6',
    suffix: " days",
    tooltip: "Mean time to resolve cases (in days).",
    filter: null,
  },
];

// Custom legend component for pie/donut charts
const PieLegend = ({ data, isDarkMode }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 12, justifyContent: 'center', gap: '12px 20px' }}>
    {data.map((entry, idx) => (
      <span key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{
          display: 'inline-block',
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: COLORS[idx % COLORS.length],
          boxShadow: `0 0 8px ${COLORS[idx % COLORS.length]}40`,
        }} />
        <span style={{
          fontSize: 12,
          color: isDarkMode ? '#a0a0a0' : '#666666',
          fontWeight: 500,
        }}>{entry.name}</span>
      </span>
    ))}
  </div>
);

// Custom tooltip content for Recharts
const CustomRechartsTooltip = ({ active, payload, label, isDarkMode, labelFormatter, valueFormatter }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        backgroundColor: isDarkMode ? '#1f1f1f' : '#ffffff',
        color: isDarkMode ? '#e0e0e0' : '#000000',
        border: isDarkMode ? '1px solid #333' : '1px solid #e5e5e5',
        borderRadius: 12,
        boxShadow: isDarkMode ? '0 8px 24px rgba(0,0,0,0.4)' : '0 8px 24px rgba(0,0,0,0.12)',
        fontSize: 13,
        padding: '12px 16px',
        minWidth: 120,
      }}
    >
      {label !== undefined && (
        <div style={{ fontWeight: 600, marginBottom: 6, color: isDarkMode ? '#fff' : '#111' }}>
          {labelFormatter ? labelFormatter(label) : label}
        </div>
      )}
      {payload.map((entry, idx) => (
        <div key={idx} style={{ color: isDarkMode ? '#d0d0d0' : '#333', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: entry.color,
          }} />
          <span style={{ fontWeight: 500 }}>{entry.name}:</span>
          <span style={{ fontWeight: 600 }}>
            {valueFormatter ? valueFormatter(entry.value) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const OverviewTab = forwardRef(({ filterParams }, ref) => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const wrapperRef = useRef();
  const { user } = useContext(AuthContext);

  // Fetch statistics for the cards
  const { data: statsData, isLoading: statsLoading, error: statsError } = useQuery({
    queryKey: ["statistics", filterParams],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filterParams).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          params.append(key, value);
        }
      });
      const response = await api.get(`/incidents/statistics/?${params.toString()}`);
      return response.data;
    },
    staleTime: 60000,
  });

  // Fetch top N analytics from backend
  const { data, isLoading, error } = useQuery({
    queryKey: ["top_n_analytics", 5, filterParams],
    queryFn: async () => {
      const params = new URLSearchParams({ n: '5' });
      Object.entries(filterParams).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          params.append(key, value);
        }
      });
      const response = await api.get(`/incidents/top_n_analytics/?${params.toString()}`);
      return response.data;
    },
    staleTime: 60000,
  });

  // Prepare chart data from backend, filtering out PENDING_SOC_REVIEW for higher managers
  const filterAnalytics = arr => (user && ["HIGHER_MANAGER", "SUPER_USER"].includes(user.role))
    ? arr.filter(x => x.status !== "PENDING_SOC_REVIEW")
    : arr;
  const attackTypes = filterAnalytics(data?.top_attack_types || []).map(x => ({ name: x.name, value: x.count }));
  const affectedAssets = filterAnalytics(data?.top_assets || []).map(x => ({ name: x.name, value: x.count }));
  const threatOrigins = filterAnalytics(data?.top_origins || []).map(x => ({ name: x.name, value: x.count }));

  // Disable card click navigation
  const handleCardClick = () => { };

  // Helper function to get filter description
  const getFilterDescription = () => {
    const parts = [];
    if (filterParams.date_range) {
      parts.push(`Date Range: ${filterParams.date_range.replace('_', ' ').toUpperCase()}`);
    } else if (filterParams.year) {
      parts.push(`Year: ${filterParams.year}`);
    } else if (filterParams.start_date && filterParams.end_date) {
      parts.push(`Period: ${filterParams.start_date} to ${filterParams.end_date}`);
    }
    if (filterParams.severity) {
      parts.push(`Severity: ${filterParams.severity}`);
    }
    return parts.length > 0 ? parts.join(', ') : 'All Time';
  };

  // CSV Export
  const exportCSV = () => {
    if (!statsData) return;

    let csv = `Analytics and Reports - Overview\nGenerated: ${new Date().toLocaleDateString()}\nFilters: ${getFilterDescription()}\n\n`;
    csv += 'Metric,Value\n';
    cardMeta.forEach(meta => {
      const value = statsData[meta.key];
      if (value !== undefined) {
        csv += `${meta.title},${value}${meta.suffix || ''}\n`;
      }
    });

    if (attackTypes.length > 0) {
      csv += '\nTop Attack Types\nAttack Type,Case Count\n';
      attackTypes.forEach(row => {
        csv += `${row.name},${row.value}\n`;
      });
    }
    if (affectedAssets.length > 0) {
      csv += '\nTop Affected Assets\nAsset,Case Count\n';
      affectedAssets.forEach(row => {
        csv += `${row.name},${row.value}\n`;
      });
    }
    if (threatOrigins.length > 0) {
      csv += '\nThreat Origins\nOrigin,Case Count\n';
      threatOrigins.forEach(row => {
        csv += `${row.name},${row.value}\n`;
      });
    }
    if (analystChartData.length > 0) {
      csv += `\nTop ${analystRole === 'SOC_ANALYST' ? 'SOC' : 'IR'} Analysts\nAnalyst,Case Count\n`;
      analystChartData.forEach(row => {
        csv += `${row.name},${row.value}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-overview-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // PDF Export
  const exportPDF = () => {
    if (!statsData) return;

    const doc = new jsPDF();
    doc.text('Analytics and Reports - Overview', 14, 16);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 24);
    doc.text(`Filters: ${getFilterDescription()}`, 14, 30);

    const statsTableData = cardMeta.map(meta => {
      const value = statsData[meta.key];
      return [meta.title, value !== undefined ? `${value}${meta.suffix || ''}` : 'N/A'];
    });

    autoTable(doc, {
      startY: 36,
      head: [['Metric', 'Value']],
      body: statsTableData,
    });

    let lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : 46;

    if (attackTypes.length > 0) {
      doc.text('Top Attack Types', 14, lastY + 10);
      autoTable(doc, {
        startY: lastY + 15,
        head: [['Attack Type', 'Case Count']],
        body: attackTypes.map(row => [row.name, row.value]),
      });
      lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : lastY + 30;
    }

    if (affectedAssets.length > 0) {
      doc.text('Top Affected Assets', 14, lastY + 10);
      autoTable(doc, {
        startY: lastY + 15,
        head: [['Asset', 'Case Count']],
        body: affectedAssets.map(row => [row.name, row.value]),
      });
      lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : lastY + 30;
    }

    if (threatOrigins.length > 0) {
      doc.text('Threat Origins', 14, lastY + 10);
      autoTable(doc, {
        startY: lastY + 15,
        head: [['Origin', 'Case Count']],
        body: threatOrigins.map(row => [row.name, row.value]),
      });
      lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : lastY + 30;
    }

    if (analystChartData.length > 0) {
      doc.text(`Top ${analystRole === 'SOC_ANALYST' ? 'SOC' : 'IR'} Analysts`, 14, lastY + 10);
      autoTable(doc, {
        startY: lastY + 15,
        head: [['Analyst', 'Case Count']],
        body: analystChartData.map(row => [row.name, row.value]),
      });
    }

    doc.save(`analytics-overview-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  useImperativeHandle(ref, () => ({
    exportCSV,
    exportPDF,
  }));

  // Set default analystRole based on user role
  const [analystRole, setAnalystRole] = React.useState(
    user?.role === "IR_ADMIN"
      ? "IR_ANALYST"
      : user?.role === "SOC_ADMIN"
        ? "SOC_ANALYST"
        : "IR_ANALYST"
  );
  const showAnalystRoleDropdown = ["HIGHER_MANAGER", "SUPER_USER"].includes(user?.role);

  const analystRoleOptions = [
    { value: 'SOC_ANALYST', label: 'SOC Analyst' },
    { value: 'IR_ANALYST', label: 'IR Analyst' },
  ];

  let analystChartData = [];
  if (analystRole === 'SOC_ANALYST') {
    analystChartData = (data?.top_soc_analysts || []).map(x => ({ name: x.first_name || x.name, value: x.count }));
  } else if (analystRole === 'IR_ANALYST') {
    analystChartData = (data?.top_ir_analysts || []).map(x => ({ name: x.first_name || x.name, value: x.count }));
  }

  const [showAttackTypesTable, setShowAttackTypesTable] = React.useState(false);
  const [showAssetsTable, setShowAssetsTable] = React.useState(false);
  const [showOriginsTable, setShowOriginsTable] = React.useState(false);
  const [showAnalystsTable, setShowAnalystsTable] = React.useState(false);

  // Modern card style
  const modernCardStyle = {
    backgroundColor: isDarkMode ? '#141414' : '#ffffff',
    border: isDarkMode ? '1px solid #262626' : '1px solid #e8e8e8',
    borderRadius: 16,
    boxShadow: isDarkMode ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.06)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    overflow: 'hidden',
  };

  return (
    <div ref={wrapperRef}>
      <ConfigProvider
        theme={{
          algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
          token: {
            colorBgContainer: isDarkMode ? '#141414' : '#ffffff',
            colorText: isDarkMode ? '#d0d0d0' : '#000000',
            colorBorderSecondary: isDarkMode ? '#262626' : '#e8e8e8',
            colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
            borderRadius: 12,
          },
        }}
      >
        <div style={{
          backgroundColor: isDarkMode ? '#0a0a0a' : 'transparent',
          color: isDarkMode ? '#d0d0d0' : '#000000',
          padding: '20px',
          borderRadius: '16px',
        }}>
          {/* Stats Cards Row */}
          <Row gutter={[20, 20]}>
            {statsLoading ? (
              <Col span={24} style={{ textAlign: "center" }}><Spin size="large" /></Col>
            ) : statsError ? (
              <Col span={24}><Alert type="error" message={statsError.message || "Failed to load statistics"} /></Col>
            ) : (
              cardMeta.map((meta) => (
                <Col xs={24} sm={12} md={8} key={meta.key}>
                  <Card
                    hoverable
                    onClick={() => handleCardClick(meta)}
                    style={modernCardStyle}
                    styles={{ body: { padding: '24px' } }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = isDarkMode
                        ? '0 12px 32px rgba(0,0,0,0.4)'
                        : '0 12px 32px rgba(0,0,0,0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = isDarkMode
                        ? '0 4px 20px rgba(0,0,0,0.3)'
                        : '0 4px 20px rgba(0,0,0,0.06)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: 13,
                          color: isDarkMode ? '#888' : '#666',
                          marginBottom: 8,
                          fontWeight: 500,
                        }}>
                          {meta.title}
                        </div>
                        <div style={{
                          fontSize: 32,
                          fontWeight: 700,
                          color: meta.color,
                          lineHeight: 1.2,
                        }}>
                          {statsData ? `${statsData[meta.key]}${meta.suffix || ''}` : 0}
                        </div>
                      </div>
                      <div style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: meta.gradient,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: `0 4px 12px ${meta.color}30`,
                      }}>
                        {React.cloneElement(meta.icon, { style: { fontSize: 22, color: '#fff' } })}
                      </div>
                    </div>
                  </Card>
                </Col>
              ))
            )}
          </Row>

          {isLoading ? (
            <Spin size="large" style={{ margin: 40, display: 'block', textAlign: 'center' }} />
          ) : error ? (
            <Alert type="error" message={error.message || "Failed to load analytics data"} />
          ) : (
            <>
              {/* Charts Row 1 */}
              <Row gutter={[20, 20]} style={{ marginTop: 24 }}>
                <Col xs={24} md={8}>
                  <Card
                    title={
                      <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <AlertOutlined style={{ color: '#ef4444' }} />
                          Top Attack Types
                        </span>
                        <Switch
                          checked={showAttackTypesTable}
                          onChange={setShowAttackTypesTable}
                          checkedChildren="Table"
                          unCheckedChildren="Chart"
                          size="small"
                        />
                      </span>
                    }
                    style={modernCardStyle}
                    styles={{ body: { padding: '20px' } }}
                    extra={
                      <AntdTooltip title="This chart shows the most common attack types in the selected period.">
                        <InfoCircleOutlined style={{ color: isDarkMode ? '#666' : '#999' }} />
                      </AntdTooltip>
                    }
                  >
                    {showAttackTypesTable ? (
                      <Table
                        dataSource={attackTypes}
                        columns={[
                          { title: 'Attack Type', dataIndex: 'name', key: 'name' },
                          { title: 'Count', dataIndex: 'value', key: 'value' },
                        ]}
                        pagination={false}
                        size="small"
                        rowKey="name"
                      />
                    ) : (
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie
                            data={attackTypes}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={70}
                            innerRadius={40}
                            paddingAngle={2}
                            onClick={(_, idx) => {
                              if (attackTypes[idx]) {
                                navigate(`/incident-list?attack_type=${encodeURIComponent(attackTypes[idx].name)}`);
                              }
                            }}
                            style={{ cursor: "pointer" }}
                          >
                            {attackTypes.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                                stroke="none"
                              />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            content={props => (
                              <CustomRechartsTooltip {...props} isDarkMode={isDarkMode} valueFormatter={v => `${v} cases`} />
                            )}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                    {!showAttackTypesTable && <PieLegend data={attackTypes} isDarkMode={isDarkMode} />}
                  </Card>
                </Col>

                <Col xs={24} md={8}>
                  <Card
                    title={
                      <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <DatabaseOutlined style={{ color: '#64748b' }} />
                          Top Affected Assets
                        </span>
                        <Switch
                          checked={showAssetsTable}
                          onChange={setShowAssetsTable}
                          checkedChildren="Table"
                          unCheckedChildren="Chart"
                          size="small"
                        />
                      </span>
                    }
                    style={modernCardStyle}
                    styles={{ body: { padding: '20px' } }}
                    extra={
                      <AntdTooltip title="This chart shows which assets were most frequently affected by cases.">
                        <InfoCircleOutlined style={{ color: isDarkMode ? '#666' : '#999' }} />
                      </AntdTooltip>
                    }
                  >
                    {showAssetsTable ? (
                      <Table
                        dataSource={affectedAssets}
                        columns={[
                          { title: 'Asset', dataIndex: 'name', key: 'name' },
                          { title: 'Count', dataIndex: 'value', key: 'value' },
                        ]}
                        pagination={false}
                        size="small"
                        rowKey="name"
                      />
                    ) : (
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={affectedAssets} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#262626' : '#e8e8e8'} horizontal={false} />
                          <XAxis type="number" tick={{ fill: isDarkMode ? '#888' : '#666', fontSize: 11 }} axisLine={{ stroke: isDarkMode ? '#333' : '#e0e0e0' }} />
                          <YAxis
                            dataKey="name"
                            type="category"
                            width={100}
                            tick={{ fill: isDarkMode ? '#888' : '#666', fontSize: 11 }}
                            axisLine={{ stroke: isDarkMode ? '#333' : '#e0e0e0' }}
                          />
                          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                            {affectedAssets.map((entry, index) => (
                              <Cell key={`cell-asset-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                          <RechartsTooltip
                            content={props => (
                              <CustomRechartsTooltip {...props} isDarkMode={isDarkMode} valueFormatter={v => `${v} cases`} />
                            )}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </Card>
                </Col>

                <Col xs={24} md={8}>
                  <Card
                    title={
                      <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <GlobalOutlined style={{ color: '#f59e0b' }} />
                          Threat Origins
                        </span>
                        <Switch
                          checked={showOriginsTable}
                          onChange={setShowOriginsTable}
                          checkedChildren="Table"
                          unCheckedChildren="Chart"
                          size="small"
                        />
                      </span>
                    }
                    style={modernCardStyle}
                    styles={{ body: { padding: '20px' } }}
                    extra={
                      <AntdTooltip title="This chart shows the most common origins of threats in the selected period.">
                        <InfoCircleOutlined style={{ color: isDarkMode ? '#666' : '#999' }} />
                      </AntdTooltip>
                    }
                  >
                    {showOriginsTable ? (
                      <Table
                        dataSource={threatOrigins}
                        columns={[
                          { title: 'Origin', dataIndex: 'name', key: 'name' },
                          { title: 'Count', dataIndex: 'value', key: 'value' },
                        ]}
                        pagination={false}
                        size="small"
                        rowKey="name"
                      />
                    ) : (
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie
                            data={threatOrigins}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={70}
                            innerRadius={40}
                            paddingAngle={2}
                            onClick={(_, idx) => {
                              if (threatOrigins[idx]) {
                                navigate(`/incident-list?attack_origin=${encodeURIComponent(threatOrigins[idx].name)}`);
                              }
                            }}
                            style={{ cursor: "pointer" }}
                          >
                            {threatOrigins.map((entry, index) => (
                              <Cell key={`cell-origin-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            content={props => (
                              <CustomRechartsTooltip {...props} isDarkMode={isDarkMode} valueFormatter={v => `${v} cases`} />
                            )}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                    {!showOriginsTable && <PieLegend data={threatOrigins} isDarkMode={isDarkMode} />}
                  </Card>
                </Col>
              </Row>

              {/* Charts Row 2 */}
              <Row gutter={[20, 20]} style={{ marginTop: 24 }}>
                <Col xs={24} md={12}>
                  <Card
                    title={
                      <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <UserOutlined style={{ color: '#06b6d4' }} />
                          Top Analysts
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {showAnalystRoleDropdown && (
                            <Select
                              value={analystRole}
                              onChange={setAnalystRole}
                              size="small"
                              style={{ minWidth: 120 }}
                              options={analystRoleOptions}
                            />
                          )}
                          <Switch
                            checked={showAnalystsTable}
                            onChange={setShowAnalystsTable}
                            checkedChildren="Table"
                            unCheckedChildren="Chart"
                            size="small"
                          />
                        </div>
                      </span>
                    }
                    style={modernCardStyle}
                    styles={{ body: { padding: '20px' } }}
                    extra={
                      <AntdTooltip title="This chart shows which analysts handled the most cases in the selected period.">
                        <InfoCircleOutlined style={{ color: isDarkMode ? '#666' : '#999' }} />
                      </AntdTooltip>
                    }
                  >
                    {showAnalystsTable ? (
                      <Table
                        dataSource={analystChartData}
                        columns={[
                          { title: 'Analyst', dataIndex: 'name', key: 'name' },
                          { title: 'Count', dataIndex: 'value', key: 'value' },
                        ]}
                        pagination={false}
                        size="small"
                        rowKey="name"
                      />
                    ) : (
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={analystChartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#262626' : '#e8e8e8'} vertical={false} />
                          <XAxis
                            dataKey="name"
                            tick={{ fill: isDarkMode ? '#888' : '#666', fontSize: 11 }}
                            axisLine={{ stroke: isDarkMode ? '#333' : '#e0e0e0' }}
                          />
                          <YAxis
                            tick={{ fill: isDarkMode ? '#888' : '#666', fontSize: 11 }}
                            axisLine={{ stroke: isDarkMode ? '#333' : '#e0e0e0' }}
                          />
                          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                            {analystChartData.map((entry, index) => (
                              <Cell key={`cell-analyst-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                          <RechartsTooltip
                            content={props => (
                              <CustomRechartsTooltip {...props} isDarkMode={isDarkMode} valueFormatter={v => `${v} cases`} />
                            )}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </Card>
                </Col>

                <Col xs={24} md={12}>
                  <Card
                    title={
                      <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertOutlined style={{ color: '#8b5cf6' }} />
                        Detection Source Analysis
                      </span>
                    }
                    style={modernCardStyle}
                    styles={{ body: { padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300 } }}
                  >
                    <div style={{
                      color: isDarkMode ? '#555' : '#aaa',
                      fontSize: 14,
                      textAlign: 'center',
                      padding: 40,
                    }}>
                      <AlertOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }} />
                      <div>Detection source analytics coming soon</div>
                    </div>
                  </Card>
                </Col>
              </Row>
            </>
          )}
        </div>
      </ConfigProvider>
    </div>
  );
});

export default OverviewTab;
