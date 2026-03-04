import React from 'react';
import { Breadcrumb } from 'antd';
import { HomeOutlined, RightOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import '../../styles/PageBreadcrumb.css';

const PageBreadcrumb = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDarkMode } = useTheme();

  const currentPath = location.pathname;
  let pageName = 'Page';
  let parentPage = null;
  
  // Handle incident-list sub-routes
  if (currentPath.startsWith('/incident-list/')) {
    const subRoute = currentPath.split('/')[2];
    const subRouteMap = {
      'under-review': 'Under Review',
      'all': 'All Cases',
      'pending': 'Pending',
      'in-progress': 'In Progress',
      'completed': 'Completed',
      'rejected': 'Rejected',
      'attempt': 'Attempt',
      'assigned': 'Assigned',
      'accepted': 'Accepted',
      'report-submitted': 'Report Submitted'
    };
    parentPage = 'Case List';
    pageName = subRouteMap[subRoute] || subRoute.charAt(0).toUpperCase() + subRoute.slice(1).replace(/-/g, ' ');
  } else {
    const pathMap = {
      '/': 'Dashboard',
      '/dashboard': 'Dashboard', 
      '/incident-panel': 'Incident Panel',
      '/incident-list': 'Case List',
      '/archive': 'Archive',
      '/chat-page': 'Chat',
      '/dashboardPage': 'Dashboard',
      '/notifications': 'Notifications',
      '/profilePage': 'Profile',
      '/settings': 'Settings',
      '/users': 'Users',
      '/analytics': 'Analytics & Report',
      '/website-reports': 'Ethio-cert Reports',
      '/feedback-management': 'Feedback Management',
    };
    pageName = pathMap[currentPath] || 'Page';
  }

  // Build breadcrumb items
  const items = [
    {
      title: (
        <span className="breadcrumb-home-icon">
          <HomeOutlined />
        </span>
      ),
      onClick: () => navigate('/'),
      className: 'breadcrumb-home-item'
    }
  ];

  // Add parent page if exists
  if (parentPage) {
    items.push({
      title: <span className="breadcrumb-text">{parentPage}</span>,
      onClick: () => navigate('/incident-list/all'),
      className: 'breadcrumb-parent-item'
    });
  }

  // Add current page
  items.push({
    title: <span className="breadcrumb-text breadcrumb-current-text">{pageName}</span>,
    className: 'breadcrumb-current-item'
  });

  return (
    <div className={`modern-page-breadcrumb ${isDarkMode ? 'dark' : 'light'}`}>
      <Breadcrumb
        separator={<RightOutlined className="breadcrumb-separator-icon" />}
        items={items}
        className="modern-breadcrumb-nav"
      />
    </div>
  );
};

export default PageBreadcrumb;
