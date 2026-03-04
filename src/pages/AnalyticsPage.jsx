import React, { useState, useRef } from "react";
import { Tabs, Card, DatePicker, Select, Button, Space, ConfigProvider, theme, Tag } from "antd";
import { Box } from '@mui/material';
import { useTheme } from "../context/ThemeContext";
import { useSidebar } from '../context/SidebarContext';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';

import OverviewTab from "../components/analytics/OverviewTab";
import TrendsAnalysisTab from "../components/analytics/TrendsAnalysisTab";
import PerformanceSlaTab from "../components/analytics/PerformanceSlaTab";
import AnalystWorkloadTab from "../components/analytics/AnalystWorkloadTab";
import { DownloadOutlined, FilePdfOutlined, CalendarOutlined, FilterOutlined, BarChartOutlined, DashboardOutlined, LineChartOutlined, TeamOutlined } from '@ant-design/icons';

const { TabPane } = Tabs;
const { RangePicker } = DatePicker;

const dateRangeOptions = [
  { value: "all_time", label: "All Time" },
  { value: "last_week", label: "Last Week" },
  { value: "last_month", label: "Last Month" },
  { value: "last_3_months", label: "Last 3 Months" },
  { value: "last_6_months", label: "Last 6 Months" },
  { value: "last_year", label: "Last Year" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 10 }, (_, i) => {
  const year = currentYear - i;
  return { value: year.toString(), label: year.toString() };
});

const severityOptions = [
  { value: "all", label: "All Severity" },
  { value: "CRITICAL", label: "Critical" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
];

const AnalyticsPage = () => {
  const { isDarkMode } = useTheme();
  const { collapsed } = useSidebar();
  const sidebarWidth = collapsed ? 80 : 280;

  // Filter state
  const [filterType, setFilterType] = useState("range"); // 'range', 'year', 'custom'
  const [dateRange, setDateRange] = useState("all_time");
  const [selectedYear, setSelectedYear] = useState(null);
  const [customDateRange, setCustomDateRange] = useState(null);
  const [severity, setSeverity] = useState("all");
  const [activeTab, setActiveTab] = useState("overview");

  // Generate filter parameters for API calls
  const getFilterParams = () => {
    const params = { severity: severity === 'all' ? null : severity };

    if (filterType === 'range' && dateRange !== 'custom') {
      params.date_range = dateRange;
    } else if (filterType === 'year' && selectedYear) {
      params.year = selectedYear;
    } else if (filterType === 'custom' && customDateRange && customDateRange.length === 2) {
      params.start_date = customDateRange[0].format('YYYY-MM-DD');
      params.end_date = customDateRange[1].format('YYYY-MM-DD');
    }

    return params;
  };

  // Refs for export handlers
  const overviewRef = useRef();
  const trendsRef = useRef();
  const performanceRef = useRef();
  const workloadRef = useRef();

  // Export handlers
  const handleExportCSV = () => {
    if (activeTab === "overview" && overviewRef.current?.exportCSV) overviewRef.current.exportCSV();
    if (activeTab === "trends" && trendsRef.current?.exportCSV) trendsRef.current.exportCSV();
    if (activeTab === "performance" && performanceRef.current?.exportCSV) performanceRef.current.exportCSV();
    if (activeTab === "workload" && workloadRef.current?.exportCSV) workloadRef.current.exportCSV();
  };
  const handleExportPDF = () => {
    if (activeTab === "overview" && overviewRef.current?.exportPDF) overviewRef.current.exportPDF();
    if (activeTab === "trends" && trendsRef.current?.exportPDF) trendsRef.current.exportPDF();
    if (activeTab === "performance" && performanceRef.current?.exportPDF) performanceRef.current.exportPDF();
    if (activeTab === "workload" && workloadRef.current?.exportPDF) workloadRef.current.exportPDF();
  };

  // Get active filter description
  const getActiveFilterTag = () => {
    if (filterType === 'range' && dateRange !== 'all_time') {
      return dateRangeOptions.find(o => o.value === dateRange)?.label;
    } else if (filterType === 'year' && selectedYear) {
      return `Year ${selectedYear}`;
    } else if (filterType === 'custom' && customDateRange) {
      return `${customDateRange[0]?.format('MMM D')} - ${customDateRange[1]?.format('MMM D')}`;
    }
    return null;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        backgroundColor: isDarkMode ? '#0a0a0a' : '#f0f2f5',
        color: isDarkMode ? '#ffffff' : '#000000',
        width: '100vw',
        overflowX: 'hidden',
      }}
    >
      <Sidebar />
      <Box
        sx={{
          flexGrow: 1,
          backgroundColor: isDarkMode ? '#0a0a0a' : '#f0f2f5',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          padding: '16px',
          paddingTop: '98px',
          marginLeft: collapsed ? '80px' : '280px',
          width: `calc(100vw - ${sidebarWidth}px)`
        }}
      >
        <Header />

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
          {/* Header Section - matching dashboard style */}
          <div style={{
            backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
            borderRadius: 10,
            padding: '20px 24px',
            marginBottom: 16,
            boxShadow: isDarkMode
              ? '0 4px 12px rgba(0,0,0,0.15)'
              : '0 2px 8px rgba(0,0,0,0.03)',
            border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : 'none',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                  <div style={{
                    background: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.03)',
                    borderRadius: 10,
                    width: 38,
                    height: 38,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <BarChartOutlined style={{ fontSize: 18, color: isDarkMode ? '#fff' : '#555' }} />
                  </div>
                  <h1 style={{
                    fontWeight: 600,
                    fontSize: 20,
                    margin: 0,
                    color: isDarkMode ? '#e0e0e0' : '#333',
                    letterSpacing: '-0.5px',
                  }}>
                    Analytics & Reports
                  </h1>
                </div>
                <div style={{
                  fontSize: 13,
                  color: isDarkMode ? 'rgba(255,255,255,0.65)' : '#666',
                  marginLeft: 52,
                }}>
                  Comprehensive incident analytics and performance insights
                </div>
              </div>

              {/* Active Filter Tags */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {getActiveFilterTag() && (
                  <Tag style={{
                    background: isDarkMode ? 'rgba(255,255,255,0.08)' : '#f0f0f0',
                    border: 'none',
                    color: isDarkMode ? '#d0d0d0' : '#666',
                    borderRadius: 6,
                    padding: '4px 12px',
                    fontSize: 13,
                  }}>
                    <CalendarOutlined style={{ marginRight: 6 }} />
                    {getActiveFilterTag()}
                  </Tag>
                )}
                {severity !== 'all' && (
                  <Tag style={{
                    background: isDarkMode ? 'rgba(255,255,255,0.08)' : '#f0f0f0',
                    border: 'none',
                    color: isDarkMode ? '#d0d0d0' : '#666',
                    borderRadius: 6,
                    padding: '4px 12px',
                    fontSize: 13,
                  }}>
                    {severity}
                  </Tag>
                )}
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <Card
            style={{
              borderRadius: 16,
              boxShadow: isDarkMode
                ? "0 4px 20px rgba(0,0,0,0.3)"
                : "0 4px 20px rgba(0,0,0,0.06)",
              background: isDarkMode ? "#141414" : "#fff",
              border: isDarkMode ? '1px solid #262626' : 'none',
              marginBottom: 20,
            }}
            bodyStyle={{ padding: '16px 24px' }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
            }} id="tour-analytics-filters">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <FilterOutlined style={{ color: isDarkMode ? '#888' : '#666', fontSize: 16 }} />
                <Space.Compact>
                  <Select
                    value={filterType}
                    onChange={(value) => {
                      setFilterType(value);
                      if (value === 'range') {
                        setDateRange('all_time');
                      } else if (value === 'year') {
                        setSelectedYear(currentYear.toString());
                      } else if (value === 'custom') {
                        setCustomDateRange(null);
                      }
                    }}
                    style={{ minWidth: 100 }}
                    options={[
                      { value: 'range', label: 'Range' },
                      { value: 'year', label: 'Year' },
                      { value: 'custom', label: 'Custom' },
                    ]}
                  />
                  {filterType === 'range' && (
                    <Select
                      value={dateRange}
                      onChange={setDateRange}
                      style={{ minWidth: 140 }}
                      options={dateRangeOptions.filter(opt => opt.value !== 'custom')}
                    />
                  )}
                  {filterType === 'year' && (
                    <Select
                      value={selectedYear}
                      onChange={setSelectedYear}
                      style={{ minWidth: 100 }}
                      options={yearOptions}
                      placeholder="Select Year"
                    />
                  )}
                  {filterType === 'custom' && (
                    <RangePicker
                      value={customDateRange}
                      onChange={setCustomDateRange}
                      style={{ minWidth: 240 }}
                      format="YYYY-MM-DD"
                      placeholder={['Start Date', 'End Date']}
                    />
                  )}
                </Space.Compact>
                <Select
                  value={severity}
                  onChange={setSeverity}
                  style={{ minWidth: 140 }}
                  options={severityOptions}
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button
                  icon={<FilePdfOutlined />}
                  type="default"
                  style={{
                    borderRadius: 8,
                    fontWeight: 500,
                  }}
                  onClick={handleExportPDF}
                >
                  Export PDF
                </Button>
                <Button
                  icon={<DownloadOutlined />}
                  type="primary"
                  style={{
                    borderRadius: 8,
                    fontWeight: 500,
                    background: isDarkMode ? '#177ddc' : '#1890ff',
                    borderColor: isDarkMode ? '#177ddc' : '#1890ff',
                  }}
                  onClick={handleExportCSV}
                >
                  Export CSV
                </Button>
              </div>
            </div>
          </Card>

          {/* Tabs Section */}
          <Card
            style={{
              borderRadius: 20,
              boxShadow: isDarkMode
                ? "0 4px 24px rgba(0,0,0,0.3)"
                : "0 4px 24px rgba(0,0,0,0.06)",
              background: isDarkMode ? "#141414" : "#fff",
              border: isDarkMode ? '1px solid #262626' : 'none',
              overflow: 'hidden',
            }}
            bodyStyle={{ padding: 0 }}
          >
            <div style={{ padding: '0 0 0 0' }} id="tour-analytics-tabs">
              <Tabs
                defaultActiveKey="overview"
                type="card"
                className="analytics-tabs"
                onChange={setActiveTab}
                activeKey={activeTab}
                style={{ marginBottom: 0 }}
              >
                <TabPane
                  tab={
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <DashboardOutlined />
                      Overview
                    </span>
                  }
                  key="overview"
                >
                  <OverviewTab ref={overviewRef} filterParams={getFilterParams()} activeTab={activeTab} />
                </TabPane>
                <TabPane
                  tab={
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <LineChartOutlined />
                      Trends
                    </span>
                  }
                  key="trends"
                >
                  <TrendsAnalysisTab ref={trendsRef} filterParams={getFilterParams()} activeTab={activeTab} />
                </TabPane>
                <TabPane
                  tab={
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <BarChartOutlined />
                      Performance
                    </span>
                  }
                  key="performance"
                >
                  <PerformanceSlaTab ref={performanceRef} filterParams={getFilterParams()} activeTab={activeTab} />
                </TabPane>
                <TabPane
                  tab={
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <TeamOutlined />
                      Workload
                    </span>
                  }
                  key="workload"
                >
                  <AnalystWorkloadTab ref={workloadRef} filterParams={getFilterParams()} activeTab={activeTab} />
                </TabPane>
              </Tabs>
            </div>
            <style>{`
              .analytics-tabs .ant-tabs-nav {
                margin-bottom: 0 !important;
                background: ${isDarkMode ? '#1a1a1a' : '#f5f5f5'};
                padding: 8px 8px 0 8px;
                border-radius: 20px 20px 0 0;
              }
              .analytics-tabs .ant-tabs-nav-list {
                display: flex !important;
                width: 100%;
                gap: 4px;
              }
              .analytics-tabs .ant-tabs-tab {
                flex: 1 1 0%;
                justify-content: center;
                text-align: center;
                margin: 0 !important;
                background: transparent;
                color: ${isDarkMode ? '#888' : '#888'};
                font-weight: 500;
                border-radius: 12px 12px 0 0;
                border: none !important;
                transition: all 0.25s ease;
                padding: 12px 16px;
              }
              .analytics-tabs .ant-tabs-tab:hover {
                color: ${isDarkMode ? '#d0d0d0' : '#333'} !important;
                background: ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)'};
              }
              .analytics-tabs .ant-tabs-tab-active {
                background: ${isDarkMode ? '#141414' : '#fff'};
                color: ${isDarkMode ? '#fff' : '#1890ff'} !important;
                font-weight: 600;
                box-shadow: ${isDarkMode
                ? '0 -4px 12px rgba(0,0,0,0.3)'
                : '0 -4px 12px rgba(0,0,0,0.06)'};
                z-index: 2;
              }
              .analytics-tabs .ant-tabs-tab-active .ant-tabs-tab-btn {
                color: ${isDarkMode ? '#fff' : '#1890ff'} !important;
              }
              .analytics-tabs .ant-tabs-ink-bar {
                display: none !important;
              }
              .analytics-tabs .ant-tabs-content {
                padding: 0;
              }
              .analytics-tabs .ant-tabs-tabpane {
                padding: 0;
              }
            `}</style>
          </Card>
        </ConfigProvider>
        <Footer />
      </Box>
    </Box>
  );
};

export default AnalyticsPage;
