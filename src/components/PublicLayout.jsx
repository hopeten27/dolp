import React from 'react';
import { AuthContext } from '../context/AuthContext';

// Minimal auth context for public pages
const PublicLayout = ({ children }) => {
  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: false,
        user: null,
        loading: false,
        login: () => {},
        logout: () => {},
        updateUserPhoto: () => {},
        updateUserProfile: () => {},
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default PublicLayout;