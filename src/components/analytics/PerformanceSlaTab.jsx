import React, { useState, useImperativeHandle, forwardRef, useContext } from "react";
import { Row, Col, Card, Select, Spin, Alert, ConfigProvider, theme, Statistic, Progress } from "antd";
import { ComposedChart, Line, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, Legend, CartesianGrid } from "recharts";
import { useQuery } from "@tanstack/react-query";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import { ClockCircleOutlined, CheckCircleOutlined, ArrowUpOutlined, ArrowDownOutlined } from "@ant-design/icons";
import { Tooltip as AntdTooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { AuthContext } from "../../context/AuthContext";

const { Option } = Select;

// Custom tooltip content for Recharts (ensures correct text color in dark mode)
const CustomRechartsTooltip = ({ active, payload, label, isDarkMode, labelFormatter, valueFormatter }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
        color: isDarkMode ? '#d0d0d0' : '#000000',
        border: isDarkMode ? '1px solid #303030' : '1px solid #d9d9d9',
        borderRadius: 8,
        boxShadow: isDarkMode ? '0 4px 12px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.15)',
        fontSize: 13,
        padding: '8px 12px',
        minWidth: 120,
      }}
    >
      {label !== undefined && (
        <div style={{ fontWeight: 600, marginBottom: 4, color: isDarkMode ? '#e0e0e0' : '#222' }}>
          {labelFormatter ? labelFormatter(label) : label}
        </div>
      )}
      {payload.map((entry, idx) => (
        <div key={idx} style={{ color: isDarkMode ? '#d0d0d0' : '#000000', marginBottom: 2 }}>
          <span style={{ color: entry.color, fontWeight: 600 }}>{entry.name}:</span>
          <span style={{ marginLeft: 6, fontWeight: 500 }}>
            {valueFormatter ? valueFormatter(entry.value, entry.name) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

// Custom Legend component
const CustomLegend = ({ payload, isDarkMode }) => {
  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      gap: '24px', 
      padding: '12px 0',
      flexWrap: 'wrap'
    }}>
      {payload.map((entry, index) => (
        <div 
          key={index} 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
          }}
        >
          <div style={{
            width: 14,
            height: 14,
            borderRadius: entry.type === 'line' ? '50%' : '2px',
            backgroundColor: entry.color,
            border: `2px solid ${entry.color}`,
          }} />
          <span style={{ 
            color: isDarkMode ? '#d0d0d0' : '#333', 
            fontSize: 13,
            fontWeight: 500 
          }}>
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

// Simple color palette matching dashboard style - professional and modern
const COLORS = {
  resolutionTime: "#64748b", // slate
  slaCompliance: "#22c55e", // Green
};

const PerformanceSlaTab = forwardRef(({ filterParams }, ref) => {
  const { isDarkMode } = useTheme();
  const [months, setMonths] = useState(6);
  const { user } = useContext(AuthContext);

  // Fetch performance data from backend
  const { data: performanceData } = useQuery({
    queryKey: ["performance_by_month", months, filterParams],
    queryFn: async () => {
      const params = new URLSearchParams({ months: months.toString() });
      Object.entries(filterParams).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          params.append(key, value);
        }
      });
      const response = await api.get(`/incidents/performance_by_month/?${params.toString()}`);
      return response.data;
    },
    staleTime: 60000,
  });

  // Filter out PENDING_SOC_REVIEW for higher managers
  const filterPerformance = arr => (user && ["HIGHER_MANAGER", "SUPER_USER"].includes(user.role))
    ? arr.filter(x => x.status !== "PENDING_SOC_REVIEW")
    : arr;
  
  // Combined chart data with both resolution time and SLA compliance
  const chartData = filterPerformance(performanceData?.months?.map((month, index) => ({
    month: month,
    resolutionTime: performanceData.avg_resolution_time[index] || 0,
    slaCompliance: performanceData.sla_compliance[index] || 0,
    status: performanceData.statuses ? performanceData.statuses[index] : undefined
  })) || []);

  // Calculate current vs previous month metrics
  const currentResolutionTime = chartData[chartData.length - 1]?.resolutionTime || 0;
  const previousResolutionTime = chartData[chartData.length - 2]?.resolutionTime || 0;
  const resolutionTimeChange = previousResolutionTime ? ((currentResolutionTime - previousResolutionTime) / previousResolutionTime * 100) : 0;
  
  // SLA metrics
  const currentSlaCompliance = chartData[chartData.length - 1]?.slaCompliance || 0;
  const previousSlaCompliance = chartData[chartData.length - 2]?.slaCompliance || 0;
  const slaChange = previousSlaCompliance ? (currentSlaCompliance - previousSlaCompliance) : 0;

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
    parts.push(`Time Period: Last ${months} months`);
    return parts.length > 0 ? parts.join(', ') : 'All Time';
  };

  // Export CSV
  const exportCSV = () => {
    let csv = `Analytics and Reports - Performance\nGenerated: ${new Date().toLocaleDateString()}\nFilters: ${getFilterDescription()}\n\n`;
    csv += 'Month,Resolution Time (hours),SLA Compliance (%)\n';
    (chartData || []).forEach(row => {
      csv += `${row.month},${row.resolutionTime},${row.slaCompliance}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-sla-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  // Export PDF
  const exportPDF = () => {
    import('jspdf').then(jsPDFModule => {
      import('jspdf-autotable').then(autoTableModule => {
        const doc = new jsPDFModule.jsPDF();
        doc.text('Analytics and Reports - Performance', 14, 16);
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 24);
        doc.text(`Filters: ${getFilterDescription()}`, 14, 30);
        const rows = (chartData || []).map(row => [row.month, row.resolutionTime, row.slaCompliance]);
        autoTableModule.default(doc, {
          head: [['Month', 'Resolution Time (hours)', 'SLA Compliance (%)']],
          body: rows,
          startY: 36
        });
        doc.save(`performance-sla-${new Date().toISOString().slice(0, 10)}.pdf`);
      });
    });
  };

  useImperativeHandle(ref, () => ({
    exportCSV,
    exportPDF
  }));

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
          colorText: isDarkMode ? '#d0d0d0' : '#000000',
          colorBorderSecondary: isDarkMode ? '#303030' : '#f0f0f0',
          colorFillAlter: isDarkMode ? '#2a2a2a' : '#fafafa',
          colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
          borderRadius: 8,
        },
        components: {
          Tooltip: {
            colorBgSpotlight: isDarkMode ? '#1a1a1a' : '#ffffff',
            colorTextLightSolid: isDarkMode ? '#d0d0d0' : '#000000',
          },
        },
      }}
    >
      <div style={{
        backgroundColor: isDarkMode ? '#141414' : 'transparent',
        color: isDarkMode ? '#d0d0d0' : '#000000',
        padding: '16px',
        borderRadius: '12px',
      }}>
        {/* Header with controls */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }} align="middle">
          <Col>
            <h3 style={{ 
              color: isDarkMode ? '#d0d0d0' : '#000000',
              margin: 0,
              fontSize: '18px',
              fontWeight: 600
            }}>
              Performance Analytics
            </h3>
          </Col>
          <Col>
            <Select
              value={months}
              onChange={setMonths}
              style={{ 
                minWidth: 120,
                backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
                borderColor: isDarkMode ? '#303030' : '#d9d9d9',
                color: isDarkMode ? '#d0d0d0' : '#000000',
              }}
              placeholder="Time Period"
            >
              <Option value={3}>Last 3 Months</Option>
              <Option value={6}>Last 6 Months</Option>
              <Option value={12}>Last 12 Months</Option>
            </Select>
          </Col>
        </Row>

        {/* Summary Cards for Resolution Time */}
        <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
          <Col xs={24} md={12}>
            <Card
              style={{
                backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
                border: isDarkMode ? '1px solid #303030' : '1px solid #e0e7ff',
                boxShadow: isDarkMode
                  ? '0 8px 32px rgba(0,0,0,0.35)'
                  : '0 4px 16px rgba(36, 99, 235, 0.08)',
                borderRadius: 16,
                minHeight: 160,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
                e.currentTarget.style.boxShadow = isDarkMode 
                  ? '0 12px 36px rgba(0,0,0,0.45)'
                  : '0 8px 32px rgba(36, 99, 235, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = isDarkMode 
                  ? '0 8px 32px rgba(0,0,0,0.35)'
                  : '0 4px 16px rgba(36, 99, 235, 0.08)';
              }}
            >
              <Statistic
                title={
                  <span style={{ color: isDarkMode ? '#d0d0d0' : '#000000', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ClockCircleOutlined style={{ marginRight: 8, color: '#64748b' }} />
                    Current Resolution Time
                    <AntdTooltip title="The average time (in hours) it took to resolve incidents in the most recent month.">
                      <InfoCircleOutlined style={{ color: isDarkMode ? '#aaa' : '#64748b', fontSize: 16, marginLeft: 4, cursor: 'pointer' }} />
                    </AntdTooltip>
                  </span>
                }
                value={currentResolutionTime}
                suffix=" hours"
                valueStyle={{ color: '#64748b', fontWeight: 600 }}
                prefix={
                  resolutionTimeChange > 0 ? (
                    <ArrowUpOutlined style={{ color: '#ff4d4f', marginRight: 4 }} />
                  ) : (
                    <ArrowDownOutlined style={{ color: '#52c41a', marginRight: 4 }} />
                  )
                }
              />
              <div style={{ 
                fontSize: '12px', 
                color: isDarkMode ? '#888888' : '#666666',
                marginTop: 4
              }}>
                {resolutionTimeChange > 0 ? '+' : ''}{resolutionTimeChange.toFixed(1)}% from last month
              </div>
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card
              style={{
                backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
                border: isDarkMode ? '1px solid #303030' : '1px solid #e0e7ff',
                boxShadow: isDarkMode
                  ? '0 8px 32px rgba(0,0,0,0.35)'
                  : '0 4px 16px rgba(114, 46, 209, 0.08)',
                borderRadius: 16,
                minHeight: 160,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
                e.currentTarget.style.boxShadow = isDarkMode 
                  ? '0 12px 36px rgba(0,0,0,0.45)'
                  : '0 8px 32px rgba(114, 46, 209, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = isDarkMode 
                  ? '0 8px 32px rgba(0,0,0,0.35)'
                  : '0 4px 16px rgba(114, 46, 209, 0.08)';
              }}
            >
              <Statistic
                title={
                  <span style={{ color: isDarkMode ? '#d0d0d0' : '#000000', display: 'flex', alignItems: 'center', gap: 8 }}>
                    Mean Time To Resolution
                    <AntdTooltip title={`The mean time (in hours) it took to resolve incidents over the selected period (${months} months).`}>
                      <InfoCircleOutlined style={{ color: isDarkMode ? '#aaa' : '#722ed1', fontSize: 16, marginLeft: 4, cursor: 'pointer' }} />
                    </AntdTooltip>
                  </span>
                }
                value={chartData.length > 0 ? (chartData.reduce((sum, item) => sum + item.resolutionTime, 0) / chartData.length) : 0}
                suffix=" hours"
                precision={1}
                valueStyle={{ color: '#722ed1', fontWeight: 600 }}
              />
              <div style={{ 
                fontSize: '12px', 
                color: isDarkMode ? '#888888' : '#666666',
                marginTop: 4
              }}>
                {months} month average
              </div>
            </Card>
          </Col>
        </Row>

        {/* SLA Compliance Summary Card */}
        <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
          <Col xs={24}>
            <Card
              style={{
                backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
                border: isDarkMode ? '1px solid #303030' : '1px solid #e0e7ff',
                boxShadow: isDarkMode
                  ? '0 8px 32px rgba(0,0,0,0.35)'
                  : '0 4px 16px rgba(22, 163, 74, 0.08)',
                borderRadius: 16,
                transition: 'all 0.3s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <span style={{ color: isDarkMode ? '#d0d0d0' : '#000000', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 500 }}>
                    <CheckCircleOutlined style={{ color: COLORS.slaCompliance, marginRight: 8 }} />
                    Current SLA Compliance
                    <AntdTooltip title="Percentage of incidents resolved within SLA thresholds (CRITICAL/HIGH: 2 days, MEDIUM/LOW: 3 days).">
                      <InfoCircleOutlined style={{ color: isDarkMode ? '#aaa' : COLORS.slaCompliance, fontSize: 14, marginLeft: 4, cursor: 'pointer' }} />
                    </AntdTooltip>
                  </span>
                  <div style={{ fontSize: 28, fontWeight: 700, color: COLORS.slaCompliance, marginTop: 8 }}>
                    {currentSlaCompliance}%
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ 
                    fontSize: '12px', 
                    color: isDarkMode ? '#888888' : '#666666',
                  }}>
                    {slaChange >= 0 ? '+' : ''}{slaChange.toFixed(1)}% from last month
                  </div>
                  <Progress 
                    percent={currentSlaCompliance} 
                    showInfo={false}
                    strokeColor={COLORS.slaCompliance}
                    trailColor={isDarkMode ? '#303030' : '#e8e8e8'}
                    style={{ width: 200, marginTop: 8 }}
                  />
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Combined Chart for Resolution Time and SLA Compliance */}
        <Row gutter={[16, 16]}>
          <Col xs={24} md={24}>
            <Card
              style={{
                backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
                border: isDarkMode ? '1px solid #303030' : '1px solid #e0e7ff',
                boxShadow: isDarkMode
                  ? '0 8px 32px rgba(0,0,0,0.35)'
                  : '0 4px 16px rgba(36, 99, 235, 0.08)',
                borderRadius: 18,
                transition: 'all 0.3s ease',
                padding: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '20px 24px 0 24px' }}>
                <span style={{ color: isDarkMode ? '#e0e0e0' : '#222', fontSize: 18, fontWeight: 700 }}>
                  Performance Trends
                </span>
                <AntdTooltip title="This chart shows resolution time (hours) and SLA compliance (%) trends over the selected period. Slate line = Resolution Time, Green bars = SLA Compliance.">
                  <InfoCircleOutlined style={{ color: isDarkMode ? '#aaa' : '#64748b', fontSize: 18, cursor: 'pointer' }} />
                </AntdTooltip>
              </div>
              <ResponsiveContainer width="100%" height={380}>
                <ComposedChart data={chartData} margin={{ top: 24, right: 32, left: 8, bottom: 24 }}>
                  <defs>
                    <linearGradient id="resolutionGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.resolutionTime} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={COLORS.resolutionTime} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="slaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.slaCompliance} stopOpacity={0.8} />
                      <stop offset="100%" stopColor={COLORS.slaCompliance} stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid 
                    strokeDasharray="3 3" 
                    stroke={isDarkMode ? '#303030' : '#e0e0e0'} 
                    vertical={false}
                  />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fill: isDarkMode ? '#b0b0b0' : '#666', fontWeight: 500, fontSize: 12 }}
                    axisLine={{ stroke: isDarkMode ? '#404040' : '#d0d0d0', strokeWidth: 1 }}
                    tickLine={false}
                  />
                  <YAxis 
                    yAxisId="left"
                    tick={{ fill: isDarkMode ? '#b0b0b0' : '#666', fontWeight: 500, fontSize: 12 }}
                    label={{
                      value: 'Resolution Time (hours)',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fill: isDarkMode ? '#b0b0b0' : '#666', fontSize: 12, fontWeight: 500 },
                      dx: -10
                    }}
                    axisLine={{ stroke: isDarkMode ? '#404040' : '#d0d0d0', strokeWidth: 1 }}
                    tickLine={false}
                  />
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fill: isDarkMode ? '#b0b0b0' : '#666', fontWeight: 500, fontSize: 12 }}
                    label={{
                      value: 'SLA Compliance (%)',
                      angle: 90,
                      position: 'insideRight',
                      style: { fill: isDarkMode ? '#b0b0b0' : '#666', fontSize: 12, fontWeight: 500 },
                      dx: 10
                    }}
                    axisLine={{ stroke: isDarkMode ? '#404040' : '#d0d0d0', strokeWidth: 1 }}
                    tickLine={false}
                  />
                  <Tooltip 
                    content={props => (
                      <CustomRechartsTooltip 
                        {...props} 
                        isDarkMode={isDarkMode} 
                        valueFormatter={(v, name) => {
                          if (name === 'SLA Compliance') return `${v}%`;
                          return `${v} hours`;
                        }} 
                      />
                    )}
                    cursor={{ fill: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }}
                  />
                  <Legend content={props => <CustomLegend {...props} isDarkMode={isDarkMode} />} />
                  <Bar 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="slaCompliance" 
                    name="SLA Compliance"
                    fill="url(#slaGradient)" 
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                    isAnimationActive={true} 
                    animationDuration={1000} 
                  />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="resolutionTime" 
                    name="Resolution Time"
                    stroke={COLORS.resolutionTime} 
                    strokeWidth={3} 
                    dot={{ fill: COLORS.resolutionTime, strokeWidth: 2, r: 5 }}
                    activeDot={{ r: 7, strokeWidth: 2 }}
                    isAnimationActive={true} 
                    animationDuration={1200} 
                  />
                  <Area 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="resolutionTime" 
                    fill="url(#resolutionGradient)" 
                    fillOpacity={1} 
                    isAnimationActive={true} 
                    animationDuration={1200} 
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>
          </Col>
        </Row>
      </div>
    </ConfigProvider>
  );
});

export default PerformanceSlaTab; 