import React, { useState, useContext } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
// import { AuthProvider } from "./context/AuthContext"; // Import AuthProvider
// import { PublicAuthProvider } from "./context/PublicAuthContext"; // Import PublicAuthProvider
import DashboardPage from "./pages/DashboardPage";
import IncidentPanelPage from "./pages/IncidentPanelPage";
import IncidentListPage from "./pages/IncidentListPge";
import ArchivePage from "./pages/ArchivePage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
// import Sidebar from './components/Sidebar';
import "antd/dist/reset.css";
import Settings from "./pages/Settings";
import "./index.css";
import { AuthContext } from "./context/AuthContext"; // Import AuthContext
import NotificationPage from "./pages/NotificationPage";
import ProfilePage from "./pages/ProfilePage";
import { ThemeProvider } from "./context/ThemeContext";
import { SidebarProvider } from "./context/SidebarContext";
import { Spin } from "antd"; // Import Spin from antd
import ChatPage from "./pages/ChatPage";
import { IncidentUpdateProvider } from "./context/IncidentUpdateContext";
import UserManagementPage from "./pages/UserManagementPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ReportPage from "./pages/ReportPage";
import { useTheme } from "./context/ThemeContext";
import RoleProtectedRoute from "./components/common/RoleProtectedRoute";
import FeedbackManagementPage from "./pages/FeedbackManagementPage";
import WebsiteReportsPage from "./pages/WebsiteReportsPage";
import Login from "./pages/Login";
import PublicLayout from "./components/PublicLayout";
import ProtectedLayout from "./components/ProtectedLayout";

// Protected Route component to check for authentication
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useContext(AuthContext);
  if (loading) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f0f2f5",
        }}
      >
        <Spin size="large" tip="Loading..." />
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" />;
};

function App() {
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const handleViewDetails = (incidentId) => {
    setSelectedIncidentId(incidentId);
  };

  return (
    <ThemeProvider>
      <SidebarProvider>
        <IncidentUpdateProvider>
          <Router>
            <div style={{ display: "flex" }}>
              <div style={{ flexGrow: 1 }}>
                <Routes>
                  <Route
                    path="/login"
                    element={
                      <PublicLayout>
                        <Login />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/forgot-password"
                    element={
                      <PublicLayout>
                        <ForgotPasswordPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/reset-password/:uid/:token"
                    element={
                      <PublicLayout>
                        <ResetPasswordPage />
                      </PublicLayout>
                    }
                  />
                  <Route
                    path="/*"
                    element={
                      <ProtectedLayout>
                        <Routes>
                          <Route
                            path="/"
                            element={
                              <ProtectedRoute>
                                <DashboardPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/incident-panel"
                            element={
                              <ProtectedRoute>
                                <IncidentPanelPage
                                  onViewDetailsFromSidebar={selectedIncidentId}
                                />
                              </ProtectedRoute>
                            }
                          />

                          <Route
                            path="/chat-page"
                            element={
                              <ProtectedRoute>
                                <ChatPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/incident-list/:status?"
                            element={
                              <ProtectedRoute>
                                <IncidentListPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/archive"
                            element={
                              <ProtectedRoute>
                                <ArchivePage
                                  onViewDetailsFromSidebar={handleViewDetails}
                                />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/settings"
                            element={
                              <ProtectedRoute>
                                <Settings
                                  onViewDetailsFromSidebar={selectedIncidentId}
                                />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/notifications"
                            element={
                              <ProtectedRoute>
                                <NotificationPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/profilepage"
                            element={
                              <ProtectedRoute>
                                <ProfilePage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/users"
                            element={
                              <RoleProtectedRoute
                                allowedRoles={["IR_ADMIN", "SOC_ADMIN"]}
                              >
                                <UserManagementPage />
                              </RoleProtectedRoute>
                            }
                          />
                          <Route
                            path="/analytics"
                            element={
                              <RoleProtectedRoute
                                allowedRoles={[
                                  "HIGHER_MANAGER",
                                  "SOC_ADMIN",
                                  "IR_ADMIN",
                                  "SUPER_USER",
                                ]}
                              >
                                <AnalyticsPage />
                              </RoleProtectedRoute>
                            }
                          />
                          <Route
                            path="/reports"
                            element={
                              <ProtectedRoute>
                                <ReportPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/website-reports"
                            element={
                              <RoleProtectedRoute allowedRoles={["IR_ADMIN", "SUPER_USER"]}>
                                <WebsiteReportsPage />
                              </RoleProtectedRoute>
                            }
                          />
                          <Route
                            path="/feedback-management"
                            element={
                              <RoleProtectedRoute allowedRoles={["SUPER_USER"]}>
                                <FeedbackManagementPage />
                              </RoleProtectedRoute>
                            }
                          />
                        </Routes>
                      </ProtectedLayout>
                    }
                  />
                </Routes>
              </div>
            </div>
          </Router>
        </IncidentUpdateProvider>
      </SidebarProvider>
    </ThemeProvider>
  );
}
export default App;
