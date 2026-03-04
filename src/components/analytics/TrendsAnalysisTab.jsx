import React, { useState, useEffect, useImperativeHandle, forwardRef, useContext } from "react";
import { Row, Col, Card, DatePicker, Select, Button, Spin, Alert, Table, Badge, ConfigProvider, theme, Radio } from "antd";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, CartesianGrid, Legend } from "recharts";
import { useQuery } from "@tanstack/react-query";
import api from "../../api";
import CalendarHeatmap from 'react-calendar-heatmap';
import 'react-calendar-heatmap/dist/styles.css';
import { Tooltip as ReactTooltip } from 'react-tooltip';
import { useTheme } from "../../context/ThemeContext";
import { InfoCircleOutlined, LineChartOutlined, FireOutlined, WarningOutlined, FilterOutlined, ReloadOutlined } from '@ant-design/icons';
import { Tooltip as AntdTooltip } from 'antd';
import { AuthContext } from "../../context/AuthContext";
const { RangePicker } = DatePicker;

// Simple color palette matching dashboard style - professional and modern
const COLORS = {
  primary: "#64748b", // slate
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#06b6d4",
  purple: "#8b5cf6",
};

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

// Custom Legend
const CustomLegend = ({ payload, isDarkMode }) => (
  <div style={{ display: 'flex', justifyContent: 'center', gap: 24, padding: '12px 0' }}>
    {payload.map((entry, index) => (
      <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          backgroundColor: entry.color,
        }} />
        <span style={{ color: isDarkMode ? '#a0a0a0' : '#666', fontSize: 13, fontWeight: 500 }}>
          {entry.value}
        </span>
      </div>
    ))}
  </div>
);

const TrendsAnalysisTab = forwardRef(({ filterParams }, ref) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);

  // Filter state
  const [attackType, setAttackType] = useState(undefined);
  const [asset, setAsset] = useState(undefined);
  const [trendGrouping, setTrendGrouping] = useState('week');

  // Option state (for dropdowns)
  const [attackTypes, setAttackTypes] = useState([]);
  const [assets, setAssets] = useState([]);

  // Calculate dynamic width for heatmap based on date range
  let heatmapWidth = 500;

  // Fetch dropdown options on mount
  useEffect(() => {
    api.get("/attack-types/")
      .then(res => setAttackTypes(Array.isArray(res.data) ? res.data : res.data.results || []))
      .catch(() => setAttackTypes([]));
    api.get("/asset-names/")
      .then(res => setAssets(Array.isArray(res.data) ? res.data : res.data.results || []))
      .catch(() => setAssets([]));
  }, []);

  // Fetch trends data using useQuery
  const { data: trendsData = { data: [] }, isLoading: isTrendsLoading, error: trendsError, refetch } = useQuery({
    queryKey: [
      "incidents", "trends",
      filterParams, attackType, asset, trendGrouping
    ],
    queryFn: async () => {
      const params = { ...filterParams };
      if (attackType) params.attack_type = attackType;
      if (asset) params.asset = asset;
      params.group_by = trendGrouping;

      Object.keys(params).forEach(key => {
        if (params[key] === null || params[key] === undefined) {
          delete params[key];
        }
      });

      const response = await api.get("/incidents/trends/", { params });
      return response.data;
    },
    keepPreviousData: true,
  });

  // Fetch heatmap data using useQuery
  const { data: heatmapData = { data: [] }, isLoading: isHeatmapLoading, error: heatmapError } = useQuery({
    queryKey: [
      "incidents", "heatmap",
      filterParams, attackType, asset
    ],
    queryFn: async () => {
      const params = { ...filterParams };
      if (attackType) params.attack_type = attackType;
      if (asset) params.asset = asset;

      Object.keys(params).forEach(key => {
        if (params[key] === null || params[key] === undefined) {
          delete params[key];
        }
      });

      const response = await api.get("/incidents/heatmap/", { params });
      return response.data;
    },
    keepPreviousData: true,
  });

  // Fetch repeat offenders
  const { data: repeatOffenders = [], isLoading: isRepeatLoading, error: repeatError } = useQuery({
    queryKey: ["repeat_offenders", filterParams, attackType, asset],
    queryFn: async () => {
      const params = { n: 5, ...filterParams };
      if (attackType) params.attack_type = attackType;
      if (asset) params.asset = asset;

      Object.keys(params).forEach(key => {
        if (params[key] === null || params[key] === undefined) {
          delete params[key];
        }
      });

      const response = await api.get("/incidents/repeat_offenders/", { params });
      return response.data;
    },
    staleTime: 60000,
  });

  // Filter out PENDING_SOC_REVIEW for higher managers
  const filterTrends = arr => (user && ["HIGHER_MANAGER", "SUPER_USER"].includes(user.role))
    ? arr.filter(x => x.status !== "PENDING_SOC_REVIEW")
    : arr;

  const trends = filterTrends(trendsData.data || []).map(row => ({
    date: row.date,
    incidents: row.count
  }));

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
    if (attackType) parts.push(`Attack Type: ${attackType}`);
    if (asset) parts.push(`Asset: ${asset}`);
    parts.push(`Grouping: ${trendGrouping}`);
    return parts.length > 0 ? parts.join(', ') : 'All Time';
  };

  // Export CSV
  const exportCSV = () => {
    let csv = `Analytics and Reports - Trends Analysis\nGenerated: ${new Date().toLocaleDateString()}\nFilters: ${getFilterDescription()}\n\n`;
    csv += 'Date,Case Count\n';
    (trendsData.data || []).forEach(row => {
      csv += `${row.date},${row.count}\n`;
    });
    csv += '\nRepeat Offenders\nAsset,Incidents,Last Incident,Severity\n';
    (repeatOffenders || []).forEach(row => {
      csv += `${row.asset || 'Unknown'},${row.incidents},${row.last_incident},${row.severity}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trends-analysis-${new Date().toISOString().slice(0, 10)}.csv`;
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
        doc.text('Analytics and Reports - Trends Analysis', 14, 16);
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 24);
        doc.text(`Filters: ${getFilterDescription()}`, 14, 30);
        let lastY = 36;
        const trendRows = Array.isArray(trendsData.data) ? trendsData.data.map(row => [row.date, row.count]) : [];
        if (trendRows.length > 0) {
          autoTableModule.default(doc, {
            head: [['Date', 'Case Count']],
            body: trendRows,
            startY: lastY
          });
          lastY = doc.lastAutoTable && typeof doc.lastAutoTable.finalY === 'number'
            ? doc.lastAutoTable.finalY
            : lastY + 18;
        }
        const repeatRows = Array.isArray(repeatOffenders) ? repeatOffenders.map(row => [row.asset, row.incidents, row.last_incident, row.severity]) : [];
        if (repeatRows.length > 0) {
          doc.text('Repeat Offenders', 14, lastY + 12);
          autoTableModule.default(doc, {
            head: [['Asset', 'Incidents', 'Last Incident', 'Severity']],
            body: repeatRows,
            startY: lastY + 18
          });
        }
        doc.save(`trends-analysis-${new Date().toISOString().slice(0, 10)}.pdf`);
      });
    });
  };

  useImperativeHandle(ref, () => ({
    exportCSV,
    exportPDF
  }));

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
        {/* Filter Bar */}
        <Card style={{ ...modernCardStyle, marginBottom: 20 }} styles={{ body: { padding: '16px 20px' } }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <FilterOutlined style={{ color: isDarkMode ? '#666' : '#888' }} />
            <RangePicker
              onChange={(dates) => {
                if (dates && dates.length === 2) {
                  // setDateRange(dates);
                }
              }}
              allowClear
              style={{ minWidth: 220 }}
              placeholder={['Start Date', 'End Date']}
            />
            <Select
              value={attackType}
              onChange={setAttackType}
              allowClear
              placeholder="Attack Type"
              style={{ minWidth: 140 }}
            >
              <Select.Option value="">All Attack Types</Select.Option>
              {(Array.isArray(attackTypes) ? attackTypes : []).map(type => (
                <Select.Option key={type.id || type.name} value={type.name}>{type.name}</Select.Option>
              ))}
            </Select>
            <Select
              value={asset}
              onChange={setAsset}
              allowClear
              placeholder="Asset"
              style={{ minWidth: 140 }}
            >
              <Select.Option value="">All Assets</Select.Option>
              {(Array.isArray(assets) ? assets : []).map(a => (
                <Select.Option key={a.id || a.name} value={a.name}>{a.name}</Select.Option>
              ))}
            </Select>
            <Radio.Group
              value={trendGrouping}
              onChange={e => setTrendGrouping(e.target.value)}
              buttonStyle="solid"
              style={{ display: 'flex' }}
            >
              <Radio.Button value="day">Daily</Radio.Button>
              <Radio.Button value="week">Weekly</Radio.Button>
            </Radio.Group>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                refetch();
              }}
              style={{
                borderRadius: 8,
                fontWeight: 500,
              }}
            >
              Reset
            </Button>
          </div>
        </Card>

        {(isTrendsLoading || isHeatmapLoading) ? (
          <Spin size="large" style={{ display: 'block', textAlign: 'center', margin: 40 }} />
        ) : trendsError || heatmapError ? (
          <Alert type="error" message={trendsError?.message || heatmapError?.message || "Failed to load data"} />
        ) : (
          <Row gutter={[20, 20]} align="top">
            <Col xs={24} md={12}>
              <Card
                style={modernCardStyle}
                styles={{ body: { padding: '20px' } }}
                title={
                  <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: `linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.info} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <LineChartOutlined style={{ color: '#fff', fontSize: 16 }} />
                    </div>
                    Case Trends
                  </span>
                }
                extra={
                  <AntdTooltip title="This chart shows the number of cases reported each week. Use it to spot spikes, drops, or seasonal patterns.">
                    <InfoCircleOutlined style={{ color: isDarkMode ? '#666' : '#999' }} />
                  </AntdTooltip>
                }
              >
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={trends} margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
                    <defs>
                      <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#262626' : '#e8e8e8'} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: isDarkMode ? '#888' : '#666', fontSize: 11 }}
                      tickFormatter={(tick) => {
                        const date = new Date(tick + 'T00:00:00Z');
                        return `${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
                      }}
                      axisLine={{ stroke: isDarkMode ? '#333' : '#e0e0e0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: isDarkMode ? '#888' : '#666', fontSize: 11 }}
                      axisLine={{ stroke: isDarkMode ? '#333' : '#e0e0e0' }}
                      tickLine={false}
                    />
                    <Tooltip
                      content={props => (
                        <CustomRechartsTooltip {...props} isDarkMode={isDarkMode} valueFormatter={v => `${v} incidents`} />
                      )}
                    />
                    <Legend content={props => <CustomLegend {...props} isDarkMode={isDarkMode} />} />
                    <Line
                      type="monotone"
                      dataKey="incidents"
                      name="Incidents"
                      stroke={COLORS.primary}
                      strokeWidth={3}
                      dot={{ fill: COLORS.primary, strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, strokeWidth: 2 }}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                    <Area
                      type="monotone"
                      dataKey="incidents"
                      stroke="none"
                      fill="url(#trendGradient)"
                      fillOpacity={1}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </Col>

            <Col xs={24} md={12} style={{ display: 'flex', alignItems: 'flex-start' }}>
              <Card
                style={{ ...modernCardStyle, width: '100%' }}
                styles={{ body: { padding: '20px' } }}
                title={
                  <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: `linear-gradient(135deg, ${COLORS.success} 0%, ${COLORS.info} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <FireOutlined style={{ color: '#fff', fontSize: 16 }} />
                    </div>
                    Activity Heatmap
                  </span>
                }
                extra={
                  <AntdTooltip title="This heatmap shows the distribution of incidents by day. Darker cells mean more incidents.">
                    <InfoCircleOutlined style={{ color: isDarkMode ? '#666' : '#999' }} />
                  </AntdTooltip>
                }
              >
                <div
                  style={{
                    height: 300,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: heatmapWidth,
                    overflowX: heatmapWidth > 200 ? 'auto' : 'visible',
                    margin: '0 auto',
                  }}
                >
                  <CalendarHeatmap
                    startDate={filterParams.start_date || new Date(new Date().getFullYear(), new Date().getMonth() - 6, 1).toISOString().slice(0, 10)}
                    endDate={filterParams.end_date || new Date().toISOString().slice(0, 10)}
                    values={heatmapData.data}
                    classForValue={value => {
                      if (!value || value.count === 0) return 'color-empty';
                      if (value.count >= 8) return 'color-github-4';
                      if (value.count >= 5) return 'color-github-3';
                      if (value.count >= 2) return 'color-github-2';
                      return 'color-github-1';
                    }}
                    gutterSize={2}
                    tooltipDataAttrs={value => {
                      if (!value || !value.date) return null;
                      return {
                        'data-tooltip-id': 'heatmap-tooltip',
                        'data-tooltip-content': `${value.count} incident${value.count === 1 ? '' : 's'} on ${value.date} (UTC)`
                      };
                    }}
                    showWeekdayLabels={true}
                  />
                  <ReactTooltip id="heatmap-tooltip" effect="solid" />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 12, gap: 6, fontSize: 12 }}>
                    <span style={{ color: isDarkMode ? '#888' : '#666' }}>Less</span>
                    <span style={{ width: 14, height: 14, display: 'inline-block', borderRadius: 3, margin: '0 2px', border: isDarkMode ? '1px solid #333' : '1px solid #d0d0d0', background: isDarkMode ? '#1a1a1a' : '#ebedf0' }} />
                    <span style={{ width: 14, height: 14, display: 'inline-block', borderRadius: 3, margin: '0 2px', background: isDarkMode ? '#0e4429' : '#9be9a8' }} />
                    <span style={{ width: 14, height: 14, display: 'inline-block', borderRadius: 3, margin: '0 2px', background: isDarkMode ? '#006d32' : '#40c463' }} />
                    <span style={{ width: 14, height: 14, display: 'inline-block', borderRadius: 3, margin: '0 2px', background: isDarkMode ? '#26a641' : '#30a14e' }} />
                    <span style={{ width: 14, height: 14, display: 'inline-block', borderRadius: 3, margin: '0 2px', background: isDarkMode ? '#39d353' : '#216e39' }} />
                    <span style={{ color: isDarkMode ? '#888' : '#666' }}>More</span>
                  </div>
                  <style>{`
                    .react-calendar-heatmap text { font-size: 10px !important; fill: ${isDarkMode ? '#666' : '#888'}; }
                    .react-calendar-heatmap .react-calendar-heatmap-week > rect {
                      rx: 2;
                      width: 11px;
                      height: 11px;
                      stroke: none;
                    }
                    ${isDarkMode ? `
                      .react-calendar-heatmap .color-empty { fill: #1a1a1a !important; }
                      .react-calendar-heatmap .color-github-1 { fill: #0e4429 !important; }
                      .react-calendar-heatmap .color-github-2 { fill: #006d32 !important; }
                      .react-calendar-heatmap .color-github-3 { fill: #26a641 !important; }
                      .react-calendar-heatmap .color-github-4 { fill: #39d353 !important; }
                    ` : `
                      .react-calendar-heatmap .color-empty { fill: #ebedf0 !important; }
                      .react-calendar-heatmap .color-github-1 { fill: #9be9a8 !important; }
                      .react-calendar-heatmap .color-github-2 { fill: #40c463 !important; }
                      .react-calendar-heatmap .color-github-3 { fill: #30a14e !important; }
                      .react-calendar-heatmap .color-github-4 { fill: #216e39 !important; }
                    `}
                  `}</style>
                </div>
              </Card>
            </Col>
          </Row>
        )}

        {/* Repeat Offenders Table */}
        <div style={{ marginTop: 24 }}>
          <Card
            style={modernCardStyle}
            styles={{ body: { padding: '20px' } }}
            title={
              <span style={{ color: isDarkMode ? '#e0e0e0' : '#111', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: `linear-gradient(135deg, ${COLORS.warning} 0%, ${COLORS.danger} 100%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <WarningOutlined style={{ color: '#fff', fontSize: 16 }} />
                </div>
                Repeat Offenders
              </span>
            }
            extra={
              <span style={{ color: isDarkMode ? '#666' : '#888', fontSize: 12 }}>
                Assets with recurring incidents
              </span>
            }
          >
            {isRepeatLoading ? (
              <Spin size="large" style={{ display: 'block', textAlign: 'center', margin: 20 }} />
            ) : repeatError ? (
              <Alert type="error" message={repeatError.message || "Failed to load repeat offenders"} />
            ) : (
              <Table
                dataSource={repeatOffenders}
                rowKey={row => row.asset + row.last_incident}
                pagination={false}
                size="small"
                columns={[
                  {
                    title: "Asset",
                    dataIndex: "asset",
                    key: "asset",
                    render: text => (
                      <span style={{ fontWeight: 600 }}>
                        {text || 'Unknown'}
                      </span>
                    )
                  },
                  {
                    title: "Incidents",
                    dataIndex: "incidents",
                    key: "incidents",
                    align: "center",
                    render: text => (
                      <Badge
                        count={text}
                        style={{
                          backgroundColor: COLORS.primary,
                          fontWeight: 600,
                        }}
                      />
                    )
                  },
                  {
                    title: "Last Incident",
                    dataIndex: "last_incident",
                    key: "last_incident",
                    align: "center",
                  },
                  {
                    title: "Severity",
                    dataIndex: "severity",
                    key: "severity",
                    align: "center",
                    render: sev => {
                      let color, textColor;
                      switch ((sev || "").toUpperCase()) {
                        case "CRITICAL":
                          color = COLORS.danger;
                          textColor = "#fff";
                          break;
                        case "HIGH":
                          color = COLORS.warning;
                          textColor = "#fff";
                          break;
                        case "MEDIUM":
                          color = "#fbbf24";
                          textColor = "#222";
                          break;
                        case "LOW":
                          color = COLORS.success;
                          textColor = "#fff";
                          break;
                        default:
                          color = isDarkMode ? "#404040" : "#d0d0d0";
                          textColor = isDarkMode ? "#fff" : "#333";
                      }
                      return (
                        <span style={{
                          display: 'inline-block',
                          padding: '4px 14px',
                          borderRadius: 6,
                          fontWeight: 600,
                          fontSize: 11,
                          textTransform: 'uppercase',
                          backgroundColor: color,
                          color: textColor,
                        }}>
                          {sev}
                        </span>
                      );
                    }
                  },
                ]}
              />
            )}
          </Card>
        </div>
      </div>
    </ConfigProvider>
  );
});

export default TrendsAnalysisTab;
