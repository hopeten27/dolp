import React, { useState, useImperativeHandle, forwardRef, useContext } from "react";
import { Row, Col, Card, Select, Spin, Alert, ConfigProvider, theme } from "antd";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from "recharts";
import { useQuery } from "@tanstack/react-query";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import { Tooltip as AntdTooltip } from 'antd';
import { UserOutlined, LineChartOutlined, CrownOutlined, SafetyOutlined, InfoCircleOutlined, TeamOutlined, TrophyOutlined, BarChartOutlined, FilterOutlined } from "@ant-design/icons";
import { AuthContext } from "../../context/AuthContext";

const { Option } = Select;

// Simple color palette matching dashboard style - professional and modern
const COLORS = {
  primary: "#64748b", // slate
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#06b6d4",
  purple: "#8b5cf6",
};

const CustomTooltip = ({ active, payload, label, isDarkMode }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        backgroundColor: isDarkMode ? '#1f1f1f' : '#fff',
        color: isDarkMode ? '#e0e0e0' : '#1f2937',
        border: isDarkMode ? '1px solid #333' : '1px solid #e5e7eb',
        borderRadius: 12,
        boxShadow: isDarkMode ? '0 8px 24px rgba(0,0,0,0.4)' : '0 4px 16px rgba(0,0,0,0.12)',
        fontSize: 13,
        padding: '12px 16px',
        minWidth: 140,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 14 }}>{label}</div>
      {payload.map((entry, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: entry.color }} />
          <span style={{ color: isDarkMode ? '#a0a0a0' : '#6b7280' }}>{entry.name}:</span>
          <span style={{ fontWeight: 600, color: entry.color }}>{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

const AnalystWorkloadTab = forwardRef(({ filterParams }, ref) => {
  const { isDarkMode } = useTheme();
  const [selectedAnalyst, setSelectedAnalyst] = useState(null);
  const { user } = useContext(AuthContext);
  // Add role toggle for higher manager/super user
  const [analystRole, setAnalystRole] = useState(
    user?.role === "SOC_ADMIN"
      ? "SOC_ANALYST"
      : "IR_ANALYST"
  );
  const showAnalystRoleDropdown = ["HIGHER_MANAGER", "SUPER_USER"].includes(user?.role);

  // Modern card style
  const modernCardStyle = {
    backgroundColor: isDarkMode ? '#1a1a1a' : '#fff',
    border: `1px solid ${isDarkMode ? '#2d2d2d' : '#e5e7eb'}`,
    borderRadius: 16,
    boxShadow: isDarkMode ? '0 4px 16px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)',
    transition: 'all 0.3s ease',
    overflow: 'hidden',
  };

  // Fetch all analysts and their workload
  const { data, isLoading, error } = useQuery({
    queryKey: ["analyst_workload", selectedAnalyst, filterParams, analystRole],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedAnalyst) params.append('analyst_id', selectedAnalyst);

      // Add filter params
      if (filterParams.date_range) params.append('date_range', filterParams.date_range);
      if (filterParams.year) params.append('year', filterParams.year);
      if (filterParams.start_date) params.append('start_date', filterParams.start_date);
      if (filterParams.end_date) params.append('end_date', filterParams.end_date);

      if (showAnalystRoleDropdown || user?.role === "SOC_ADMIN") {
        params.append('role', analystRole);
      }

      const response = await api.get(`/incidents/analyst_workload/?${params.toString()}`);
      return response.data;
    },
    staleTime: 60000,
  });

  // Prepare dropdown options
  const analystOptions = data?.analysts?.map(a => ({ value: a.id, label: a.first_name || a.username })) || [];

  // Prepare chart data
  let chartData = [];
  if (selectedAnalyst) {
    const found = data?.analysts?.find(a => a.id === selectedAnalyst);
    if (found) {
      if (analystRole === "SOC_ANALYST" || user?.role === "SOC_ADMIN") {
        chartData = [{
          name: found.first_name || found.username,
          Active: found.active_count,
          Escalated: found.escalated_count,
        }];
      } else {
        chartData = [{
          name: found.first_name || found.username,
          Active: found.active_count,
          Resolved: found.resolved_count,
        }];
      }
    }
  } else {
    if (analystRole === "SOC_ANALYST" || user?.role === "SOC_ADMIN") {
      chartData = (data?.analysts || []).map(a => ({
        name: a.first_name || a.username,
        Active: a.active_count,
        Escalated: a.escalated_count,
      }));
    } else {
      chartData = (data?.analysts || []).map(a => ({
        name: a.first_name || a.username,
        Active: a.active_count,
        Resolved: a.resolved_count,
      }));
    }
  }

  // Determine which summary to use based on role and toggle
  const summary = data?.summary || {};

  let activeAnalysts = summary.active_analysts_count || 0;
  let avgCases = summary.avg_cases_per_analyst || 0;
  let topPerformerName = summary.top_performer?.first_name || summary.top_performer?.username || '-';
  let topPerformerCount = summary.top_performer?.resolved_count || summary.top_performer?.escalated_count || 0;
  let workloadBalance = summary.workload_balance?.label || '-';
  let workloadNote = summary.workload_balance?.note || '';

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
    if (selectedAnalyst) {
      const analyst = data?.analysts?.find(a => a.id === selectedAnalyst);
      parts.push(`Analyst: ${analyst?.first_name || analyst?.username || 'Unknown'}`);
    }
    parts.push(`Role: ${analystRole === 'SOC_ANALYST' ? 'SOC Analyst' : 'IR Analyst'}`);
    return parts.length > 0 ? parts.join(', ') : 'All Time';
  };

  // Export CSV
  const exportCSV = () => {
    let csv = `Analytics and Reports - Analyst Workload\nGenerated: ${new Date().toLocaleDateString()}\nFilters: ${getFilterDescription()}\n\n`;
    if (analystRole === "SOC_ANALYST" || user?.role === "SOC_ADMIN") {
      csv += 'Analyst,Active Cases,Escalated Cases\n';
      (data?.analysts || []).forEach(row => {
        csv += `${row.first_name || row.username},${row.active_count},${row.escalated_count}\n`;
      });
    } else {
      csv += 'Analyst,Active Cases,Resolved Cases\n';
      (data?.analysts || []).forEach(row => {
        csv += `${row.first_name || row.username},${row.active_count},${row.resolved_count}\n`;
      });
    }
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analyst-workload-${new Date().toISOString().slice(0, 10)}.csv`;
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
        doc.text('Analytics and Reports - Analyst Workload', 14, 16);
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 24);
        doc.text(`Filters: ${getFilterDescription()}`, 14, 30);

        if (analystRole === "SOC_ANALYST" || user?.role === "SOC_ADMIN") {
          const rows = (data?.analysts || []).map(row => [row.first_name || row.username, row.active_count, row.escalated_count]);
          autoTableModule.default(doc, {
            head: [['Analyst', 'Active Cases', 'Escalated Cases']],
            body: rows,
            startY: 36
          });
        } else {
          const rows = (data?.analysts || []).map(row => [row.first_name || row.username, row.active_count, row.resolved_count]);
          autoTableModule.default(doc, {
            head: [['Analyst', 'Active Cases', 'Resolved Cases']],
            body: rows,
            startY: 36
          });
        }

        doc.save(`analyst-workload-${new Date().toISOString().slice(0, 10)}.pdf`);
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
          colorBgContainer: isDarkMode ? '#1a1a1a' : '#fff',
          colorText: isDarkMode ? '#d0d0d0' : '#000',
          colorBorderSecondary: isDarkMode ? '#303030' : '#f0f0f0',
          colorFillAlter: isDarkMode ? '#2a2a2a' : '#fafafa',
          colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
          borderRadius: 8,
        },
      }}
    >
      <div style={{
        backgroundColor: isDarkMode ? '#141414' : 'transparent',
        color: isDarkMode ? '#d0d0d0' : '#000',
        padding: '16px',
        borderRadius: '12px',
      }}>
        {/* Modern Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.purple})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
            }}>
              <TeamOutlined style={{ fontSize: 24, color: '#fff' }} />
            </div>
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: isDarkMode ? '#fff' : '#1f2937' }}>
                Analyst Workload Distribution
              </h2>
              <p style={{ fontSize: 14, color: isDarkMode ? '#9ca3af' : '#6b7280', margin: 0 }}>
                Active and resolved cases per analyst
              </p>
            </div>
          </div>
        </div>

        {/* Modern Filter Bar */}
        <Card style={{ ...modernCardStyle, marginBottom: 24 }} styles={{ body: { padding: '16px 20px' } }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <FilterOutlined style={{ color: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 16 }} />
            <Select
              showSearch
              allowClear
              value={selectedAnalyst}
              onChange={setSelectedAnalyst}
              style={{ minWidth: 200 }}
              placeholder="Filter by analyst"
              optionFilterProp="label"
              options={analystOptions}
              filterOption={(input, option) => option.label.toLowerCase().includes(input.toLowerCase())}
            />
            {showAnalystRoleDropdown && (
              <Select
                value={analystRole}
                onChange={setAnalystRole}
                options={[
                  { value: "SOC_ANALYST", label: "SOC Analyst" },
                  { value: "IR_ANALYST", label: "IR Analyst" }
                ]}
                style={{ minWidth: 140 }}
              />
            )}
          </div>
        </Card>

        {isLoading ? (
          <Spin size="large" style={{ margin: 40 }} />
        ) : error ? (
          <Alert type="error" message={error.message || "Failed to load analyst workload data"} />
        ) : (
          <>
            {/* Chart Card */}
            <Card
              style={{ ...modernCardStyle, marginBottom: 24 }}
              styles={{ body: { padding: '24px' } }}
            >
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData} barCategoryGap={selectedAnalyst ? 60 : 20}>
                  <defs>
                    <linearGradient id="activeBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.primary} stopOpacity={1} />
                      <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0.6} />
                    </linearGradient>
                    <linearGradient id="resolvedBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.success} stopOpacity={1} />
                      <stop offset="100%" stopColor={COLORS.success} stopOpacity={0.6} />
                    </linearGradient>
                    <linearGradient id="escalatedBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.warning} stopOpacity={1} />
                      <stop offset="100%" stopColor={COLORS.warning} stopOpacity={0.6} />
                    </linearGradient>
                    <filter id="barShadow" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.15" />
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#2d2d2d' : '#e5e7eb'} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 13, fontWeight: 500 }}
                    axisLine={{ stroke: isDarkMode ? '#2d2d2d' : '#e5e7eb' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 13, fontWeight: 500 }}
                    axisLine={{ stroke: isDarkMode ? '#2d2d2d' : '#e5e7eb' }}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={props => <CustomTooltip {...props} isDarkMode={isDarkMode} />} />
                  <Legend
                    wrapperStyle={{ color: isDarkMode ? '#d0d0d0' : '#000' }}
                    iconType="circle"
                  />
                  <Bar
                    dataKey="Active"
                    fill="url(#activeBarGradient)"
                    filter="url(#barShadow)"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive={true}
                    animationDuration={1200}
                  />
                  {(analystRole === "SOC_ANALYST" || user?.role === "SOC_ADMIN") ? (
                    <Bar
                      dataKey="Escalated"
                      fill="url(#escalatedBarGradient)"
                      filter="url(#barShadow)"
                      radius={[8, 8, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                  ) : (
                    <Bar
                      dataKey="Resolved"
                      fill="url(#resolvedBarGradient)"
                      filter="url(#barShadow)"
                      radius={[8, 8, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </Card>

            {/* Modern Stat Cards */}
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12} md={6}>
                <Card style={{ ...modernCardStyle, minHeight: 140 }} styles={{ body: { padding: '20px' } }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: `linear-gradient(135deg, ${COLORS.info}, #0891b2)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <TeamOutlined style={{ fontSize: 20, color: '#fff' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: isDarkMode ? '#9ca3af' : '#6b7280', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        Active Analysts
                        <AntdTooltip title="Number of analysts who have at least one active case assigned during the selected period.">
                          <InfoCircleOutlined style={{ fontSize: 12, cursor: 'pointer', opacity: 0.6 }} />
                        </AntdTooltip>
                      </div>
                      <div style={{ fontSize: 28, fontWeight: 700, color: isDarkMode ? '#fff' : '#1f2937' }}>{activeAnalysts}</div>
                    </div>
                  </div>
                </Card>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <Card style={{ ...modernCardStyle, minHeight: 140 }} styles={{ body: { padding: '20px' } }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.purple})`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <LineChartOutlined style={{ fontSize: 20, color: '#fff' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: isDarkMode ? '#9ca3af' : '#6b7280', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        Avg Cases/Analyst
                        <AntdTooltip title="Average number of cases (active + resolved) per analyst during the selected period.">
                          <InfoCircleOutlined style={{ fontSize: 12, cursor: 'pointer', opacity: 0.6 }} />
                        </AntdTooltip>
                      </div>
                      <div style={{ fontSize: 28, fontWeight: 700, color: isDarkMode ? '#fff' : '#1f2937' }}>{avgCases.toFixed(1)}</div>
                    </div>
                  </div>
                </Card>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <Card style={{ ...modernCardStyle, minHeight: 140 }} styles={{ body: { padding: '20px' } }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: `linear-gradient(135deg, ${COLORS.warning}, #d97706)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <TrophyOutlined style={{ fontSize: 20, color: '#fff' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: isDarkMode ? '#9ca3af' : '#6b7280', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        Top Performer
                        <AntdTooltip title="The analyst who resolved the most cases during the selected period.">
                          <InfoCircleOutlined style={{ fontSize: 12, cursor: 'pointer', opacity: 0.6 }} />
                        </AntdTooltip>
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: isDarkMode ? '#fff' : '#1f2937' }}>{topPerformerName}</div>
                      <div style={{ fontSize: 13, color: isDarkMode ? '#6b7280' : '#9ca3af' }}>{topPerformerCount} cases</div>
                    </div>
                  </div>
                </Card>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <Card style={{ ...modernCardStyle, minHeight: 140 }} styles={{ body: { padding: '20px' } }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: workloadBalance === 'Good'
                        ? `linear-gradient(135deg, ${COLORS.success}, #16a34a)`
                        : `linear-gradient(135deg, ${COLORS.danger}, #dc2626)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <BarChartOutlined style={{ fontSize: 20, color: '#fff' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: isDarkMode ? '#9ca3af' : '#6b7280', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        Workload Balance
                        <AntdTooltip title="Indicates how evenly cases are distributed among analysts. 'Good' means balanced, 'Needs Improvement' means some analysts have much more work than others.">
                          <InfoCircleOutlined style={{ fontSize: 12, cursor: 'pointer', opacity: 0.6 }} />
                        </AntdTooltip>
                      </div>
                      <div style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color: workloadBalance === 'Good'
                          ? COLORS.success
                          : workloadBalance === 'Needs Improvement'
                            ? COLORS.danger
                            : isDarkMode ? '#fff' : '#1f2937'
                      }}>{workloadBalance}</div>
                      {workloadNote && <div style={{ fontSize: 12, color: isDarkMode ? '#6b7280' : '#9ca3af' }}>{workloadNote}</div>}
                    </div>
                  </div>
                </Card>
              </Col>
            </Row>
          </>
        )}
      </div>
    </ConfigProvider>
  );
});

export default AnalystWorkloadTab;
