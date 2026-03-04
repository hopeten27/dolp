import React, { createContext, useContext, useState } from "react";

const IncidentUpdateContext = createContext();

export const IncidentUpdateProvider = ({ children }) => {
  const [updateTrigger, setUpdateTrigger] = useState(0);

  const triggerUpdate = () => {
    setUpdateTrigger((prev) => prev + 1);
  };

  return (
    <IncidentUpdateContext.Provider value={{ updateTrigger, triggerUpdate }}>
      {children}
    </IncidentUpdateContext.Provider>
  );
};

export const useIncidentUpdate = () => useContext(IncidentUpdateContext);
