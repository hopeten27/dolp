import React, { useContext } from "react";
import Chat from "../components/chat/Chat";
import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import ErrorBoundary from "../components/common/ErrorBoundary";

import { Box } from "@mui/material";
import { useSidebar } from "../context/SidebarContext";
import { GlobalWebSocketProvider } from "../components/chat/GlobalWebSocketContext";
import { AuthContext } from "../context/AuthContext";

import { useTheme } from '../context/ThemeContext';

const ChatPage = ({ onViewDetailsFromSidebar }) => {
  const { collapsed } = useSidebar();
  const { user } = useContext(AuthContext);
  const { isDarkMode } = useTheme();

  return (
    <Box sx={{
      display: "flex",
      height: "100vh",
      width: "100vw",
      overflow: "hidden",
      backgroundColor: isDarkMode ? "#141414" : "#f8f9fc",
      color: isDarkMode ? "#ffffff" : "#000000",
    }}>
      <Sidebar
        onViewDetails={(incidentId) => onViewDetailsFromSidebar(incidentId)}
      />
      <Box
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          height: "100vh",
          overflow: "auto",
          padding: "16px",
          paddingTop: "98px",
          marginLeft: collapsed ? "80px" : "280px",
          transition: "margin-left 0.3s",
          backgroundColor: isDarkMode ? "#141414" : "#f8f9fc",
        }}
      >
        <Header />
        <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }} id="tour-chat">
          <ErrorBoundary>
            <GlobalWebSocketProvider user={user}>
              <Chat onViewDetailsFromSidebar={onViewDetailsFromSidebar} />
            </GlobalWebSocketProvider>
          </ErrorBoundary>
        </Box>
        <Footer />
      </Box>
    </Box>
  );
};

export default ChatPage;
