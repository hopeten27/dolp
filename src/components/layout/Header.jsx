import React, { useContext, useState, useEffect } from "react";
import { AuthContext } from "../../context/AuthContext";
import {
  Input,
  Badge,
  Avatar,
  Dropdown,
  Menu,
  Button,
  Tooltip,
  message,
  List,
  Typography,
  Spin,
  Tag,
} from "antd";
import {
  SearchOutlined,
  BellOutlined,
  LogoutOutlined,
  UserOutlined,
  SunOutlined,
  MoonOutlined,
  CheckOutlined,
  QuestionCircleOutlined,
  RocketOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import "../../styles/Header.css";
import { useTheme } from "../../context/ThemeContext";
import { useNotifications } from "../../context/NotificationContext";
import { useIncidentDetailModal } from "../../context/IncidentDetailModalContext";
import { useGuidance } from '../../context/GuidanceContext';
import { useSidebar } from "../../context/SidebarContext";
import PageBreadcrumb from './PageBreadcrumb';

const { Text } = Typography;
const apiUrl = import.meta.env.VITE_APP_API_URL;

const Header = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const { isDarkMode, setIsDarkMode } = useTheme();
  const { collapsed } = useSidebar();
  const {
    notifications,
    unreadCount,
    loading: loadingNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const { openModal } = useIncidentDetailModal();
  const [notificationDropdownVisible, setNotificationDropdownVisible] =
    useState(false);
  const { setHelpOpen, setChangelogOpen, hasNewChangelog } = useGuidance();

  // Format role for display
  const formatRole = (role) => {
    if (!role) return "User";
    return role.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  };

  // Debounced search function
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.trim() === "") {
        setSearchResults([]);
        setSearchVisible(false);
        return;
      }

      const fetchSearchResults = async () => {
        setSearchLoading(true);
        try {
          const response = await api.get("/incidents/search/", {
            params: { q: searchQuery },
          });
          const results = response.data.results || response.data;
          setSearchResults(results.slice(0, 5));
          setSearchVisible(true);
        } catch (error) {
          console.error("Error fetching search results:", error.response?.status, error.response?.data);
          message.error("Failed to load search results.");
          setSearchResults([]);
          setSearchVisible(false);
        } finally {
          setSearchLoading(false);
        }
      };

      fetchSearchResults();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Toggle light/dark mode
  const handleThemeToggle = () => {
    setIsDarkMode(!isDarkMode);
  };

  // Handle notification click
  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    if (notification.incident_id) {
      try {
        openModal(notification.incident_id);
      } catch (error) {
        console.error("Header: Error opening modal:", error);
        message.error("Failed to open incident details. Please try again.");
      }
    } else if (notification.notification_type !== "SYSTEM") {
      message.warning(
        "This notification doesn't contain valid incident data. The incident may have been deleted or you may not have permission to view it."
      );
    }

    setNotificationDropdownVisible(false);
  };

  // Handle mark all as read with success message
  const handleMarkAllAsRead = async () => {
    const success = await markAllAsRead();
    if (success) {
      message.success("All notifications marked as read");
    }
  };

  // Handle search result click
  const handleSearchResultClick = (incident) => {
    setSearchQuery("");
    setSearchResults([]);
    setSearchVisible(false);
    navigate(`/incident-panel?incidentId=${incident.id}`);
  };

  // Search dropdown menu
  const searchMenu = (
    <Menu className="search-dropdown">
      {searchLoading ? (
        <Menu.Item>Loading...</Menu.Item>
      ) : searchResults.length > 0 ? (
        <List
          dataSource={searchResults}
          renderItem={(item) => (
            <List.Item
              onClick={() => handleSearchResultClick(item)}
              className="search-item"
            >
              <List.Item.Meta
                avatar={<Avatar icon={!user.photo && <UserOutlined />} />}
                title={
                  <Text style={{ color: isDarkMode ? "#d0d0d0" : "#1a237e" }}>
                    {item.alert_name}
                  </Text>
                }
                description={
                  <Text type="secondary" style={{ color: isDarkMode ? "#a0a0a0" : "#666" }}>
                    {item.status} - Created by {item.created_by?.username}
                  </Text>
                }
              />
            </List.Item>
          )}
        />
      ) : (
        <Menu.Item>No results found</Menu.Item>
      )}
    </Menu>
  );

  // Notification dropdown menu
  const notificationMenu = (
    <Menu className="notification-dropdown">
      <Menu.ItemGroup title={<span style={{ color: isDarkMode ? "#ffffff" : "#1a237e" }}>Notifications</span>}>
        {loadingNotifications ? (
          <div style={{ padding: "10px 20px", textAlign: "center" }}>
            <Spin size="small" />
            <div style={{ marginTop: "8px", color: isDarkMode ? "#d0d0d0" : "#666" }}>Loading...</div>
          </div>
        ) : notifications.length > 0 ? (
          <List
            dataSource={notifications.slice(0, 5)}
            renderItem={(item) => (
              <List.Item
                onClick={() => handleNotificationClick(item)}
                className={`notification-item ${item.is_read ? "read" : "unread"}`}
                style={{
                  backgroundColor: !item.is_read ? (isDarkMode ? "#2a2a2a" : "#f0f7ff") : "transparent",
                  borderLeft: !item.is_read ? "3px solid #1890ff" : "none",
                  transition: "all 0.3s ease",
                }}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar
                      src={item.user_photo ? `${apiUrl}${item.user_photo}` : null}
                      icon={<UserOutlined />}
                      style={{
                        border: isDarkMode ? "1px solid #303030" : "1px solid #e0e0e0",
                        backgroundColor: isDarkMode ? "#3498db" : "#2c3e50"
                      }}
                    />
                  }
                  title={
                    <Text style={{ color: isDarkMode ? "#d0d0d0" : "#1a237e", fontWeight: !item.is_read ? "bold" : "normal" }}>
                      {item.message}
                    </Text>
                  }
                  description={
                    <div>
                      <Text type="secondary" style={{ color: isDarkMode ? "#a0a0a0" : "#666", fontSize: "12px" }}>
                        {item.relativeTime || Math.floor((new Date() - new Date(item.created_at)) / (1000 * 60 * 60 * 24)) + " day(s) ago"}
                      </Text>
                      {!item.is_read && <Tag color="blue" style={{ marginLeft: "8px", fontSize: "10px" }}>New</Tag>}
                    </div>
                  }
                />
                {!item.is_read && (
                  <Button type="text" icon={<CheckOutlined />} size="small" onClick={(e) => { e.stopPropagation(); markAsRead(item.id); }} style={{ color: "#1890ff" }} />
                )}
              </List.Item>
            )}
          />
        ) : (
          <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#d0d0d0" : "#666" }}>No notifications</div>
        )}
      </Menu.ItemGroup>
      <Menu.Divider style={{ borderColor: isDarkMode ? "#3a3a3a" : "#e0e0e0" }} />
      <Menu.Item onClick={handleMarkAllAsRead} disabled={unreadCount === 0 || loadingNotifications} style={{ color: isDarkMode ? "#d0d0d0" : undefined }}>
        Mark all as read
      </Menu.Item>
      <Menu.Item onClick={() => navigate("/notifications")} style={{ color: isDarkMode ? "#d0d0d0" : undefined, fontWeight: "bold" }}>
        See all notifications ({notifications.length > 5 ? `${notifications.length} total` : "all"})
      </Menu.Item>
    </Menu>
  );

  // Profile dropdown menu
  const profileMenu = (
    <Menu className="profile-dropdown-menu">
      {/* User Info Header in Dropdown */}
      <Menu.Item key="user-info" disabled style={{ cursor: 'default' }}>
        <div className="dropdown-user-info">
          <Avatar
            src={user?.photo ? `${apiUrl}${user.photo}` : null}
            icon={!user?.photo && <UserOutlined />}
            size={48}
            style={{ backgroundColor: isDarkMode ? "#3498db" : "#2c3e50" }}
          />
          <div className="dropdown-user-details">
            <Text strong style={{ display: "block", fontSize: "15px", color: isDarkMode ? "#ffffff" : "#2c3e50" }}>
              {user?.first_name || user?.username || "User"}
            </Text>
            <Text style={{ fontSize: "12px", color: isDarkMode ? "#b0b0b0" : "#666" }}>
              {formatRole(user?.role)}
            </Text>
          </div>
        </div>
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item key="profile" icon={<UserOutlined />} onClick={() => navigate("/profilePage")}>
        Personal Details
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item key="logout" onClick={logout} icon={<LogoutOutlined style={{ color: "#f44336" }} />}>
        <span style={{ color: "#f44336" }}>Sign Out</span>
      </Menu.Item>
    </Menu>
  );

  return (
    <div
      className={`header-container modern-header ${collapsed ? 'sidebar-collapsed' : ''}`}
      style={{
        backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
      }}
      data-theme={isDarkMode ? "dark" : "light"}
    >
      {/* Left Section - Breadcrumb */}
      <div className="header-left">
        <PageBreadcrumb />
      </div>

      {/* Right Section - All Content Aligned to Right */}
      <div className={isDarkMode ? "header-right-dark" : "header-right-light"}>
        {/* Search */}
        <Dropdown
          overlay={searchMenu}
          visible={searchVisible}
          onVisibleChange={(visible) => {
            if (!visible) setSearchVisible(false);
          }}
        >
          <Input
            placeholder="Search incidents..."
            prefix={<SearchOutlined style={{ color: isDarkMode ? "#a0a0a0" : "#1a237e" }} />}
            className="header-search modern-search"
            id="tour-header-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery.trim() !== "" && setSearchVisible(true)}
          />
        </Dropdown>

        {/* Notification Bell */}
        <Dropdown
          overlay={notificationMenu}
          trigger={["click"]}
          visible={notificationDropdownVisible}
          onVisibleChange={setNotificationDropdownVisible}
        >
          <div className="header-icon-wrapper" id="tour-header-bell">
            <Badge count={unreadCount} color="#FF4D4F" overflowCount={99}>
              <BellOutlined style={{ fontSize: "20px", color: isDarkMode ? "#d0d0d0" : "#2c3e50" }} />
            </Badge>
          </div>
        </Dropdown>

        {/* Theme Toggle */}
        <div className="header-icon-wrapper theme-toggle" onClick={handleThemeToggle} id="tour-header-theme">
          {isDarkMode ? (
            <SunOutlined style={{ fontSize: "20px", color: "#f0c040" }} />
          ) : (
            <MoonOutlined style={{ fontSize: "20px", color: "#2c3e50" }} />
          )}
        </div>

        {/* Help Center */}
        <Tooltip title="Help Center">
          <div className="header-icon-wrapper" id="tour-header-help" onClick={() => setHelpOpen(true)}>
            <QuestionCircleOutlined style={{ fontSize: "20px", color: isDarkMode ? "#d0d0d0" : "#2c3e50" }} />
          </div>
        </Tooltip>

        {/* What's New / Changelog */}
        <Tooltip title="What's New">
          <div className="header-icon-wrapper" id="tour-header-changelog" onClick={() => setChangelogOpen(true)}>
            <Badge dot={hasNewChangelog} color="#52c41a">
              <RocketOutlined style={{ fontSize: "20px", color: isDarkMode ? "#d0d0d0" : "#2c3e50" }} />
            </Badge>
          </div>
        </Tooltip>

        {/* User Profile Section - Moved from Sidebar */}
        {user && (
          <Dropdown overlay={profileMenu} trigger={["click"]} placement="bottomRight">
            <div className="header-user-profile">
              <Avatar
                src={user.photo ? `${apiUrl}${user.photo}` : null}
                icon={<UserOutlined />}
                size={40}
                className="header-avatar"
                id="tour-header-profile"
                style={{
                  border: isDarkMode ? "2px solid #3498db" : "2px solid #2c3e50",
                  backgroundColor: isDarkMode ? "#3498db" : "#2c3e50",
                }}
              />
              <div className="header-user-info">
                <Text className="header-username" style={{ color: isDarkMode ? "#ffffff" : "#2c3e50", fontWeight: 600, fontSize: "14px" }}>
                  {user.first_name || user.username || "User"}
                </Text>
                <Text className="header-user-role" style={{ color: isDarkMode ? "#3498db" : "#6c757d", fontSize: "11px", textTransform: "capitalize" }}>
                  {formatRole(user.role)}
                </Text>
              </div>
            </div>
          </Dropdown>
        )}
      </div>
    </div>
  );
};

export default Header;
