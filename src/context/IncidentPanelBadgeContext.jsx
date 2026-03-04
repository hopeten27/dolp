import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api from '../api';

const IncidentPanelBadgeContext = createContext();

export const useIncidentPanelBadge = () => useContext(IncidentPanelBadgeContext);

export const IncidentPanelBadgeProvider = ({ children }) => {
  const [badgeCount, setBadgeCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchBadgeCount = useCallback(async () => {
    // Disabled - not using panel_new_count endpoint
    setBadgeCount(0);
    setLoading(false);
  }, []);

  // Disabled automatic fetching
  // useEffect(() => {
  //   fetchBadgeCount();
  // }, [fetchBadgeCount]);

  return (
    <IncidentPanelBadgeContext.Provider value={{ badgeCount, refetchBadgeCount: fetchBadgeCount, setBadgeCount, loading }}>
      {children}
    </IncidentPanelBadgeContext.Provider>
  );
}; 