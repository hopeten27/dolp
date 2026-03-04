import React, { createContext, useState, useEffect, useContext, useRef, useCallback } from 'react';
import api from '../api';
import { message } from 'antd';
import { AuthContext } from './AuthContext';

export const NotificationContext = createContext();

// Helper function to get relative time
const getRelativeTime = (timestamp) => {
  const now = new Date();
  const date = new Date(timestamp);
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  }
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }
  return date.toLocaleDateString();
};

const isIgnorableError = (error) =>
  error.response?.status === 401 ||
  error.message === 'Network Error' ||
  (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'));

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [systemNotificationPopup, setSystemNotificationPopup] = useState(null);
  const socketRef = useRef(null);

  // ── Fetch unread count from backend ──
  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const response = await api.get('/notifications/unread_count/');
      setUnreadCount(response.data.unread_count);
    } catch (error) {
      if (!isIgnorableError(error)) console.error('Error fetching unread count:', error);
    }
  }, [isAuthenticated]);

  // ── Fetch notifications (for header dropdown - latest 5) ──
  const fetchNotifications = useCallback(async (pageSize = 5) => {
    if (!isAuthenticated) return [];
    setLoading(true);
    try {
      const response = await api.get('/notifications/', { params: { page_size: pageSize } });
      const data = response.data.results || response.data;
      const processed = data.map(n => ({ ...n, relativeTime: getRelativeTime(n.created_at) }));
      setNotifications(processed);
      return processed;
    } catch (error) {
      if (!isIgnorableError(error)) message.error('Failed to load notifications');
      return notifications;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // ── Mark single notification as read ──
  const markAsRead = useCallback(async (id) => {
    try {
      await api.post(`/notifications/${id}/mark_as_read/`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
      return true;
    } catch (error) {
      if (!isIgnorableError(error)) message.error('Failed to mark notification as read');
      return false;
    }
  }, []);

  // ── Mark all as read (single bulk API call) ──
  const markAllAsRead = useCallback(async () => {
    try {
      await api.post('/notifications/mark_all_read/');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      return true;
    } catch (error) {
      if (!isIgnorableError(error)) message.error('Failed to mark all notifications as read');
      return false;
    }
  }, []);

  // ── Delete single notification ──
  const deleteNotification = useCallback(async (id) => {
    try {
      await api.delete(`/notifications/${id}/`);
      setNotifications(prev => prev.filter(n => n.id !== id));
      // Refresh unread count from server to stay accurate
      fetchUnreadCount();
      return true;
    } catch (error) {
      if (!isIgnorableError(error)) message.error('Failed to delete notification');
      return false;
    }
  }, [fetchUnreadCount]);

  // ── Bulk delete notifications ──
  const bulkDeleteNotifications = useCallback(async (ids) => {
    try {
      await api.post('/notifications/bulk_delete/', { ids });
      setNotifications(prev => prev.filter(n => !ids.includes(n.id)));
      fetchUnreadCount();
      return true;
    } catch (error) {
      if (!isIgnorableError(error)) message.error('Failed to delete notifications');
      return false;
    }
  }, [fetchUnreadCount]);

  // ── Refresh (for use after actions that create notifications) ──
  const refreshNotifications = useCallback(() => {
    fetchNotifications(5);
    fetchUnreadCount();
  }, [fetchNotifications, fetchUnreadCount]);

  // ── WebSocket connection ──
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${window.location.host}/ws/notifications/`;
      socketRef.current = new WebSocket(wsUrl);

      socketRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        const newNotification = {
          ...data.message,
          relativeTime: getRelativeTime(data.message.created_at),
        };
        setNotifications(prev => [newNotification, ...prev]);
        setUnreadCount(prev => prev + 1);

        if (newNotification.notification_type === 'SYSTEM') {
          setSystemNotificationPopup(newNotification);
        } else {
          message.info(newNotification.message);
        }
      };

      socketRef.current.onerror = (error) => {
        console.error('Notification WebSocket error:', error);
      };
    }
    return () => {
      if (socketRef.current) socketRef.current.close();
    };
  }, [isAuthenticated, authLoading]);

  // ── Close system notification popup ──
  const closeSystemNotificationPopup = async () => {
    if (systemNotificationPopup) {
      await markAsRead(systemNotificationPopup.id);
      setSystemNotificationPopup(null);
    }
  };

  // ── Initial fetch on mount ──
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      fetchNotifications().then(data => {
        if (data) {
          const systemNotif = data.find(n => n.notification_type === 'SYSTEM' && !n.is_read);
          if (systemNotif) setSystemNotificationPopup(systemNotif);
        }
      });
      fetchUnreadCount();
    }
  }, [isAuthenticated, authLoading]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        fetchNotifications,
        fetchUnreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        bulkDeleteNotifications,
        refreshNotifications,
        systemNotificationPopup,
        closeSystemNotificationPopup,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
