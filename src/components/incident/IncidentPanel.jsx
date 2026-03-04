import React, { useState, useEffect, useContext } from 'react';
import { Button, Input, Space, Typography, ConfigProvider, Tabs, Dropdown } from 'antd';
import { SearchOutlined, PlusOutlined, DownOutlined, GlobalOutlined, FileSearchOutlined } from '@ant-design/icons';
import IncidentTable from './IncidentTable';
import AddIncidentModal from '../modals/AddIncidentModal';
import EditIncidentModal from '../modals/EditIncidentModal';
import ViewIncidentModal from '../modals/ViewIncidentModal';
import { fetchIncidents } from '../../services/incidentUtils';
import { useTheme } from '../../context/ThemeContext';
import '../../styles/IncidentPanel.css';
import { AuthContext } from '../../context/AuthContext';
import { useIncidentPanelBadge } from '../../context/IncidentPanelBadgeContext';
import api from '../../api';

const { Title } = Typography;

const IncidentPanel = () => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isViewModalVisible, setIsViewModalVisible] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [viewingIncident, setViewingIncident] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [defacementMode, setDefacementMode] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 9,
    total: 0,
  });
  const [activeTab, setActiveTab] = useState('new');
  const [tabCounts, setTabCounts] = useState({});
  const { refetchBadgeCount } = useIncidentPanelBadge();

  useEffect(() => {
    // Disabled - not using panel-mark-seen endpoint
    // api.post('/incidents/panel-mark-seen/').then(() => {
    //   refetchBadgeCount();
    // });
    refetchBadgeCount();
    // Fetch counts for all tabs
    fetchAllTabCounts();
  }, []);

  const fetchAllTabCounts = async () => {
    if (!user) return;
    const tabs = getTabConfig(user.role);

    for (const tab of tabs) {
      try {
        const params = {
          page: 1,
          page_size: 1,
          role: user.role,
          ...tab.params
        };
        const response = await api.get('/incidents/', { params });
        setTabCounts(prev => ({
          ...prev,
          [tab.key]: response.data.count || 0
        }));
      } catch (error) {
        console.error(`Error fetching count for tab ${tab.key}:`, error);
      }
    }
  };

  // Get tab configuration based on user role
  const getTabConfig = (role) => {
    const configs = {
      SOC_ANALYST: [
        { key: 'new', label: 'New Incidents', params: { rejected_by_analyst: 'false', rejected_by_socadmin: 'false', last_rejected_by_role: 'none' } },
        { key: 'rejected_by_soc_admin', label: 'Rejected by SOC Admin', params: { rejected_by_socadmin: 'true', rejected_by_analyst: 'false' } },
        { key: 'rejected_by_ir_analyst', label: 'Rejected by IR Analyst', params: { rejected_by_analyst: 'true' } }
      ],
      SOC_ADMIN: [
        { key: 'new', label: 'New Incidents', params: { rejected_by_analyst: 'false', rejected_by_socadmin: 'false', last_rejected_by_role: 'none' } },
        { key: 'rejected', label: 'Rejected - Needs Review', params: { rejected_by_role: 'iradmin' } },
        { key: 'returned', label: 'Returned from SOC Analyst', params: { rejected_by_analyst: 'true', rejected_by_socadmin: 'true', last_rejected_by_role: 'none' } }
      ],
      IR_ADMIN: [
        { key: 'new', label: 'New Incidents', params: { rejected_by_analyst: 'false', last_rejected_by_role: 'none' } },
        { key: 'rejected', label: 'Rejected - Needs Review', params: { rejected_by_role: 'iranalyst', to_be_closed: 'false' } },
        { key: 'returned', label: 'Returned from SOC Admin', params: { rejected_by_analyst: 'true', last_rejected_by_role: 'none' } },
        { key: 'to_be_closed', label: 'Rejected - Requested to be Closed', params: { to_be_closed: 'true' } }
      ],
      IR_ANALYST: [
        { key: 'new', label: 'New Incidents', params: { rejected_by_analyst: 'false', last_rejected_by_role: 'none' } },
        { key: 'returned', label: 'Returned from IR Admin', params: { rejected_by_analyst: 'true', last_rejected_by_role: 'none' } }
      ]
    };
    return configs[role] || [];
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setLoading(true);
      try {
        // Get tab-specific parameters
        const tabConfig = getTabConfig(user.role).find(tab => tab.key === activeTab);
        const tabParams = tabConfig ? tabConfig.params : {};

        // Set global variables for tab count update
        window.currentActiveTab = activeTab;
        window.setTabCounts = setTabCounts;

        // Handle to_be_closed filter
        if (tabParams.to_be_closed) {
          tabParams.to_be_closed = tabParams.to_be_closed === 'true';
        }

        await fetchIncidents({
          pagination: pagination,
          userRole: user?.role,
          setIncidents: setIncidents,
          setPagination: setPagination,
          setLoading: () => { },
          searchQuery: searchQuery,
          tabParams: tabParams, // Pass tab parameters
        }, user);
      } catch (error) {
        console.error('Error fetching incidents:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, activeTab, pagination.current, pagination.pageSize, searchQuery]);

  useEffect(() => {
    const handleIncidentStatusChange = () => {
      handleRefresh();
    };
    window.addEventListener('incidentStatusChanged', handleIncidentStatusChange);
    return () => {
      window.removeEventListener('incidentStatusChanged', handleIncidentStatusChange);
    };
  }, []);

  const handleRefresh = () => {
    // Get tab-specific parameters
    const tabConfig = getTabConfig(user?.role).find(tab => tab.key === activeTab);
    const tabParams = tabConfig ? tabConfig.params : {};
    console.log('handleRefresh activeTab:', activeTab, 'tabParams:', tabParams);

    fetchIncidents({
      pagination: pagination,
      userRole: user?.role,
      setIncidents: setIncidents,
      setPagination: setPagination,
      setLoading,
      searchQuery: searchQuery,
      tabParams: tabParams,
    }, user);
  };

  const handleSearch = (value) => {
    setSearchQuery(value);
    setPagination((prev) => ({ ...prev, current: 1 })); // Reset to first page on search
  };

  return (
    <div
      className={`incident-panel ${isDarkMode ? 'dark-mode' : ''}`}
      style={{
        padding: '24px',
        background: isDarkMode ? '#121212' : '#f8f9fc',
        color: isDarkMode ? '#d0d0d0' : '#1a237e',
      }}
      data-theme={isDarkMode ? 'dark' : 'light'}
    >
      <div
        className={`incident-panel-header ${isDarkMode ? 'dark-mode' : ''}`}
        style={{
          background: isDarkMode ? '#1a1a1a' : '#ffffff',
          borderRadius: '12px',
          boxShadow: isDarkMode ? '0 4px 15px rgba(0, 0, 0, 0.3)' : '0 2px 12px rgba(0, 0, 0, 0.06)',
          border: isDarkMode ? '1px solid #303030' : '1px solid #eef0f7',
          padding: '24px',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <FileSearchOutlined style={{ fontSize: '22px', color: '#8c8c8c' }} />
          <Title level={2} style={{ color: isDarkMode ? '#d9d9d9' : '#595959', margin: 0, fontWeight: 500, fontSize: '24px', letterSpacing: '-0.02em' }}>
            Incident Panel
          </Title>
        </div>
        <Space>
          <Input
            placeholder="Search incidents..."
            prefix={<SearchOutlined />}
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              width: 200,
              backgroundColor: isDarkMode ? '#2a2a2a' : '#ffffff',
              color: isDarkMode ? '#d0d0d0' : '#1a237e',
              border: isDarkMode ? '1px solid #3a3a3a' : '1px solid #eef0f7',
              borderRadius: '6px',
            }}
            id="tour-incident-search"
          />
          {(user?.role === 'SOC_ANALYST' || user?.role === 'IR_ADMIN') && (
            <Space>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setDefacementMode(false);
                  setIsAddModalVisible(true);
                }}
                style={{
                  backgroundColor: isDarkMode ? '#5a9cf3' : '#4a90e2',
                  borderColor: isDarkMode ? '#5a9cf3' : '#4a90e2',
                  borderRadius: '8px',
                  transition: 'all 0.2s ease',
                }}
                id="tour-incident-create"
              >
                Create Case
              </Button>
              {user?.role === 'SOC_ANALYST' && (
                <Button
                  type="primary"
                  icon={<GlobalOutlined />}
                  onClick={() => {
                    setDefacementMode(true);
                    setIsAddModalVisible(true);
                  }}
                  style={{
                    backgroundColor: isDarkMode ? '#ffa940' : '#fa8c16',
                    borderColor: isDarkMode ? '#ffa940' : '#fa8c16',
                    borderRadius: '8px',
                    transition: 'all 0.2s ease',
                  }}
                  id="tour-incident-create-defacement"
                >
                  Create Defacement Case
                </Button>
              )}
            </Space>
          )}
        </Space>
      </div>

      <ConfigProvider
        theme={{
          components: {
            Table: {
              colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
              headerBg: isDarkMode ? '#262626' : '#f8f9fc',
              headerColor: isDarkMode ? '#e0e0e0' : '#1a237e',
              rowHoverBg: isDarkMode ? '#303030' : '#f0f2ff',
              borderColor: isDarkMode ? '#303030' : '#f0f0f0',
              borderRadiusLG: 12,
            }
          }
        }}
      >
        <div
          style={{
            background: isDarkMode ? '#1a1a1a' : '#ffffff',
            padding: '16px',
            borderRadius: '12px',
            border: isDarkMode ? '1px solid #303030' : '1px solid #eef0f7',
          }}
        >
          {/* Add tabs for role-based filtering */}
          {getTabConfig(user?.role).length > 1 && (
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              style={{ marginBottom: '16px' }}
              id="tour-incident-tabs"
              items={getTabConfig(user?.role).map(tab => ({
                key: tab.key,
                label: `${tab.label} ${tabCounts[tab.key] !== undefined ? `(${tabCounts[tab.key]})` : ''}`
              }))}
            />
          )}
          <div id="tour-incident-table">
            <IncidentTable
              incidents={incidents}
              loading={loading}
              pagination={pagination}
              userRole={user?.role}
              onPaginationChange={setPagination}
              onEdit={setEditingIncident}
              onView={setViewingIncident}
              onEditModalOpen={() => setIsEditModalVisible(true)}
              onViewModalOpen={() => setIsViewModalVisible(true)}
              onRefresh={handleRefresh}
              isDarkMode={isDarkMode}
              activeTab={activeTab}
            />
          </div>
        </div>
      </ConfigProvider>

      <AddIncidentModal
        visible={isAddModalVisible}
        onCancel={() => {
          setIsAddModalVisible(false);
          setDefacementMode(false);
        }}
        onSuccess={() => {
          setIsAddModalVisible(false);
          setDefacementMode(false);
          handleRefresh();
        }}
        isDarkMode={isDarkMode}
        defacementMode={defacementMode}
        key={isAddModalVisible ? 'open' : 'closed'}
      />

      <EditIncidentModal
        visible={isEditModalVisible}
        incident={editingIncident}
        onCancel={() => {
          setIsEditModalVisible(false);
          setEditingIncident(null);
        }}
        onSuccess={() => {
          setIsEditModalVisible(false);
          setEditingIncident(null);
          handleRefresh();
        }}
        isDarkMode={isDarkMode}
      />

      <ViewIncidentModal
        visible={isViewModalVisible}
        incident={viewingIncident}
        onCancel={() => {
          setIsViewModalVisible(false);
          setViewingIncident(null);
        }}
        isDarkMode={isDarkMode}
      />
    </div>
  );
};

export default IncidentPanel;