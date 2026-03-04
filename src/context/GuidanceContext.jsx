/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthContext } from './AuthContext';
import { fetchChangelog, getTourStatus, setTourStatus } from '../services/guidanceApi';
import { GlobalWebSocketContext } from '../components/chat/GlobalWebSocketContext';

// Export a version constant so other components can coordinate tour status per release
export const TOUR_VERSION = 'v2025.10';

const GuidanceContext = createContext(null);

export const GuidanceProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const wsCtx = useContext(GlobalWebSocketContext);
  const socket = wsCtx?.socket;
  const location = useLocation();
  const [helpOpen, setHelpOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [announceMajorNext, setAnnounceMajorNext] = useState(false);
  const tourStartTimeoutRef = useRef(null);

  const userKey = user ? `irpts:user:${user.id || user.username}` : 'irpts:user:anon';
  // Versioned tour state to support future re-intros without affecting existing users
  const tourStatusKey = `${userKey}:tour:${TOUR_VERSION}:status`; // 'skipped' | 'completed'
  const tourSeenKey = `${userKey}:tourSeen`; // legacy key for backward compatibility
  const changelogSeenKey = `${userKey}:changelog:lastSeen`;

  const [latestSeenId, setLatestSeenId] = useState(() => {
    try {
      return Number(localStorage.getItem(changelogSeenKey)) || 0;
    } catch {
      return 0;
    }
  });
  const [latestChangeId, setLatestChangeId] = useState(0);

  const hasNewChangelog = useMemo(() => {
    return latestChangeId > latestSeenId;
  }, [latestChangeId, latestSeenId]);

  const markChangelogSeen = useCallback((id) => {
    const seenId = id || latestChangeId;
    setLatestSeenId(seenId);
    try {
      localStorage.setItem(changelogSeenKey, String(seenId));
    } catch {
      // ignore
    }
  }, [changelogSeenKey, latestChangeId]);

  useEffect(() => {
    // Auto-start tour for first-time users only (server-backed). Fallback to localStorage.
    if (!user) return;
    let cancelled = false;
    // Guard: never start on auth-related routes
    const isAuthRoute = /\/login|\/forgot-password|\/reset-password/.test(location.pathname);
    if (isAuthRoute) return;
    // Clear any existing timer before scheduling a new one
    if (tourStartTimeoutRef.current) {
      clearTimeout(tourStartTimeoutRef.current);
      tourStartTimeoutRef.current = null;
    }
    (async () => {
      try {
        const data = await getTourStatus(TOUR_VERSION);
        const status = data?.status ?? (Array.isArray(data) ? null : null);
        if (!cancelled && !status) {
          // Do not start if a major update has blocked the tour
          let blocked = false;
          try {
            blocked = !!localStorage.getItem('irpts:tour:block') || !!localStorage.getItem('irpts:tour:block-auth');
          } catch { /* ignore */ }
          if (blocked) return;
          tourStartTimeoutRef.current = setTimeout(() => setTourOpen(true), 600);
        }
      } catch {
        // Fallback: use localStorage if API fails
        try {
          const status = localStorage.getItem(tourStatusKey); // versioned
          const legacySeen = localStorage.getItem(tourSeenKey); // legacy
          let blocked = false;
          try {
            blocked = !!localStorage.getItem('irpts:tour:block') || !!localStorage.getItem('irpts:tour:block-auth');
          } catch { /* ignore */ }
          if (!cancelled && !status && !legacySeen && !blocked) {
            tourStartTimeoutRef.current = setTimeout(() => setTourOpen(true), 600);
          }
        } catch {
          /* ignore */
        }
      }
    })();
    return () => {
      cancelled = true;
      if (tourStartTimeoutRef.current) {
        clearTimeout(tourStartTimeoutRef.current);
        tourStartTimeoutRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, tourStatusKey, location.pathname]);

  // Close tour on auth routes and block auto-start while there
  useEffect(() => {
    const isAuthRoute = /\/login|\/forgot-password|\/reset-password/.test(location.pathname);
    if (isAuthRoute) {
      if (tourOpen) setTourOpen(false);
      try { localStorage.setItem('irpts:tour:block-auth', '1'); } catch { /* ignore */ }
      if (tourStartTimeoutRef.current) {
        clearTimeout(tourStartTimeoutRef.current);
        tourStartTimeoutRef.current = null;
      }
    } else {
      try { localStorage.removeItem('irpts:tour:block-auth'); } catch { /* ignore */ }
    }
  }, [location.pathname, tourOpen]);

  // When logging out (user becomes null), ensure the tour is closed and timers cleared
  useEffect(() => {
    if (!user) {
      if (tourOpen) setTourOpen(false);
      if (tourStartTimeoutRef.current) {
        clearTimeout(tourStartTimeoutRef.current);
        tourStartTimeoutRef.current = null;
      }
      try {
        localStorage.removeItem('irpts:tour:pendingAfterMajor');
        localStorage.removeItem('irpts:tour:block');
        localStorage.setItem('irpts:tour:block-auth', '1'); // keep blocked on login page
      } catch { /* ignore */ }
    }
  }, [user, tourOpen]);

  useEffect(() => {
    // Fetch latest changelog entries for badge state
    let mounted = true;
    fetchChangelog({ page_size: 1, ordering: '-id' }).then((data) => {
      let latestId = 0;
      if (Array.isArray(data?.results)) {
        latestId = data.results[0]?.id || 0;
      } else if (Array.isArray(data)) {
        latestId = data[0]?.id || 0;
      }
      if (mounted) setLatestChangeId(latestId);
    }).catch(() => {
      // leave as 0 on error
    });

    // Real-time changelog update via websocket
    if (socket) {
      const handler = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (data.type === 'changelog_update') {
            const { entry, action } = data;
            if (action !== 'deleted' && entry?.id) {
              setLatestChangeId((prev) => entry.id > prev ? entry.id : prev);
            }
          }
        } catch {
          /* ignore parse errors */
        }
      };
      socket.addEventListener('message', handler);
      return () => {
        mounted = false;
        socket.removeEventListener('message', handler);
      };
    }
    return () => { mounted = false; };
  }, [socket]);

  const startTour = useCallback(() => setTourOpen(true), []);
  // Pause the tour without persisting any status; used to avoid conflicts with modals
  const pauseTour = useCallback(() => setTourOpen(false), []);
  const endTour = useCallback((status = 'completed') => {
    setTourOpen(false);
    // Fire-and-forget server persistence; fallback to localStorage
    (async () => {
      try {
        await setTourStatus({ version: TOUR_VERSION, status });
      } catch {
        try {
          localStorage.setItem(tourStatusKey, status);
          localStorage.setItem(tourSeenKey, '1');
        } catch { /* ignore */ }
      }
    })();
  }, [tourStatusKey, tourSeenKey]);

  // When changelog drawer/modal opens, mark all as seen
  useEffect(() => {
    if (changelogOpen && hasNewChangelog) {
      markChangelogSeen();
    }
  }, [changelogOpen, hasNewChangelog, markChangelogSeen]);

  const value = {
    helpOpen,
    setHelpOpen,
    changelogOpen,
    setChangelogOpen,
    tourOpen,
    startTour,
    endTour,
    hasNewChangelog,
    markChangelogSeen,
    announceMajorNext,
    setAnnounceMajorNext,
    openChangelog: () => setChangelogOpen(true),
    pauseTour,
  };

  useEffect(() => {
    // Proactively announce major updates once per user until seen
    if (!user) return;
    if (hasNewChangelog) {
      setAnnounceMajorNext(true); // We will show details from API in the drawer
    }
  }, [user, hasNewChangelog]);

  return (
    <GuidanceContext.Provider value={value}>{children}</GuidanceContext.Provider>
  );
};

export const useGuidance = () => {
  const ctx = useContext(GuidanceContext);
  if (!ctx) throw new Error('useGuidance must be used within GuidanceProvider');
  return ctx;
};

export default GuidanceContext;
