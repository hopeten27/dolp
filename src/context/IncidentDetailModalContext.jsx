import React, { createContext, useContext, useState } from 'react';

const IncidentDetailModalContext = createContext();

export const useIncidentDetailModal = () => useContext(IncidentDetailModalContext);

export const IncidentDetailModalProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [incidentId, setIncidentId] = useState(null);

  const openModal = (id) => {
    console.log("IncidentDetailModalContext: Opening modal for incident ID:", id);
    setIncidentId(id);
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setIncidentId(null);
  };

  return (
    <IncidentDetailModalContext.Provider value={{ isOpen, incidentId, openModal, closeModal }}>
      {children}
    </IncidentDetailModalContext.Provider>
  );
}; 