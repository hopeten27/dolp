import React, { useState, useEffect, useContext, useCallback } from 'react';
import { Card, Tabs, Select, Checkbox, Avatar, List, Button, Badge, Space, Typography, message, Empty, Tooltip, Popconfirm, Tag, Spin } from 'antd';
import { BellOutlined, MailOutlined, UserOutlined, DeleteOutlined, CheckOutlined, FilterOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { Box } from '@mui/material';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';

import Footer from '../components/layout/Footer';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { AuthContext } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../api';
import '../styles/NotificationPage.css';

const { TabPane } = Tabs;
const { Option } = Select;
const { Text } = Typography;

// Helper to compute relative time
const getRelativeTime = (timestamp) => {
  const diffInSeconds = Math.floor((new Date() - new Date(timestamp)) / 1000);
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) { const m = Math.floor(diffInSeconds / 60); return `${m} minute${m > 1 ? 's' : ''} ago`; }
  if (diffInSeconds < 86400) { const h = Math.floor(diffInSeconds / 3600); return `${h} hour${h > 1 ? 's' : ''} ago`; }
  if (diffInSeconds < 604800) { const d = Math.floor(diffInSeconds / 86400); return `${d} day${d > 1 ? 's' : ''} ago`; }
  return new Date(timestamp).toLocaleDateString();
};

const PAGE_SIZE = 10;

const NotificationPage = () => {
  const { isDarkMode } = useTheme();
  const { collapsed } = useSidebar();
  const { user } = useContext(AuthContext);
  const {
    unreadCount: globalUnreadCount,
    markAsRead,
    bulkDeleteNotifications,
    deleteNotification,
    fetchUnreadCount,
  } = useNotifications();

  // Page-level state (server-driven)
  const [notifications, setNotifications] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [currentTab, setCurrentTab] = useState('all');
  const [groupBy, setGroupBy] = useState('date');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedNotifications, setSelectedNotifications] = useState([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [markAllLoading, setMarkAllLoading] = useState(false);

  const apiUrl = import.meta.env.VITE_APP_API_URL || 'http://localhost:8000';

  // Fetch notifications from server with pagination + filtering
  const fetchPageNotifications = useCallback(async (page = 1, tab = 'all') => {
    setLoading(true);
    try {
      const params = { page, page_size: PAGE_SIZE };
      if (tab === 'unread') params.is_read = 'false';

      const response = await api.get('/notifications/', { params });
      const data = response.data.results || response.data;
      const processed = data.map(n => ({ ...n, relativeTime: getRelativeTime(n.created_at) }));

      setNotifications(processed);
      setTotalCount(response.data.count ?? processed.length);
    } catch (error) {
      if (error.response?.status !== 401) message.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch whenever page or tab changes
  useEffect(() => {
    fetchPageNotifications(currentPage, currentTab);
  }, [currentPage, currentTab, fetchPageNotifications]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Tab change
  const handleTabChange = (key) => {
    setCurrentTab(key);
    setCurrentPage(1);
    setSelectedNotifications([]);
  };

  // Group by change
  const handleGroupByChange = (value) => setGroupBy(value);

  // Selection
  const handleSelectAll = (e) => {
    setSelectedNotifications(e.target.checked ? notifications.map(n => n.id) : []);
  };

  const handleSelectNotification = (id) => {
    setSelectedNotifications(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Mark single as read
  const handleMarkAsRead = async (id) => {
    const success = await markAsRead(id);
    if (success) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    }
  };

  // Mark selected as read
  const handleMarkSelectedAsRead = async () => {
    if (selectedNotifications.length === 0) return;
    setMarkAllLoading(true);
    try {
      await Promise.all(selectedNotifications.map(id => markAsRead(id)));
      setNotifications(prev =>
        prev.map(n => selectedNotifications.includes(n.id) ? { ...n, is_read: true } : n)
      );
      setSelectedNotifications([]);
      message.success(`${selectedNotifications.length} notification(s) marked as read`);
    } catch (error) {
      message.error('Failed to mark notifications as read');
    } finally {
      setMarkAllLoading(false);
    }
  };

  // Bulk delete selected
  const handleDeleteSelected = async () => {
    if (selectedNotifications.length === 0) return;
    setDeleteLoading(true);
    try {
      const success = await bulkDeleteNotifications(selectedNotifications);
      if (success) {
        setSelectedNotifications([]);
        message.success(`Notification(s) deleted`);
        fetchPageNotifications(currentPage, currentTab);
      }
    } catch (error) {
      message.error('Failed to delete notifications');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Single delete
  const handleDeleteSingle = async (id) => {
    const success = await deleteNotification(id);
    if (success) {
      fetchPageNotifications(currentPage, currentTab);
    }
  };

  // Pagination
  const handlePrevPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1); };
  const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1); };

  return (
    <Box
      sx={{
        display: 'flex',
        backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
        color: isDarkMode ? '#ffffff' : '#000000',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
      }}
    >
      <Sidebar />
      <Box
        sx={{
          flexGrow: 1,
          backgroundColor: isDarkMode ? '#141414' : '#f8f9fc',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          overflow: 'auto',
          padding: '16px',
          paddingTop: '88px',
          marginLeft: collapsed ? '80px' : '280px',
          transition: 'margin-left 0.3s'
        }}
      >
        <Header />
        <div className="notification-page">
          <h2 className="notification-title" style={{ color: isDarkMode ? '#d0d0d0' : '#1a237e' }}>
            Notifications {user && `for ${user.first_name || user.username}`}
          </h2>

          {/* Summary Cards */}
          <div className="notification-summary">
            <Card
              className="summary-card"
              style={{ backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)' }}
              hoverable
              id="tour-notification-card-total"
            >
              <Space>
                <BellOutlined style={{ fontSize: '28px', color: '#1890ff' }} />
                <div>
                  <Text strong style={{ color: isDarkMode ? '#d0d0d0' : '#1a237e', fontSize: '16px' }}>Total</Text>
                  <br />
                  <Text style={{ color: isDarkMode ? '#ffffff' : '#000000', fontSize: '24px', fontWeight: 'bold' }}>
                    {currentTab === 'all' ? totalCount : '—'}
                  </Text>
                </div>
              </Space>
            </Card>
            <Card
              className="summary-card"
              style={{ backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)' }}
              hoverable
              id="tour-notification-card-unread"
            >
              <Space>
                <MailOutlined style={{ fontSize: '28px', color: globalUnreadCount > 0 ? '#ff4d4f' : '#1890ff' }} />
                <div>
                  <Text strong style={{ color: isDarkMode ? '#d0d0d0' : '#1a237e', fontSize: '16px' }}>Unread</Text>
                  <br />
                  <Text style={{
                    color: globalUnreadCount > 0 ? '#ff4d4f' : (isDarkMode ? '#ffffff' : '#000000'),
                    fontSize: '24px',
                    fontWeight: 'bold'
                  }}>
                    {globalUnreadCount}
                  </Text>
                </div>
              </Space>
            </Card>
          </div>

          {/* Action Bar */}
          <div className="notification-action-bar" style={{
            backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
          }} id="tour-notification-actions">
            <Space>
              {selectedNotifications.length > 0 && (
                <>
                  <Button
                    type="primary"
                    icon={<CheckOutlined />}
                    onClick={handleMarkSelectedAsRead}
                    loading={markAllLoading}
                    disabled={selectedNotifications.every(id =>
                      notifications.find(n => n.id === id)?.is_read
                    )}
                  >
                    Mark as Read
                  </Button>
                  <Popconfirm
                    title="Delete selected notifications?"
                    description="This action cannot be undone."
                    onConfirm={handleDeleteSelected}
                    okText="Delete"
                    cancelText="Cancel"
                    okButtonProps={{ danger: true }}
                  >
                    <Button
                      danger
                      icon={<DeleteOutlined />}
                      loading={deleteLoading}
                    >
                      Delete
                    </Button>
                  </Popconfirm>
                </>
              )}
            </Space>

            <Space>
              <Select
                value={groupBy}
                onChange={handleGroupByChange}
                style={{ width: 150 }}
                dropdownMatchSelectWidth={false}
                suffixIcon={<FilterOutlined />}
                id="tour-notification-groupby"
              >
                <Option value="date">Group by: Date</Option>
                <Option value="user">Group by: User</Option>
                <Option value="priority">Group by: Priority</Option>
              </Select>
            </Space>
          </div>

          {/* Tabs */}
          <div className="notification-controls" style={{ marginBottom: '16px' }} id="tour-notification-tabs">
            <Tabs
              activeKey={currentTab}
              onChange={handleTabChange}
              type="card"
              size="large"
              className={isDarkMode ? 'dark-tabs' : ''}
            >
              <TabPane tab={`All${currentTab === 'all' ? ` (${totalCount})` : ''}`} key="all" />
              <TabPane tab={`Unread (${globalUnreadCount})`} key="unread" />
            </Tabs>
          </div>

          {/* Notification List */}
          <div
            className="notification-list"
            style={{
              backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
              borderRadius: '8px',
              padding: '16px',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)'
            }}
            id="tour-notification-list"
          >
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                <Spin size="large" tip="Loading notifications..." />
              </div>
            ) : notifications.length > 0 ? (
              <>
                <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
                  <Checkbox
                    onChange={handleSelectAll}
                    checked={selectedNotifications.length === notifications.length && notifications.length > 0}
                    indeterminate={
                      selectedNotifications.length > 0 &&
                      selectedNotifications.length < notifications.length
                    }
                  >
                    <Text style={{ marginLeft: '8px', color: isDarkMode ? '#d0d0d0' : '#1a237e' }}>
                      Select all
                    </Text>
                  </Checkbox>
                </div>

                <List
                  dataSource={notifications}
                  renderItem={(item) => (
                    <List.Item
                      className="notification-item"
                      style={{
                        backgroundColor: isDarkMode ?
                          (item.is_read ? '#1a1a1a' : '#2a2a2a') :
                          (item.is_read ? '#ffffff' : '#f0f7ff'),
                        borderLeft: !item.is_read ? '4px solid #1890ff' : 'none',
                        marginBottom: '8px',
                        borderRadius: '6px',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', width: '100%' }}>
                        <Checkbox
                          checked={selectedNotifications.includes(item.id)}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleSelectNotification(item.id);
                          }}
                          style={{ marginRight: '12px', marginTop: '4px' }}
                        />

                        <div
                          style={{ flex: 1, cursor: 'pointer' }}
                          onClick={() => !item.is_read && handleMarkAsRead(item.id)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                            <Avatar
                              src={item.user_photo ? `${apiUrl}${item.user_photo}` : null}
                              icon={item.notification_type === 'SYSTEM' ? <BellOutlined /> : <UserOutlined />}
                              style={{
                                marginRight: '12px',
                                border: isDarkMode ? '1px solid #303030' : '1px solid #e0e0e0',
                                backgroundColor: item.notification_type === 'SYSTEM' ? '#52c41a' : undefined,
                                color: item.notification_type === 'SYSTEM' ? '#fff' : undefined
                              }}
                            />
                            <div style={{ flex: 1 }}>
                              <Text
                                style={{
                                  color: isDarkMode ? '#d0d0d0' : '#1a237e',
                                  fontWeight: !item.is_read ? 'bold' : 'normal',
                                  fontSize: '15px'
                                }}
                              >
                                {item.message}
                              </Text>
                              <div style={{ display: 'flex', alignItems: 'center', marginTop: '4px' }}>
                                <ClockCircleOutlined style={{ fontSize: '12px', color: isDarkMode ? '#a0a0a0' : '#666', marginRight: '4px' }} />
                                <Text
                                  type="secondary"
                                  style={{ color: isDarkMode ? '#a0a0a0' : '#666', fontSize: '12px' }}
                                >
                                  {item.relativeTime}
                                </Text>

                                {item.notification_type === 'SYSTEM' && (
                                  <Tag color="green" style={{ marginLeft: '8px', fontSize: '12px' }}>System Update</Tag>
                                )}

                                {!item.is_read && (
                                  <Tag color="blue" style={{ marginLeft: '8px', fontSize: '12px' }}>New</Tag>
                                )}
                              </div>
                            </div>
                          </div>

                          {item.incident_id && (
                            <div
                              style={{
                                marginLeft: '44px',
                                padding: '8px 12px',
                                backgroundColor: isDarkMode ? '#252525' : '#f5f5f5',
                                borderRadius: '4px',
                                marginTop: '4px'
                              }}
                            >
                              <Text style={{ color: isDarkMode ? '#a0a0a0' : '#666', fontSize: '13px' }}>
                                Related to incident: <Text strong>{item.incident_alert_name || item.incident_id}</Text>
                              </Text>
                            </div>
                          )}
                        </div>

                        <Space>
                          {!item.is_read && (
                            <Tooltip title="Mark as read">
                              <Button
                                type="text"
                                icon={<CheckOutlined />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkAsRead(item.id);
                                }}
                                style={{ color: '#1890ff' }}
                              />
                            </Tooltip>
                          )}
                          <Tooltip title="Delete notification">
                            <Popconfirm
                              title="Delete this notification?"
                              onConfirm={(e) => {
                                e.stopPropagation();
                                handleDeleteSingle(item.id);
                              }}
                              okText="Delete"
                              cancelText="Cancel"
                              okButtonProps={{ danger: true }}
                            >
                              <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={(e) => e.stopPropagation()}
                              />
                            </Popconfirm>
                          </Tooltip>
                        </Space>
                      </div>
                    </List.Item>
                  )}
                />
              </>
            ) : (
              <Empty
                description={
                  <Text style={{ color: isDarkMode ? '#d0d0d0' : '#666' }}>
                    No notifications found
                  </Text>
                }
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )}

            {/* Pagination */}
            {totalCount > PAGE_SIZE && (
              <div className="notification-pagination" style={{ marginTop: '20px' }} id="tour-notification-pagination">
                <Space>
                  <Button
                    onClick={handlePrevPage}
                    disabled={currentPage === 1 || loading}
                    type="primary"
                    ghost
                  >
                    Previous
                  </Button>
                  <Text style={{ margin: '0 12px', color: isDarkMode ? '#d0d0d0' : '#666' }}>
                    Page {currentPage} of {totalPages}
                  </Text>
                  <Button
                    onClick={handleNextPage}
                    disabled={currentPage >= totalPages || loading}
                    type="primary"
                  >
                    Next
                  </Button>
                </Space>
              </div>
            )}
          </div>
        </div>
        <Footer />
      </Box>
    </Box>
  );
};

export default NotificationPage;
