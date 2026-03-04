import React, { useContext, useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Menu, Typography, Divider, Avatar, Tooltip, Badge } from "antd";
import {
  DashboardOutlined,
  AppstoreOutlined,
  FileSearchOutlined,
  FileProtectOutlined,
  SettingOutlined,
  LogoutOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BellOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  WarningOutlined,
  TeamOutlined,
  InboxOutlined,
  MessageOutlined,
  CommentOutlined,
  GlobalOutlined
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { AuthContext } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useGlobalWebSocket } from "../chat/GlobalWebSocketContext";
import { useIncidentUpdate } from "../../context/IncidentUpdateContext";
import { useSidebar } from "../../context/SidebarContext";
import { useIncidentPanelBadge } from '../../context/IncidentPanelBadgeContext';
import { useGuidance } from '../../context/GuidanceContext';
import api from "../../api";
import "../../styles/Sidebar.css";
import BlueBLogoBlackSmall from "../../assets/BlueBLogoBlack-small.svg";
import BlueBLogoSmall from "../../assets/BlueBLogo-small.svg";

// Website Reports Badge Component
const WebsiteReportsBadge = () => {
  const { data: reportsCounts = {}, refetch } = useQuery({
    queryKey: ['website-reports-counts'],
    queryFn: async () => {
      try {
        const [personalRes, orgRes, importedRes] = await Promise.all([
          api.get('/website-reports/personal/'),
          api.get('/website-reports/organizational/'),
          api.get('/external-reports/').catch(() => ({ data: [] }))
        ]);

        const personalData = personalRes.data || [];
        const orgData = orgRes.data || [];
        const importedData = importedRes.data || [];

        const importedPersonal = importedData.filter(r => r.report_type === 'PERSONAL').map(r => parseInt(r.external_report_id));
        const importedOrg = importedData.filter(r => r.report_type === 'ORGANIZATIONAL').map(r => parseInt(r.external_report_id));

        const unimportedPersonal = personalData.filter(r => !importedPersonal.includes(r.id)).length;
        const unimportedOrg = orgData.filter(r => !importedOrg.includes(r.id)).length;

        return {
          personal: unimportedPersonal,
          organizational: unimportedOrg,
          total: unimportedPersonal + unimportedOrg
        };
      } catch {
        return { personal: 0, organizational: 0, total: 0 };
      }
    },
    refetchInterval: 60000,
    staleTime: 30000,
  });

  React.useEffect(() => {
    const handleRefetch = () => refetch();
    window.addEventListener('websiteReportImported', handleRefetch);
    return () => window.removeEventListener('websiteReportImported', handleRefetch);
  }, [refetch]);

  const totalCount = reportsCounts.total || 0;

  if (totalCount === 0) return null;

  return (
    <Badge
      count={totalCount > 99 ? "99+" : totalCount}
      style={{
        backgroundColor: '#ff4d4f',
        fontSize: '10px',
        minWidth: '18px',
        height: '18px',
        lineHeight: '18px'
      }}
      size="small"
    />
  );
};


const { Title, Text } = Typography;

const Sidebar = () => {
  const { isAuthenticated, user, logout } = useContext(AuthContext);
  const { isDarkMode } = useTheme();
  const { updateTrigger: _updateTrigger } = useIncidentUpdate();
  const { collapsed, setCollapsed } = useSidebar();
  const { badgeCount } = useIncidentPanelBadge();
  const { tourOpen } = useGuidance();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const userInteractionRef = useRef(false);
  const { totalUnreadCount } = useGlobalWebSocket();
  const [openKeys, setOpenKeys] = useState(() => (collapsed ? [] : ["/incident-list"]));


  const apiUrl = import.meta.env.VITE_APP_API_URL;

  const { data: sidebarCounts = {}, isLoading: _sidebarLoading } = useQuery({
    queryKey: ['incidents', 'sidebar_counts', user?.id],
    queryFn: async () => {
      const response = await api.get("/incidents/sidebar_counts/");
      return response.data;
    },
    enabled: isAuthenticated && !!user,
    staleTime: 30000,
  });

  // Handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);

      if (!userInteractionRef.current) {
        if (mobile && !collapsed) {
          setCollapsed(true);
        } else if (!mobile && window.innerWidth >= 1024 && collapsed) {
          setCollapsed(false);
        }
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, [collapsed, setCollapsed]);

  // Keep submenu open state in sync with collapsed
  useEffect(() => {
    setOpenKeys(collapsed ? [] : ["/incident-list"]);
  }, [collapsed]);

  // When the tour opens, ensure sidebar is expanded
  useEffect(() => {
    if (tourOpen) {
      setCollapsed(false);
      setOpenKeys((keys) => (keys.includes("/incident-list") ? keys : ["/incident-list", ...keys]));
    }
  }, [tourOpen, setCollapsed]);

  if (!isAuthenticated) {
    return null;
  }

  const themeColors = {
    primary: isDarkMode ? "#3498db" : "#2c3e50",
    secondary: isDarkMode ? "#5dade2" : "#3498db",
    background: isDarkMode ? "#1c1c1c" : "#f8fafc",
    text: isDarkMode ? "#ffffff" : "#2c3e50",
    textSecondary: isDarkMode ? "#b0b0b0" : "#3498db",
    hover: isDarkMode ? "rgba(52, 152, 219, 0.2)" : "rgba(44, 62, 80, 0.08)",
    shadow: isDarkMode ? "rgba(0, 0, 0, 0.2)" : "rgba(44, 62, 80, 0.15)",
    accent: isDarkMode ? "#3498db" : "#2c3e50",
    border: isDarkMode ? "#303030" : "rgba(232, 236, 239, 0.6)",
    cardBg: isDarkMode ? "#1a1a1a" : "#ffffff",
    menuItemActive: isDarkMode ? "rgba(52, 152, 219, 0.15)" : "rgba(44, 62, 80, 0.08)",
    menuItemHover: isDarkMode ? "rgba(52, 152, 219, 0.1)" : "rgba(44, 62, 80, 0.05)",
  };

  // Sidebar items
  const sidebarItems = [
    { key: "all", label: "All Cases", count: sidebarCounts.all || 0 },
    ...(user?.role === "SOC_ANALYST" ? [
      { key: "under-review", label: "Under Review", count: sidebarCounts.under_review || 0 },
      { key: "in-progress", label: "In Progress", count: sidebarCounts.in_progress || 0 },
      { key: "completed", label: "Completed", count: sidebarCounts.completed || 0 },
      { key: "attempt", label: "Attempt", count: sidebarCounts.attempt || 0 },
      { key: "rejected", label: "Rejected", count: sidebarCounts.rejected || 0 },
    ] : []),
    ...(user?.role === "SOC_ADMIN" ? [
      { key: "in-progress", label: "In Progress", count: sidebarCounts.in_progress || 0 },
      { key: "completed", label: "Completed", count: sidebarCounts.completed || 0 },
      { key: "attempt", label: "Attempt", count: sidebarCounts.attempt || 0 },
      { key: "rejected", label: "Rejected", count: sidebarCounts.rejected || 0 },
    ] : []),
    ...(user?.role === "HIGHER_MANAGER" ? [] : []),
    ...(user?.role === "IR_ADMIN" ? [
      { key: "assigned", label: "Assigned", count: sidebarCounts.assigned || 0 },
      { key: "accepted", label: "Accepted", count: sidebarCounts.accepted || 0 },
      { key: "report-submitted", label: "Report Submitted", count: sidebarCounts.report_submitted || 0 },
      { key: "completed", label: "Completed", count: sidebarCounts.completed || 0 },
      { key: "attempt", label: "Attempt", count: sidebarCounts.attempt || 0 },
      { key: "rejected", label: "Rejected", count: sidebarCounts.rejected || 0 },
    ] : []),
    ...(user?.role === "IR_ANALYST" ? [
      { key: "in-progress", label: "In Progress", count: sidebarCounts.in_progress || 0 },
      { key: "report-submitted", label: "Report Submitted", count: sidebarCounts.report_submitted || 0 },
      { key: "completed", label: "Completed", count: sidebarCounts.completed || 0 },
      { key: "attempt", label: "Attempt", count: sidebarCounts.attempt || 0 },
      { key: "rejected", label: "Rejected", count: sidebarCounts.rejected || 0 },
    ] : []),
  ];

  // Badge colors
  const getCountBadgeColor = (key, isDark) => {
    const colors = {
      all: { light: '#5c6bc0', dark: '#7986cb' },
      'under-review': { light: '#ff9800', dark: '#ffb74d' },
      'in-progress': { light: '#2196f3', dark: '#64b5f6' },
      accepted: { light: '#2196f3', dark: '#64b5f6' },
      assigned: { light: '#2196f3', dark: '#64b5f6' },
      'report-submitted': { light: '#2196f3', dark: '#64b5f6' },
      completed: { light: '#4caf50', dark: '#81c784' },
      rejected: { light: '#f44336', dark: '#e57373' },
      attempt: { light: '#9c27b0', dark: '#ba68c8' }
    };
    const colorObj = colors[key] || colors.all;
    return isDark ? colorObj.dark : colorObj.light;
  };

  // Status icons
  const getStatusIcon = (key) => {
    switch (key) {
      case 'all': return <AppstoreOutlined />;
      case 'under-review': return <FileSearchOutlined />;
      case 'in-progress': return <FileProtectOutlined />;
      case 'accepted': return <FileProtectOutlined />;
      case 'assigned': return <TeamOutlined />;
      case 'report-submitted': return <FileProtectOutlined />;
      case 'completed': return <CheckCircleOutlined />;
      case 'attempt': return <WarningOutlined />;
      case 'rejected': return <CloseCircleOutlined />;
      default: return <BellOutlined />;
    }
  };

  const menuItems = [
    {
      key: "/",
      icon: <DashboardOutlined style={{ fontSize: "18px" }} />,
      label: <span id="tour-sidebar-dashboard">Dashboard</span>,
    },
    ...((!user || user.role !== 'HIGHER_MANAGER') ? [
      {
        key: "/incident-panel",
        icon: <FileSearchOutlined style={{ fontSize: "18px" }} />,
        label: <span id="tour-sidebar-incident-panel">Incident Panel</span>,
        count: badgeCount,
      },
    ] : []),
    {
      key: "/incident-list",
      icon: collapsed ? (
        <Tooltip title="Case List" placement="right">
          <AppstoreOutlined style={{ fontSize: "18px" }} />
        </Tooltip>
      ) : (
        <AppstoreOutlined style={{ fontSize: "18px" }} />
      ),
      label: <span id="tour-sidebar-case-list">Case List</span>,
      children: sidebarItems.map((item) => ({
        key: item.key === "all" ? `/incident-list/all` : `/incident-list/${item.key}`,
        icon: getStatusIcon(item.key),
        label: (
          <div id={`tour-case-item-${item.key}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", padding: "2px 0", gap: "8px" }}>
            <span style={{ color: themeColors.text, fontSize: "14px", fontWeight: 500, transition: "color 0.3s ease", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "calc(100% - 40px)" }}>{item.label}</span>
            <div className={`custom-badge badge-${item.key}`} style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '22px', height: '22px', borderRadius: '12px', padding: '0 6px', fontSize: '11px', fontWeight: 600, lineHeight: '22px', textAlign: 'center', backgroundColor: isDarkMode ? getCountBadgeColor(item.key, true) : getCountBadgeColor(item.key, false), color: isDarkMode ? '#1a1a1a' : 'white', boxShadow: isDarkMode ? '0 2px 4px rgba(0, 0, 0, 0.2)' : '0 2px 4px rgba(0, 0, 0, 0.1)' }}>{item.count}</div>
          </div>
        ),
      })),
    },
    {
      key: "/archive",
      icon: <InboxOutlined style={{ fontSize: "18px" }} />,
      label: <span id="tour-sidebar-archive">Archive</span>,
    },
    {
      key: "/chat-page",
      icon: (
        <span className="sidebar-chat-badge-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, position: 'relative' }}>
          <Badge count={totalUnreadCount > 99 ? "99+" : totalUnreadCount} overflowCount={99} style={{ backgroundColor: '#ff4d4f', color: '#fff', fontSize: 10 }} offset={[4, 4]} size="small" showZero={false} className="sidebar-chat-badge">
            <MessageOutlined style={{ fontSize: "18px", color: isDarkMode ? "#d0d0d0" : "#2c3e50", margin: 0 }} />
          </Badge>
        </span>
      ),
      label: <span style={{ color: isDarkMode ? "#ffffff" : "#2c3e50", fontWeight: 500, fontSize: 14 }} id="tour-sidebar-chat">Chat</span>,
    },
    ...(user?.role === 'HIGHER_MANAGER' || user.role === 'SOC_ADMIN' || user.role === 'IR_ADMIN' ? [
      { key: "/analytics", icon: <AppstoreOutlined style={{ fontSize: "18px" }} />, label: <span id="tour-sidebar-analytics">Analytics & Report</span> }
    ] : []),
    ...(user?.role === 'IR_ADMIN' ? [
      { key: "/website-reports", icon: <GlobalOutlined style={{ fontSize: "18px" }} />, label: <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}><span>Ethio-cert Website Reports</span><WebsiteReportsBadge /></div> }
    ] : []),
    ...(user?.role === 'SUPER_USER' ? [
      { key: "/feedback-management", icon: <CommentOutlined style={{ fontSize: "18px" }} />, label: <span id="tour-sidebar-feedback-management">Feedback Management</span> }
    ] : []),
    ...(user?.role === 'IR_ADMIN' || user?.role === 'SOC_ADMIN' ? [
      { key: "/users", icon: <UserOutlined style={{ fontSize: "18px" }} />, label: <span id="tour-sidebar-users">Users</span> }
    ] : []),
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && !collapsed && (
        <div className="sidebar-overlay" onClick={() => setCollapsed(true)} style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 999, display: "block", backdropFilter: "blur(4px)" }} />
      )}

      <div
        className={`modern-sidebar ${collapsed ? 'collapsed' : ''}`}
        style={{
          width: collapsed ? 80 : isMobile ? 260 : 260,
          height: "100vh",
          backgroundColor: themeColors.cardBg,
          borderRight: `1px solid ${themeColors.border}`,
          display: "flex",
          position: "fixed",
          zIndex: 1000,
          padding: 0,
          margin: 0,
          top: 0,
          left: isMobile && !collapsed ? -260 : 0,
          overflow: "hidden",
          flexDirection: "column",
          transition: tourOpen ? "none" : "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          boxShadow: isDarkMode ? "4px 0 24px rgba(0, 0, 0, 0.25)" : "4px 0 24px rgba(0, 0, 0, 0.06)",
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
          transform: isMobile && !collapsed ? "translateX(260px)" : "translateX(0)",
        }}
        data-theme={isDarkMode ? "dark" : "light"}
        className={isMobile ? "mobile-sidebar" : ""}
        id="tour-sidebar-menu"
      >
        {/* Modern Logo Section */}
        <div
          className="sidebar-logo-section"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            height: "72px",
            padding: collapsed ? "0 12px" : "0 16px",
            borderBottom: `1px solid ${themeColors.border}`,
            background: isDarkMode ? "#1a1a1a" : "#ffffff",
          }}
        >
          {!collapsed ? (
            <>
              <div className="sidebar-logo-wrapper" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div className="sidebar-logo-icon" style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "12px",
                  background: isDarkMode ? "linear-gradient(135deg, #3498db 0%, #2980b9 100%)" : "linear-gradient(135deg, #2c3e50 0%, #3498db 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(52, 152, 219, 0.3)" : "0 4px 12px rgba(44, 62, 80, 0.2)",
                }}>
                  <img
                    src={isDarkMode ? BlueBLogoBlackSmall : BlueBLogoSmall}
                    alt="BluB"
                    style={{
                      width: "28px",
                      height: "28px",
                      objectFit: "contain",
                      filter: "brightness(0) invert(1)",
                    }}
                  />
                </div>
                <div className="sidebar-logo-text" style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: isDarkMode ? "#ffffff" : "#2c3e50",
                    letterSpacing: "-0.3px",
                    lineHeight: "1.2",
                  }}>
                    BluB
                  </span>
                  <span style={{
                    fontSize: "10px",
                    fontWeight: 500,
                    color: isDarkMode ? "#6c757d" : "#9ca3af",
                    letterSpacing: "0.2px",
                    textTransform: "uppercase",
                  }}>
                    Incident Tracker
                  </span>
                </div>
              </div>
              <div
                className="collapse-toggle"
                onClick={() => {
                  if (!isMobile) {
                    userInteractionRef.current = true;
                    setCollapsed(!collapsed);
                  }
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  backgroundColor: "transparent",
                }}
              >
                <MenuFoldOutlined style={{ fontSize: "16px", color: isDarkMode ? "#3498db" : "#2c3e50" }} />
              </div>
            </>
          ) : (
            <Tooltip title="BluB - Incident Tracker" placement="right">
              <div
                className="sidebar-logo-collapsed"
                onClick={() => {
                  if (!isMobile) {
                    userInteractionRef.current = true;
                    setCollapsed(!collapsed);
                  }
                }}
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "14px",
                  background: isDarkMode ? "linear-gradient(135deg, #3498db 0%, #2980b9 100%)" : "linear-gradient(135deg, #2c3e50 0%, #3498db 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(52, 152, 219, 0.3)" : "0 4px 12px rgba(44, 62, 80, 0.2)",
                }}
              >
                <img
                  src={isDarkMode ? BlueBLogoBlackSmall : BlueBLogoSmall}
                  alt="BluB"
                  style={{
                    width: "30px",
                    height: "30px",
                    objectFit: "contain",
                    filter: "brightness(0) invert(1)",
                  }}
                />
              </div>
            </Tooltip>
          )}
        </div>

        {/* Main Navigation Menu */}
        <div className="sidebar-nav-section" style={{ flex: 1, padding: collapsed ? "12px 8px" : "12px 12px", overflow: "auto" }}>
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            openKeys={openKeys}
            style={{ backgroundColor: "transparent", borderRight: "none", fontWeight: "500" }}
            items={menuItems}
            inlineCollapsed={collapsed}
            onOpenChange={(keys) => setOpenKeys(keys)}
            onClick={({ key }) => {
              if (key === "logout") {
                logout();
                navigate("/login");
              } else {
                navigate(key);
              }
            }}
            className={`sidebar-menu ${collapsed ? "collapsed-menu" : ""}`}
            popupClassName="sidebar-submenu-popup"
          />
        </div>

        {/* Bottom Section - Logout */}
        <div className="sidebar-bottom-section" style={{ borderTop: `1px solid ${themeColors.border}`, padding: collapsed ? "12px 8px" : "12px 16px" }}>
          <div
            className="logout-button"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "flex-start",
              padding: collapsed ? "12px" : "12px 16px",
              borderRadius: "12px",
              cursor: "pointer",
              transition: "all 0.2s ease",
              backgroundColor: "transparent",
            }}
            onClick={() => { logout(); navigate("/login"); }}
            onMouseEnter={(e) => { e.currentTarget.style.background = isDarkMode ? "#3a3a3a" : "#f0f4f8"; e.currentTarget.style.transform = "translateY(-1px)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.transform = "translateY(0)"; }}
            id="tour-sidebar-logout"
          >
            <LogoutOutlined style={{ fontSize: "18px", color: isDarkMode ? "#3498db" : "#2c3e50", marginRight: collapsed ? 0 : "12px" }} />
            {!collapsed && <span style={{ color: isDarkMode ? "#ffffff" : "#2c3e50", fontSize: "14px", fontWeight: "500" }}>Logout</span>}
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
