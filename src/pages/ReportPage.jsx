import React, { useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';

import { Box, Card } from '@mui/material';
import { useSidebar } from '../context/SidebarContext';
import { useTheme } from '../context/ThemeContext';

const REPORT_TYPES = [
  { label: 'Summary Report', value: 'summary' },
  { label: 'Detailed Report', value: 'detailed' },
  { label: 'Performance Report', value: 'performance' },
  { label: 'SLA Report', value: 'sla' },
];

const DATE_RANGES = [
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'This Quarter', value: 'quarter' },
  { label: 'This Year', value: 'year' },
];

const MOCK_REPORTS = [
  {
    id: 1,
    title: 'Monthly Summary - November 2024',
    type: 'summary',
    generatedOn: 'Nov 30, 2024',
  },
  {
    id: 2,
    title: 'Performance Report - Q4 2024',
    type: 'performance',
    generatedOn: 'Nov 28, 2024',
  },
  {
    id: 3,
    title: 'SLA Compliance Report - October 2024',
    type: 'sla',
    generatedOn: 'Nov 1, 2024',
  },
];

function ReportPreviewModal({ open, onClose, report }) {
  if (!open || !report) return null;
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.25)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div style={{ background: '#fff', borderRadius: 12, width: 480, maxWidth: '90vw', boxShadow: '0 4px 32px rgba(0,0,0,0.18)', padding: 32, position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>&times;</button>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 8 }}>{report.title}</h2>
        <div style={{ color: '#6b7280', fontSize: 14, marginBottom: 18 }}>Generated on {report.generatedOn}</div>
        <div style={{ marginBottom: 18 }}>
          <strong>Type:</strong> {REPORT_TYPES.find(rt => rt.value === report.type)?.label || report.type}
        </div>
        <div style={{ background: '#f3f4f6', borderRadius: 8, padding: 18, minHeight: 120, color: '#374151' }}>
          {/* Mock content for preview */}
          <p>This is a <b>{REPORT_TYPES.find(rt => rt.value === report.type)?.label}</b> preview for <b>{report.generatedOn}</b>.</p>
          <ul style={{ margin: '12px 0 0 18px', color: '#4b5563', fontSize: 15 }}>
            <li>Key metrics and summary for management</li>
            <li>Trends, compliance, and performance highlights</li>
            <li>Download for full details and export</li>
          </ul>
        </div>
        <button onClick={onClose} style={{ marginTop: 24, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '0.6rem 1.5rem', fontWeight: 600, fontSize: 15, cursor: 'pointer' }}>Close</button>
      </div>
    </div>
  );
}

export default function ReportPage() {
  const [reportType, setReportType] = useState(REPORT_TYPES[1].value); // Default: Detailed
  const [dateRange, setDateRange] = useState(DATE_RANGES[1].value); // Default: Last 30 days
  const [reports, setReports] = useState(MOCK_REPORTS);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const { collapsed } = useSidebar();
  const { isDarkMode } = useTheme();
  const sidebarWidth = collapsed ? 80 : 280;

  const handleGenerate = () => {
    // Mock logic: Add a new report to the list
    const typeObj = REPORT_TYPES.find(r => r.value === reportType);
    const now = new Date();
    const newReport = {
      id: reports.length + 1,
      title: `${typeObj.label} - ${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`,
      type: reportType,
      generatedOn: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
    setReports([newReport, ...reports]);
  };

  const handlePreview = (report) => {
    setSelectedReport(report);
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    setSelectedReport(null);
  };

  return (
    <Box sx={{
      display: 'flex',
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      background: isDarkMode ? '#181c24' : '#f4f6fa'
    }}>
      <Sidebar />
      <Box sx={{
        flexGrow: 1,
        marginLeft: collapsed ? '80px' : '280px',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'auto',
        background: isDarkMode ? '#181c24' : '#f4f6fa',
        paddingTop: '88px',
        transition: 'margin-left 0.3s'
      }}>
        <Header />
        <Card
          style={{
            width: `calc(100vw - ${sidebarWidth + 64}px)`, // 64px for padding
            borderRadius: 16,
            boxShadow: isDarkMode
              ? '0 4px 24px rgba(0,0,0,0.4)'
              : '0 4px 24px rgba(0,0,0,0.08)',
            background: isDarkMode ? '#23272f' : '#fff',
            margin: '0 auto',
            maxWidth: '1920px',
            minWidth: 0,
            minHeight: 'calc(100vh - 180px)',
            padding: 0,
            position: 'relative',
          }}
        >
          <div style={{ padding: '2rem 2rem 1rem 2rem', minHeight: '100%' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 4 }}>Reports & Export</h1>
            <p style={{ color: '#6b7280', marginBottom: '2rem', fontSize: 16 }}>
              Generate detailed reports and export data for analysis.
            </p>
            <div style={{ background: isDarkMode ? '#23272f' : '#fff', borderRadius: 12, padding: '2rem', marginBottom: '2rem', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 24 }}>Generate Report</h2>
              <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <label style={{ fontWeight: 500, marginBottom: 6, display: 'block' }}>Report Type</label>
                  <select
                    value={reportType}
                    onChange={e => setReportType(e.target.value)}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db' }}
                  >
                    {REPORT_TYPES.map(rt => (
                      <option key={rt.value} value={rt.value}>{rt.label}</option>
                    ))}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <label style={{ fontWeight: 500, marginBottom: 6, display: 'block' }}>Date Range</label>
                  <select
                    value={dateRange}
                    onChange={e => setDateRange(e.target.value)}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #d1d5db' }}
                  >
                    {DATE_RANGES.map(dr => (
                      <option key={dr.value} value={dr.value}>{dr.label}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleGenerate}
                  style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '0.75rem 2rem', fontWeight: 600, fontSize: 16, cursor: 'pointer', marginTop: 24 }}
                >
                  <span role="img" aria-label="generate" style={{ marginRight: 8 }}>📄</span> Generate Report
                </button>
              </div>
            </div>
            <div style={{ background: isDarkMode ? '#23272f' : '#fff', borderRadius: 12, padding: '2rem', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 24 }}>Available Reports</h2>
              {reports.length === 0 ? (
                <p style={{ color: '#6b7280' }}>No reports available.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {reports.map(report => (
                    <div key={report.id} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{report.title}</div>
                        <div style={{ color: '#6b7280', fontSize: 14 }}>Generated on {report.generatedOn}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 12 }}>
                        <button
                          style={{ background: '#f3f4f6', border: 'none', borderRadius: 6, padding: '0.5rem 1.2rem', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                          onClick={() => handlePreview(report)}
                        >
                          <span role="img" aria-label="preview" style={{ marginRight: 6 }}>👁️</span> Preview
                        </button>
                        <button style={{ background: '#f3f4f6', border: 'none', borderRadius: 6, padding: '0.5rem 1.2rem', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                          <span role="img" aria-label="download" style={{ marginRight: 6 }}>⬇️</span> Download
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <ReportPreviewModal open={previewOpen} onClose={handleClosePreview} report={selectedReport} />
        </Card>
        <Footer />
      </Box>
    </Box>
  );
} 