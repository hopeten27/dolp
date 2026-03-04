import React from 'react';
import { Card, Table, Avatar, ConfigProvider, theme } from 'antd';
import '../../styles/dashboard.css'

const RecentIncidentsTable = ({ filteredTableData, isDarkMode }) => {
  const columns = [
    { 
      title: "ID", 
      dataIndex: "id", 
      key: "id",
      render: (id, record) => record.incident_id || `INC-${String(id).padStart(8, "0")}`
    },
    { 
      title: "Date", 
      dataIndex: "date", 
      key: "date",
      render: (date) => date || "N/A"
    },
    { title: "Type", dataIndex: "type", key: "type" },
    {
      title: "Severity",
      dataIndex: "severity",
      key: "severity",
      render: (severity) => {
        return <span>{severity}</span>;
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const statusMapping = {
          PENDING_SOC_REVIEW: 'Open',
          PENDING_ADMIN_REVIEW: 'Pending Admin Review',
          ADMIN_APPROVED: 'Admin Approved',
          ASSIGNED: 'Assigned',
          IN_PROGRESS: 'In Progress',
          REPORT_SUBMITTED: 'Report Submitted',
          COMPLETED: 'Completed',
          REJECTED: 'Rejected',
          ATTEMPT: 'Attempt',
        };
        const displayStatus = statusMapping[status] || status;
        return <span>{displayStatus}</span>;
      },
    },
    {
      title: 'Created By',
      dataIndex: 'created_by',
      key: 'created_by',
      render: (createdBy) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Avatar
            src={createdBy?.photo || 'https://via.placeholder.com/32'}
            size={32}
            style={{ marginRight: '4px' }}
            onError={() => {
              // Fallback to placeholder if image fails to load
              return true; // Returning true tells Ant Design to use the fallback
            }}
          />
          <span>{createdBy?.username || 'Unknown'}</span>
        </div>
      ),
    },
  ];

  return (
    <Card
      title={
        <span style={{ fontSize: "18px", fontWeight: "600", color: isDarkMode ? '#ffffff' : '#1F2937' }}>
          Recent Incidents
        </span>
      }
      style={{
        backgroundColor: isDarkMode ? '#1a1a1a' : "#ffffff",
        borderRadius: "12px",
        boxShadow: isDarkMode ? '0 4px 15px rgba(0, 0, 0, 0.3)' : "0 4px 12px rgba(0, 0, 0, 0.05)",
        marginTop: "16px",
        border: isDarkMode ? '1px solid #303030' : 'none',
      }}
      bodyStyle={{
        padding: '12px',
      }}
    >
      <ConfigProvider
        theme={{
          algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
          token: {
            colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
            colorText: isDarkMode ? '#d0d0d0' : '#000000',
            colorBorderSecondary: isDarkMode ? '#303030' : '#f0f0f0',
            colorFillAlter: isDarkMode ? '#2a2a2a' : '#fafafa',
            colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
          },
          components: {
            Table: {
              colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
              headerBg: isDarkMode ? '#2a2a2a' : '#fafafa',
              headerColor: isDarkMode ? '#e0e0e0' : 'rgba(0, 0, 0, 0.88)',
              rowHoverBg: isDarkMode ? '#2c2c2c' : '#f5f5f5',
              borderColor: isDarkMode ? '#303030' : '#f0f0f0',
            },
            Card: {
              colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
            },
          },
        }}
      >
        <Table
          columns={columns}
          dataSource={filteredTableData.map((item, index) => ({
            ...item,
            key: index,
          }))}
          pagination={{ 
            pageSize: 5,
            showSizeChanger: false,
            size: 'small',
            style: {
              color: isDarkMode ? '#d0d0d0' : '#000000',
            }
          }}
          size="middle"
          style={{
            backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
            color: isDarkMode ? '#d0d0d0' : '#000000',
          }}
          className={isDarkMode ? 'dark-mode-table' : ''}
        />
      </ConfigProvider>
    </Card>
  );
};

export default RecentIncidentsTable;