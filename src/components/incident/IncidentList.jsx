import React, { useState, useEffect, useContext } from "react";
import { useParams } from "react-router-dom";
import {
  Table,
  Tag,
  Space,
  message,
  Button,
  Tooltip,
  Select,
  DatePicker,
  ConfigProvider,
  theme,
  Avatar,
  Card,
  Typography,
  Popconfirm,
  Input,
  Upload,
  Modal,
} from "antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";

const { RangePicker } = DatePicker;
import {
  EyeOutlined,
  UserSwitchOutlined,
  FilterOutlined,
  ReloadOutlined,
  ExportOutlined,
  UserOutlined,
  SearchOutlined,
  UploadOutlined,
  FileTextOutlined,
  FileWordOutlined,
  FileAddOutlined,
  FileDoneOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  SendOutlined,
  StopOutlined,
  LockOutlined,
  SafetyOutlined,
  UndoOutlined,
  AppstoreOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
  FlagOutlined,
  ExclamationCircleOutlined,
  WarningOutlined,
  FireOutlined,
  EditOutlined,
  RollbackOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import api from "../../api";
import { AuthContext } from "../../context/AuthContext";
import ViewIncidentModal from "../modals/ViewIncidentModal";
import AssignIncidentModal from "../modals/AssignIncidentModal";
import ReportGenerationModal from "./ReportGenerationModal";
import moment from "moment";
import { useTheme } from "../../context/ThemeContext";
import "../../styles/IncidentList.css";
import SubmitInitialReportModal from "../initialReport/SubmitInitialReportModal";
import SubmitFinalReportModal from "../finalReport/SubmitFinalReportModal";
import {
  fetchIncidents,
} from "../../services/incidentUtils";
import { fetchUsers } from "../../services/userUtils";
import PriorityGridCalculator from "../common/PriorityGridCalculator";

const { Title } = Typography;
const { Option } = Select;

// Add this mapping at the top of the component
const statusKeyToBackend = {
  all: undefined,
  assigned: "assigned",
  "in-progress": "in-progress",
  accepted: "accepted",
  "report-submitted": "report-submitted",
  completed: "completed",
  attempt: "attempt",
  rejected: "rejected",
  "under-review": "under-review",
  // Add more mappings as needed
};

const IncidentList = () => {
  const { isDarkMode } = useTheme();
  const { status } = useParams();
  const [incidents, setIncidents] = useState([]);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  });

  // Add state for all filters
  const [dateRange, setDateRange] = useState([null, null]);
  const [incidentType, setIncidentType] = useState(null);
  const [severityFilter, setSeverityFilter] = useState(null);
  const [statusFilter, setStatusFilter] = useState(undefined);
  const [createdByFilter, setCreatedByFilter] = useState(null);
  const [assignedToFilter, setAssignedToFilter] = useState(null);
  const [assetNameFilter, setAssetNameFilter] = useState(null);
  const [attackOriginFilter, setAttackOriginFilter] = useState(null);
  const [httpStatusFilter, setHttpStatusFilter] = useState(null);
  const [attemptWithReportFilter, setAttemptWithReportFilter] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [attackTypes, setAttackTypes] = useState([]);
  const [assetNames, setAssetNames] = useState([]);
  const [attackOrigins, setAttackOrigins] = useState([]);
  const [httpStatuses, setHttpStatuses] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);

  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [isInitialReportModalVisible, setIsInitialReportModalVisible] =
    useState(false);
  const [isFinalReportModalVisible, setIsFinalReportModalVisible] =
    useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [viewingIncident, setViewingIncident] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [orderBy, setOrderBy] = useState('updated_at');
  const [orderDirection, setOrderDirection] = useState('desc'); // default to desc
  const [priorityModalVisible, setPriorityModalVisible] = useState(false);
  const [selectedPriorityIncident, setSelectedPriorityIncident] = useState(null);
  const [newPriority, setNewPriority] = useState(null);
  const [newUrgency, setNewUrgency] = useState(null);
  const [newImpact, setNewImpact] = useState(null);
  const [clearedPriority, setClearedPriority] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);


  // Listen for incident updates
  useEffect(() => {
    const handleIncidentUpdate = () => {
      setRefreshTrigger(prev => prev + 1);
    };

    window.addEventListener('incidentUpdated', handleIncidentUpdate);
    return () => window.removeEventListener('incidentUpdated', handleIncidentUpdate);
  }, []);

  // Set default ordering based on user role
  useEffect(() => {
    if (user?.role === 'HIGHER_MANAGER') {
      setOrderBy('created_at');
    }
  }, [user?.role]);

  // Automatically set statusFilter from URL param
  useEffect(() => {
    if (status) {
      if (status === 'all') {
        setStatusFilter(null);
      } else if (statusKeyToBackend[status]) {
        setStatusFilter(statusKeyToBackend[status]);
      }
    } else {
      // If no status in URL, default to null (all cases)
      setStatusFilter(null);
    }
  }, [status]);

  // Debounce search input for live search
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchQuery(searchInput);
      setPagination((prev) => ({ ...prev, current: 1 }));
    }, 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch users on component mount
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchUsers()
        .then(setAllUsers)
        .catch(() => setAllUsers([]));
    }, 50);

    return () => clearTimeout(timeoutId);
  }, []);

  // Fetch filter options only when filters are shown
  useEffect(() => {
    if (showFilters && attackTypes.length === 0) {
      // For SUPER_USER, use archived_filter_options which has access to all incidents
      const endpoint = user?.role === 'SUPER_USER'
        ? '/incidents/archived_filter_options/'
        : '/incidents/filter_options/';

      api.get(endpoint)
        .then(response => {
          const data = response.data;
          setAttackTypes(data.attack_types || []);
          setAssetNames(data.asset_names || []);
          setAttackOrigins(data.attack_origins || []);
          setHttpStatuses(data.http_statuses || []);
          setStatusOptions(data.status_options || []);
        })
        .catch(() => {
          setAttackTypes([]);
          setAssetNames([]);
          setAttackOrigins([]);
          setHttpStatuses([]);
          setStatusOptions([]);
        });
    }
  }, [showFilters, user?.role]);

  // Fetch paginated incidents from backend (all filters/search sent as query params)
  useEffect(() => {
    if (!user || statusFilter === undefined) return;

    const timeoutId = setTimeout(() => {
      setLoading(true);
      let queryParams = new URLSearchParams();
      queryParams.append("page", pagination.current);
      queryParams.append("page_size", pagination.pageSize);
      if (dateRange && dateRange[0] && dateRange[1]) {
        queryParams.append("start_date", dateRange[0].format("YYYY-MM-DD"));
        queryParams.append(
          "end_date",
          dateRange[1].add(1, "day").format("YYYY-MM-DD")
        );
      }
      if (severityFilter) {
        queryParams.append("severity", severityFilter);
      }
      if (incidentType) {
        queryParams.append("attack_type", incidentType);
      }
      if (statusFilter) {
        queryParams.append("status", statusFilter);
      }
      if (createdByFilter) {
        queryParams.append("created_by", createdByFilter);
      }
      if (assignedToFilter) {
        queryParams.append("assigned_to", assignedToFilter);
      }
      if (assetNameFilter) {
        queryParams.append("asset_name", assetNameFilter);
      }
      if (attackOriginFilter) {
        queryParams.append("attack_origin", attackOriginFilter);
      }
      if (httpStatusFilter) {
        queryParams.append("http_status", httpStatusFilter);
      }
      if (attemptWithReportFilter) {
        queryParams.append("attempt_with_report", attemptWithReportFilter);
      }
      if (searchQuery) {
        queryParams.append("q", searchQuery);
      }
      if (orderBy) {
        queryParams.append("order_by", orderBy);
      }
      if (orderDirection) {
        queryParams.append("order_direction", orderDirection);
      }
      const apiUrl = `/incidents/incident_list_role_based/?${queryParams.toString()}`;
      api
        .get(apiUrl)
        .then((response) => {
          const results = response.data.results || response.data;
          setIncidents(results);
          setPagination((prev) => ({
            ...prev,
            total: response.data.count || results.length,
          }));
        })
        .catch(() => setIncidents([]))
        .finally(() => setLoading(false));
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [
    user,
    pagination.current,
    pagination.pageSize,
    dateRange,
    severityFilter,
    incidentType,
    statusFilter,
    createdByFilter,
    assignedToFilter,
    assetNameFilter,
    attackOriginFilter,
    httpStatusFilter,
    searchQuery,
    attemptWithReportFilter,
    refreshTrigger,
    orderBy,
    orderDirection,
  ]);

  // Backend handles all filtering through incident_list_role_based endpoint
  const resetFilters = () => {
    setDateRange([null, null]);
    setIncidentType(null);
    setSeverityFilter(null);
    setStatusFilter(null);
    setCreatedByFilter(null);
    setAssignedToFilter(null);
    setAssetNameFilter(null);
    setAttackOriginFilter(null);
    setHttpStatusFilter(null);
    setAttemptWithReportFilter(null);
    setOrderBy('updated_at');
    setOrderDirection('desc');
    setSearchQuery("");
    setSearchInput("");
    message.success("Filters have been reset");
  };



  const handleExport = async () => {
    try {
      setLoading(true);
      let queryParams = new URLSearchParams();
      if (dateRange && dateRange[0] && dateRange[1]) {
        queryParams.append("start_date", dateRange[0].format("YYYY-MM-DD"));
        queryParams.append("end_date", dateRange[1].add(1, "day").format("YYYY-MM-DD"));
      }
      if (severityFilter) queryParams.append("severity", severityFilter);
      if (incidentType) queryParams.append("attack_type", incidentType);
      if (statusFilter) queryParams.append("status", statusFilter);
      if (createdByFilter) queryParams.append("created_by", createdByFilter);
      if (assignedToFilter) queryParams.append("assigned_to", assignedToFilter);
      if (assetNameFilter) queryParams.append("asset_name", assetNameFilter);
      if (attackOriginFilter) queryParams.append("attack_origin", attackOriginFilter);
      if (httpStatusFilter) queryParams.append("http_status", httpStatusFilter);
      if (attemptWithReportFilter) queryParams.append("attempt_with_report", attemptWithReportFilter);
      if (searchQuery) queryParams.append("q", searchQuery);
      if (orderBy) queryParams.append("order_by", orderBy);
      if (orderDirection) queryParams.append("order_direction", orderDirection);

      // Use role-based export for authorized roles, fallback to regular export for SUPER_USER
      const exportEndpoint = ['SOC_ADMIN', 'IR_ADMIN', 'HIGHER_MANAGER'].includes(user?.role)
        ? `/incidents/export_role_based/?${queryParams.toString()}`
        : `/incidents/export/?${queryParams.toString()}`;

      const response = await api.get(exportEndpoint, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `incidents-export-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      message.success("Incidents exported successfully");
    } catch (error) {
      message.error("Export failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = () => {
    setReportModalVisible(true);
  };

  const toggleFilters = () => {
    setShowFilters(!showFilters);
  };

  const { data: incidentDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ["incident", "detail", "list", selectedIncident?.id],
    queryFn: async () => {
      const response = await api.get(
        `/incidents/incident_list_role_based/${selectedIncident.id}/`
      );
      return response.data;
    },
    enabled: !!selectedIncident?.id && viewModalVisible && viewingIncident === selectedIncident?.id,
    staleTime: 0,
    cacheTime: 0,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: false,
  });

  const handleViewIncident = (incidentId) => {
    if (viewingIncident === incidentId) return; // Prevent duplicate calls

    const incidentFromList = incidents.find((inc) => inc.id === incidentId);
    setSelectedIncident(incidentFromList);
    setViewingIncident(incidentId);
    setViewModalVisible(true);
  };



  const handleAssignSuccess = () => {
    setAssignModalVisible(false);
    setSelectedIncident(null);
    refreshSidebarCounts();
  };

  const handleCloseIncident = async (incidentId) => {
    try {
      await api.post(`/incidents/incident_list_role_based/${incidentId}/close/`);
      setIncidents((prev) => prev.filter((inc) => inc.id !== incidentId));
      setPagination((prev) => ({
        ...prev,
        total: prev.total - 1,
      }));
      refreshSidebarCounts();
      message.success("Incident closed successfully");
    } catch (error) {
      message.error("Failed to close incident");
    }
  };

  const getActionButtons = (record) => {
    const hasInitialReport = record.initial_report_submitted || false;
    const hasFinalReport = record.final_report_submitted || false;

    if (user?.role === "IR_ADMIN") {
      return (
        <Space size={4}>
          <Tooltip title="View Details" placement="left">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => handleViewIncident(record.id)}
              size="small"
              style={{
                borderRadius: "8px",
                color: isDarkMode ? "#b0b0b0" : "#666",
                transition: "all 0.3s ease",
              }}
              className="action-button"
            />
          </Tooltip>
          {(record.status === "ASSIGNED" ||
            record.status === "IN_PROGRESS") && (
              <Tooltip title="Reassign" placement="left">
                <Button
                  type="text"
                  icon={<UserSwitchOutlined />}
                  onClick={async () => {
                    try {
                      // Use existing record data instead of fetching
                      // const response = await api.get(`/incidents/incident_list_role_based/${record.id}/`);
                      setSelectedIncident(record);
                      setAssignModalVisible(true);
                    } catch (error) {
                      setSelectedIncident(record);
                      setAssignModalVisible(true);
                      // Use existing record data for reassignment
                    }
                  }}
                  size="small"
                  style={{
                    borderRadius: "8px",
                    color: isDarkMode ? "#b0b0b0" : "#666",
                    transition: "all 0.3s ease",
                  }}
                  className="action-button"
                />
              </Tooltip>
            )}
          {record.status === "REPORT_SUBMITTED" && (
            <>
              <Popconfirm
                title="Are you sure you want to return this incident to IR Analyst?"
                onOpenChange={(open) => {
                  if (open) {
                    document
                      .querySelectorAll(".ant-tooltip")
                      .forEach((el) => (el.style.display = "none"));
                  }
                }}
                onConfirm={() => handleReturnToInProgress(record.id)}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Return to IR Analyst" placement="left">
                  <Button
                    type="text"
                    icon={<ArrowDownOutlined />}
                    size="small"
                    style={{
                      borderRadius: "8px",
                      color: isDarkMode ? "#2196f3" : "#1976d2", // Blue for return action
                      transition: "all 0.3s ease",
                    }}
                    className="action-button"
                  />
                </Tooltip>
              </Popconfirm>
              <Popconfirm
                title="Are you sure you want to close this incident?"
                onOpenChange={(open) => {
                  if (open) {
                    document
                      .querySelectorAll(".ant-tooltip")
                      .forEach((el) => (el.style.display = "none"));
                  }
                }}
                onConfirm={() => handleCloseIncident(record.id)}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Close Incident" placement="left">
                  <Button
                    type="text"
                    icon={<StopOutlined />}
                    size="small"
                    style={{
                      borderRadius: "8px",
                      color: isDarkMode ? "#b0b0b0" : "#666",
                      transition: "all 0.3s ease",
                    }}
                    className="action-button"
                  />
                </Tooltip>
              </Popconfirm>
            </>
          )}
          {user?.id === (record.created_by?.id || record.created_by) &&
            (record.status === "ADMIN_APPROVED" || record.status === "ASSIGNED") && (
              <Popconfirm
                title="Are you sure you want to delete this incident?"
                onConfirm={async () => {
                  try {
                    await api.delete(`/incidents/incident_list_role_based/${record.id}/delete_role_based/`);
                    setIncidents((prev) => prev.filter((inc) => inc.id !== record.id));
                    setPagination((prev) => ({
                      ...prev,
                      total: prev.total - 1,
                    }));
                    message.success('Incident deleted successfully');
                  } catch (error) {
                    message.error('Failed to delete incident');
                  }
                }}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Delete Incident" placement="left">
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    size="small"
                    style={{
                      borderRadius: "8px",
                      color: "#ff4d4f",
                      transition: "all 0.3s ease",
                    }}
                    className="action-button"
                  />
                </Tooltip>
              </Popconfirm>
            )}
          {(record.status === "COMPLETED" || record.status === "REJECTED" || record.status === "ATTEMPT") &&
            (!record.closed_by || record.closed_by?.role === 'IR_ADMIN' ||
              (record.status === "ATTEMPT" && record.closed_by?.role === 'IR_ANALYST')) && (
              <Popconfirm
                title="Are you sure you want to reopen this incident?"
                onOpenChange={(open) => {
                  if (open) {
                    document
                      .querySelectorAll(".ant-tooltip")
                      .forEach((el) => (el.style.display = "none"));
                  }
                }}
                onConfirm={async () => {
                  try {
                    await api.post(`/incidents/incident_list_role_based/${record.id}/reopen/`);
                    setIncidents((prev) => prev.filter((inc) => inc.id !== record.id));
                    setPagination((prev) => ({
                      ...prev,
                      total: prev.total - 1,
                    }));
                    refreshSidebarCounts();
                    message.success("Incident reopened successfully");
                  } catch (error) {
                    message.error("Failed to reopen incident");
                  }
                }}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Reopen Incident" placement="left">
                  <Button
                    type="text"
                    icon={<UndoOutlined />}
                    size="small"
                    style={{
                      borderRadius: "8px",
                      color: isDarkMode ? "#52c41a" : "#389e0d",
                      transition: "all 0.3s ease",
                    }}
                    className="action-button"
                  />
                </Tooltip>
              </Popconfirm>
            )}
        </Space>
      );
    } else if (user?.role === "IR_ANALYST" && record.status === "IN_PROGRESS") {
      // Add IR_ANALYST actions for IN_PROGRESS incidents
      return (
        <Space size="middle">
          <Tooltip title="View Details" placement="left">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => handleViewIncident(record.id)}
              size="small"
              style={{
                borderRadius: "8px",
                color: isDarkMode ? "#b0b0b0" : "#666",
                transition: "all 0.3s ease",
              }}
              className="action-button"
            />
          </Tooltip>
          {/* Only show revert button if analyst is lead or only one assignment */}
          {(record.assignments?.length === 1 ||
            record.assignments?.some(
              (assignment) =>
                assignment.assigned_to?.id === user.id &&
                assignment.is_lead === true
            )) && (
              <Popconfirm
                title="Are you sure you want to revert this incident to Assigned? This will delete all submitted reports."
                onConfirm={async () => {
                  try {
                    // Delete reports first
                    if (record.initial_report_submitted) {
                      await api.delete(`/incidents/${record.id}/delete_initial_report/`);
                    }
                    if (record.final_report_submitted) {
                      await api.delete(`/incidents/${record.id}/delete_final_report/`);
                    }

                    await api.post(`/incidents/incident_list_role_based/${record.id}/revert_to_assigned/`);
                    setIncidents((prev) => prev.filter((inc) => inc.id !== record.id));
                    setPagination((prev) => ({
                      ...prev,
                      total: prev.total - 1,
                    }));
                    refreshSidebarCounts();
                    message.success("Incident reverted to Assigned and reports deleted");
                  } catch (error) {
                    message.error("Failed to revert incident");
                  }
                }}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Revert to Assigned" placement="left">
                  <Button
                    type="text"
                    icon={<UndoOutlined />}
                    size="small"
                    style={{
                      borderRadius: "8px",
                      color: isDarkMode ? "#ff9800" : "#faad14", // Orange for revert
                      transition: "all 0.3s ease",
                    }}
                    className="action-button"
                  />
                </Tooltip>
              </Popconfirm>
            )}
          <Tooltip
            title={
              hasInitialReport
                ? record.initial_reports?.[0]?.file_upload
                  ? "Replace Initial Report"
                  : "Edit Initial Report"
                : "Submit Initial Report"
            }
            placement="left"
          >
            <Button
              type="text"
              icon={
                hasInitialReport ? <FileTextOutlined /> : <FileAddOutlined />
              }
              onClick={() => handleSubmitInitialReport(record)}
              size="small"
              style={{
                borderRadius: "8px",
                transition: "all 0.3s ease",
              }}
              className={`action-button ${hasInitialReport
                ? "initial-report-btn-submitted"
                : "initial-report-btn-active"
                }`}
            />
          </Tooltip>
          <Tooltip
            title={
              hasFinalReport
                ? record.final_reports?.[0]?.file_upload
                  ? "Replace Final Report"
                  : "Edit Final Report"
                : "Submit Final Report"
            }
            placement="left"
          >
            <Button
              type="text"
              icon={
                hasFinalReport ? <FileTextOutlined /> : <FileDoneOutlined />
              }
              onClick={() => handleSubmitFinalReport(record)}
              size="small"
              disabled={!hasInitialReport}
              style={{
                borderRadius: "8px",
                transition: "all 0.3s ease",
              }}
              className={`action-button ${hasFinalReport
                ? "final-report-btn-submitted"
                : !hasInitialReport
                  ? "final-report-btn-disabled"
                  : "final-report-btn-active"
                }`}
            />
          </Tooltip>
          <Popconfirm
            title="Are you sure you want to escalate this incident to Ir Admin?"
            onOpenChange={(open) => {
              if (open) {
                document
                  .querySelectorAll(".ant-tooltip")
                  .forEach((el) => (el.style.display = "none"));
              }
            }}
            onConfirm={() => handleEscalate(record.id)}
            okText="Yes"
            cancelText="No"
            disabled={
              !hasInitialReport ||
              !hasFinalReport ||
              !record.assignments?.some(
                (assignment) =>
                  assignment.assigned_to?.id === user.id &&
                  assignment.is_lead === true
              )
            }
          >
            <Tooltip
              title={
                record.assignments?.some(
                  (assignment) =>
                    assignment.assigned_to?.id === user.id &&
                    assignment.is_lead === true
                )
                  ? "Escalate to Ir Admin"
                  : "Only lead analysts can escalate incidents"
              }
              placement="left"
            >
              <Button
                type="text"
                icon={<ArrowUpOutlined />}
                size="small"
                disabled={
                  !hasInitialReport ||
                  !hasFinalReport ||
                  !record.assignments?.some(
                    (assignment) =>
                      assignment.assigned_to?.id === user.id &&
                      assignment.is_lead === true
                  )
                }
                style={{
                  borderRadius: "8px",
                  transition: "all 0.3s ease",
                }}
                className={`action-button ${!hasInitialReport ||
                  !hasFinalReport ||
                  !record.assignments?.some(
                    (assignment) =>
                      assignment.assigned_to?.id === user.id &&
                      assignment.is_lead === true
                  )
                  ? "escalate-btn-disabled"
                  : "escalate-btn-active"
                  }`}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      );
    }

    // SOC_ADMIN specific actions
    if (user?.role === "SOC_ADMIN") {
      return (
        <Space size={4}>
          <Tooltip title="View Details" placement="left">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => handleViewIncident(record.id)}
              size="small"
              style={{
                borderRadius: "8px",
                color: isDarkMode ? "#b0b0b0" : "#666",
                transition: "all 0.3s ease",
              }}
              className="action-button"
            />
          </Tooltip>
          {record.status === "REJECTED" && record.closed_by?.role === 'SOC_ANALYST' && (
            <Popconfirm
              title="Are you sure you want to reopen this incident?"
              onOpenChange={(open) => {
                if (open) {
                  document
                    .querySelectorAll(".ant-tooltip")
                    .forEach((el) => (el.style.display = "none"));
                }
              }}
              onConfirm={async () => {
                try {
                  await api.post(`/incidents/incident_list_role_based/${record.id}/reopen/`);
                  setIncidents((prev) => prev.filter((inc) => inc.id !== record.id));
                  setPagination((prev) => ({
                    ...prev,
                    total: prev.total - 1,
                  }));
                  refreshSidebarCounts();
                  message.success("Incident reopened successfully");
                } catch (error) {
                  message.error("Failed to reopen incident");
                }
              }}
              okText="Yes"
              cancelText="No"
            >
              <Tooltip title="Reopen Incident" placement="left">
                <Button
                  type="text"
                  icon={<UndoOutlined />}
                  size="small"
                  style={{
                    borderRadius: "8px",
                    color: isDarkMode ? "#52c41a" : "#389e0d",
                    transition: "all 0.3s ease",
                  }}
                  className="action-button"
                />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      );
    }

    // HIGHER_MANAGER specific actions
    if (user?.role === "HIGHER_MANAGER") {
      const hasActiveAssignments = record.assignments?.some(a => a.status === 'ACTIVE');
      const hidePriorityStatuses = ['ATTEMPT', 'REJECTED', 'REPORT_SUBMITTED', 'COMPLETED'];
      const showPriorityButton = hasActiveAssignments && !hidePriorityStatuses.includes(record.status);

      return (
        <Space size={4}>
          <Tooltip title="View Details" placement="left">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => handleViewIncident(record.id)}
              size="small"
              style={{
                borderRadius: "8px",
                color: isDarkMode ? "#b0b0b0" : "#666",
                transition: "all 0.3s ease",
              }}
              className="action-button"
            />
          </Tooltip>
          {showPriorityButton && (
            <Tooltip title="Change Priority" placement="left">
              <Button
                type="text"
                icon={<EditOutlined />}
                onClick={() => handleChangePriority(record)}
                size="small"
                style={{
                  borderRadius: "8px",
                  color: isDarkMode ? "#b0b0b0" : "#666",
                  transition: "all 0.3s ease",
                }}
                className="action-button"
              />
            </Tooltip>
          )}
        </Space>
      );
    }

    return (
      <Space size={4}>
        <Tooltip title="View Details" placement="left">
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => handleViewIncident(record.id)}
            size="small"
            style={{
              borderRadius: "8px",
              color: isDarkMode ? "#b0b0b0" : "#666",
              transition: "all 0.3s ease",
            }}
            className="action-button"
          />
        </Tooltip>
      </Space>
    );
  };

  const getColumns = () => {
    const baseColumns = [];

    if (user?.role === "SOC_ADMIN") {
      baseColumns.push({
        title: "Created By",
        key: "created_by",
        width: 160,
        render: (_, record) => {
          if (!record.created_by) return "Unknown";
          return (
            <Space>
              <Avatar
                src={
                  record.created_by.photo ? `${record.created_by.photo}` : null
                }
                icon={!record.created_by.photo && <UserOutlined />}
                size="small"
                style={{
                  border: isDarkMode
                    ? "1px solid #303030"
                    : "1px solid #f0f0f0",
                }}
              />
              <Typography.Text style={{ fontSize: "14px" }}>
                {`${record.created_by.first_name || ""}${record.created_by.last_name
                  ? " " + record.created_by.last_name
                  : ""
                  }`}
              </Typography.Text>
            </Space>
          );
        },
      });
    }

    if (user?.role === "IR_ADMIN") {
      baseColumns.push({
        title: "Assigned To",
        key: "assigned_to",
        width: 160,
        render: (_, record) => {
          // Get all active assignments
          const activeAssignments =
            record.assignments?.filter(
              (assignment) => assignment.status === "ACTIVE"
            ) || [];

          // If no assignments
          if (activeAssignments.length === 0) {
            return (
              <Typography.Text type="secondary" style={{ fontSize: "14px" }}>
                Not Assigned
              </Typography.Text>
            );
          }

          // If only one assignment
          if (activeAssignments.length === 1) {
            const assignedTo = activeAssignments[0].assigned_to;
            return (
              <Space>
                <Avatar
                  src={assignedTo.photo ? `${assignedTo.photo}` : null}
                  icon={!assignedTo.photo && <UserOutlined />}
                  size="small"
                  style={{
                    border: isDarkMode
                      ? "1px solid #303030"
                      : "1px solid #f0f0f0",
                  }}
                />
                <Typography.Text style={{ fontSize: "14px" }}>
                  {`${assignedTo.first_name || ""}${assignedTo.last_name ? " " + assignedTo.last_name : ""
                    }` || assignedTo.username}
                </Typography.Text>
              </Space>
            );
          }

          // If multiple assignments, find lead analyst
          const leadAnalyst = activeAssignments.find(
            (assignment) => assignment.is_lead === true
          );
          const displayAnalyst = leadAnalyst
            ? leadAnalyst.assigned_to
            : activeAssignments[0].assigned_to;

          // Create tooltip content with all assigned analysts
          const tooltipContent = (
            <div className="assigned-analysts-tooltip">
              <div className="assigned-analysts-header">Assigned Analysts:</div>
              {activeAssignments.map((assignment, index) => {
                const analyst = assignment.assigned_to;
                const displayName =
                  `${analyst.first_name || ""}${analyst.last_name ? " " + analyst.last_name : ""
                    }`.trim() || analyst.username;
                return (
                  <div key={index} className="assigned-analyst-item">
                    <Space>
                      <Avatar
                        src={analyst.photo ? `${analyst.photo}` : null}
                        icon={!analyst.photo && <UserOutlined />}
                        size="small"
                      />
                      <span>{displayName}</span>
                      {assignment.is_lead && <Tag color="blue">Lead</Tag>}
                    </Space>
                  </div>
                );
              })}
            </div>
          );

          return (
            <Tooltip title={tooltipContent} placement="topLeft">
              <Space>
                <Avatar
                  src={displayAnalyst.photo ? `${displayAnalyst.photo}` : null}
                  icon={!displayAnalyst.photo && <UserOutlined />}
                  size="small"
                  style={{
                    border: isDarkMode
                      ? "1px solid #303030"
                      : "1px solid #f0f0f0",
                  }}
                />
                <Typography.Text style={{ fontSize: "14px" }}>
                  {`${displayAnalyst.first_name || ""}${displayAnalyst.last_name
                    ? " " + displayAnalyst.last_name
                    : ""
                    }`.trim() || displayAnalyst.username}
                  {activeAssignments.length > 1 && (
                    <span
                      style={{
                        color: isDarkMode ? "#888" : "#666",
                        marginLeft: "4px",
                      }}
                    >
                      +{activeAssignments.length - 1}
                    </span>
                  )}
                </Typography.Text>
              </Space>
            </Tooltip>
          );
        },
      });
    }

    baseColumns.push(
      {
        title: "Incident ID",
        dataIndex: "id",
        key: "id",
        width: 120,
        render: (id, record) => {
          const activeAssignments = record.assignments?.filter(a => a.status === 'ACTIVE') || [];
          const assignment = activeAssignments.find(a => a.priority) || activeAssignments[0];
          const priority = assignment?.priority;

          const getPriorityIcon = (priority) => {
            switch (priority) {
              case 'LOW': return { icon: <FlagOutlined />, color: '#52c41a', tooltip: '🟢 Low Priority - Standard processing time' };
              case 'MEDIUM': return { icon: <ExclamationCircleOutlined />, color: '#fa8c16', tooltip: '🟡 Medium Priority - Elevated attention required' };
              case 'HIGH': return { icon: <WarningOutlined />, color: '#ff4d4f', tooltip: '🔴 High Priority - Urgent response needed' };
              case 'CRITICAL': return { icon: <FireOutlined />, color: '#ff4d4f', tooltip: '🔥 Critical Priority - Immediate action required' };
              default: return null;
            }
          };

          return (
            <Space>
              <Typography.Text strong style={{ fontSize: "14px" }}>
                {record.incident_id || `INC-${String(id).padStart(8, "0")}`}
              </Typography.Text>
              {(() => {
                // Don't show priority for these statuses
                const hidePriorityStatuses = ['ATTEMPT', 'REJECTED', 'REPORT_SUBMITTED', 'COMPLETED'];
                if (hidePriorityStatuses.includes(record.status) || !priority) return null;

                const priorityConfig = getPriorityIcon(priority);
                return priorityConfig ? (
                  <Tooltip title={priorityConfig.tooltip} placement="right">
                    <span
                      style={{
                        color: priorityConfig.color,
                        fontSize: '12px',
                        cursor: 'help',
                        display: 'inline-flex',
                        alignItems: 'center'
                      }}
                    >
                      {priorityConfig.icon}
                    </span>
                  </Tooltip>
                ) : null;
              })()}
              {record.is_confidential && (
                <Tooltip title="Confidential Incident">
                  <LockOutlined style={{ color: "#f5222d", fontSize: "14px" }} />
                </Tooltip>
              )}
              {record.created_by?.role === "IR_ADMIN" && (
                <Tooltip title="Created by IR Admin">
                  <SafetyOutlined
                    style={{ color: "#1890ff", fontSize: "14px" }}
                  />
                </Tooltip>
              )}
              {/* Return indicators for HIGHER_MANAGER */}
              {user?.role === "HIGHER_MANAGER" &&
                record.last_updated_by &&
                (() => {
                  // Do not show for closed statuses
                  const closedStatuses = [
                    "FALSE_POSITIVE",
                    "REJECTED",
                    "COMPLETED",
                    "REPORT_SUBMITTED",
                  ];
                  if (closedStatuses.includes(record.status)) return null;
                  // Returned from SOC Admin
                  if (
                    record.status === "PENDING_SOC_REVIEW" &&
                    record.last_updated_by.role === "SOC_ADMIN"
                  ) {
                    return (
                      <Tooltip title="Returned from SOC Admin">
                        <RollbackOutlined
                          style={{ color: "#eb2f96", fontSize: "14px" }}
                        />
                      </Tooltip>
                    );
                  }
                  // Returned from IR Admin
                  if (
                    record.status === "PENDING_ADMIN_REVIEW" &&
                    record.last_updated_by.role === "IR_ADMIN"
                  ) {
                    return (
                      <Tooltip title="Returned from IR Admin">
                        <RollbackOutlined
                          style={{ color: "#722ed1", fontSize: "14px" }}
                        />
                      </Tooltip>
                    );
                  }
                  // Returned from IR Analyst
                  if (
                    (record.status === "ADMIN_APPROVED" ||
                      record.status === "UNASSIGNED") &&
                    record.last_updated_by.role === "IR_ANALYST"
                  ) {
                    return (
                      <Tooltip title="Returned from IR Analyst">
                        <RollbackOutlined
                          style={{ color: "#fa8c16", fontSize: "14px" }}
                        />
                      </Tooltip>
                    );
                  }
                  return null;
                })()}
            </Space>
          );
        },
      },
      {
        title: "Incident Name",
        dataIndex: "alert_name",
        key: "alert_name",
        width: 300,
        render: (name) => (
          <Typography.Text
            style={{
              fontSize: "14px",
              wordWrap: "break-word",
              whiteSpace: "normal",
            }}
          >
            {name}
          </Typography.Text>
        ),
      },
      {
        title: "Attack Type",
        dataIndex: "attack_type",
        key: "attack_type",
        width: 120,
        render: (attack_type) => (
          <Typography.Text style={{ fontSize: "14px" }}>
            {attack_type || "N/A"}
          </Typography.Text>
        ),
      },
      {
        title: user?.role === "HIGHER_MANAGER" ? "Status" : "Severity",
        dataIndex: user?.role === "HIGHER_MANAGER" ? "status" : "severity",
        key: user?.role === "HIGHER_MANAGER" ? "status" : "severity",
        width: user?.role === "HIGHER_MANAGER" ? 160 : 120,
        render: (value, record) => {
          if (user?.role === "HIGHER_MANAGER") {
            // Status coloring
            let statusText = record.status?.replace("_", " ") || "Unknown";
            if (record.status === "ATTEMPT") statusText = "Attempt";
            let color, textColor;
            switch ((record.status || "").toUpperCase()) {
              case "COMPLETED":
                color = isDarkMode ? "#81c784" : "#4caf50";
                textColor = isDarkMode ? "#222" : "#fff";
                break;
              case "REJECTED":
                color = isDarkMode ? "#e57373" : "#f44336";
                textColor = isDarkMode ? "#fff" : "#fff";
                break;
              case "ATTEMPT":
                color = isDarkMode ? "#ba68c8" : "#9c27b0";
                textColor = isDarkMode ? "#fff" : "#fff";
                break;
              case "PENDING_ADMIN_REVIEW":
                color = isDarkMode ? "#64b5f6" : "#1976d2";
                textColor = isDarkMode ? "#fff" : "#fff";
                break;
              case "ADMIN_APPROVED":
                color = isDarkMode ? "#ffd54f" : "#ffb300";
                textColor = isDarkMode ? "#222" : "#222";
                break;
              case "PENDING_SOC_REVIEW":
                color = isDarkMode ? "#90caf9" : "#2196f3";
                textColor = isDarkMode ? "#222" : "#fff";
                break;
              case "IN_PROGRESS":
                color = isDarkMode ? "#4dd0e1" : "#00bcd4";
                textColor = isDarkMode ? "#222" : "#fff";
                break;
              case "ASSIGNED":
                color = isDarkMode ? "#a1887f" : "#795548";
                textColor = isDarkMode ? "#fff" : "#fff";
                break;
              case "REPORT_SUBMITTED":
                color = isDarkMode ? "#aed581" : "#8bc34a";
                textColor = isDarkMode ? "#222" : "#222";
                break;
              default:
                color = isDarkMode ? "#90a4ae" : "#757575";
                textColor = isDarkMode ? "#fff" : "#fff";
            }
            return (
              <Tag
                style={{
                  fontSize: "11px",
                  padding: "1px 8px",
                  borderRadius: "4px",
                  textTransform: "uppercase",
                  fontWeight: 500,
                  backgroundColor: color,
                  color: textColor,
                  border: "none",
                  whiteSpace: "normal",
                  width: 120,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                }}
              >
                {(() => {
                  if (user?.role === "HIGHER_MANAGER") {
                    if (record.status === "PENDING_ADMIN_REVIEW")
                      return "SOC ADMIN REVIEW";
                    if (record.status === "ADMIN_APPROVED") return "UNASSIGNED";
                  }
                  return statusText;
                })()}
              </Tag>
            );
          } else {
            // Severity coloring
            let color, textColor;
            switch ((record.severity || "").toUpperCase()) {
              case "CRITICAL":
                color = isDarkMode ? "#e57373" : "#f44336";
                textColor = isDarkMode ? "#fff" : "#fff";
                break;
              case "HIGH":
                color = isDarkMode ? "#ffb74d" : "#ff9800";
                textColor = isDarkMode ? "#222" : "#fff";
                break;
              case "MEDIUM":
                color = isDarkMode ? "#fff176" : "#ffeb3b";
                textColor = isDarkMode ? "#222" : "#222";
                break;
              case "LOW":
                color = isDarkMode ? "#81c784" : "#4caf50";
                textColor = isDarkMode ? "#222" : "#fff";
                break;
              default:
                color = isDarkMode ? "#90a4ae" : "#757575";
                textColor = isDarkMode ? "#fff" : "#fff";
            }
            return (
              <Tag
                style={{
                  fontSize: "11px",
                  padding: "1px 8px",
                  borderRadius: "4px",
                  textTransform: "uppercase",
                  fontWeight: 500,
                  backgroundColor: color,
                  color: textColor,
                  border: "none",
                  whiteSpace: "normal",
                  width: 80,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                }}
              >
                {record.severity || "N/A"}
              </Tag>
            );
          }
        },
      },
      // For HIGHER_MANAGER, add a separate Severity column after the above
      ...(user?.role === "HIGHER_MANAGER"
        ? [
          {
            title: "Severity",
            dataIndex: "severity",
            key: "severity_column",
            width: 80,
            render: (severity) => {
              let color, textColor;
              switch ((severity || "").toUpperCase()) {
                case "CRITICAL":
                  color = isDarkMode ? "#e57373" : "#f44336";
                  textColor = isDarkMode ? "#fff" : "#fff";
                  break;
                case "HIGH":
                  color = isDarkMode ? "#ffb74d" : "#ff9800";
                  textColor = isDarkMode ? "#222" : "#fff";
                  break;
                case "MEDIUM":
                  color = isDarkMode ? "#fff176" : "#ffeb3b";
                  textColor = isDarkMode ? "#222" : "#222";
                  break;
                case "LOW":
                  color = isDarkMode ? "#81c784" : "#4caf50";
                  textColor = isDarkMode ? "#222" : "#fff";
                  break;
                default:
                  color = isDarkMode ? "#90a4ae" : "#757575";
                  textColor = isDarkMode ? "#fff" : "#fff";
              }
              return (
                <Tag
                  style={{
                    fontSize: "11px",
                    padding: "0 4px", // reduce padding
                    borderRadius: "4px",
                    textTransform: "uppercase",
                    fontWeight: 500,
                    backgroundColor: color,
                    color: textColor,
                    border: "none",
                    width: 80,
                    minWidth: 80,
                    maxWidth: 80,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    margin: 0, // remove margin
                  }}
                >
                  {severity || "N/A"}
                </Tag>
              );
            },
          },
        ]
        : []),
      // Always show Incident Date, even for HIGHER_MANAGER
      {
        title: "Incident Date",
        dataIndex: "date",
        key: "date",
        width: 120,
        render: (date) => (
          <Typography.Text style={{ fontSize: "14px" }}>
            {date ? moment(date).format("MMM DD, YYYY") : "N/A"}
          </Typography.Text>
        ),
      }
    );

    baseColumns.push({
      title: "Action",
      key: "action",
      width: 80,
      fixed: "right",
      align: "center",
      render: (_, record) => getActionButtons(record),
    });

    return baseColumns;
  };

  const handlePaginationChange = (pagination) => {
    setPagination({
      current: pagination.current,
      pageSize: pagination.pageSize,
      total: pagination.total,
    });
  };

  const handleSubmitInitialReport = (record) => {
    setSelectedIncident(record);
    setIsInitialReportModalVisible(true);
  };

  const handleSubmitFinalReport = (record) => {
    setSelectedIncident(record);
    setIsFinalReportModalVisible(true);
    // Ensure assign modal is closed
    setAssignModalVisible(false);
  };

  const handleReturnToInProgress = async (incidentId) => {
    try {
      await api.post(`/incidents/incident_list_role_based/${incidentId}/return_to_inprogress/`);
      setIncidents((prev) => prev.filter((inc) => inc.id !== incidentId));
      setPagination((prev) => ({
        ...prev,
        total: prev.total - 1,
      }));
      refreshSidebarCounts();
      message.success("Incident returned to In Progress");
    } catch (error) {
      message.error("Failed to return incident to In Progress");
    }
  };

  const handleEscalate = async (incidentId) => {
    try {
      await api.post(`/incidents/incident_list_role_based/${incidentId}/escalate/`);
      setIncidents((prev) => prev.filter((inc) => inc.id !== incidentId));
      setPagination((prev) => ({
        ...prev,
        total: prev.total - 1,
      }));
      refreshSidebarCounts();
      message.success("Incident escalated successfully");
    } catch (error) {
      message.error("Failed to escalate incident");
    }
  };

  // After any action, refresh sidebar counts
  const refreshSidebarCounts = () => {
    queryClient.invalidateQueries(["incidents", "sidebar_counts", user?.id]);
  };

  const handleImport = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await api.post("/incidents/import/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      message.success(
        `Imported: ${response.data.created}, Errors: ${response.data.errors.length}`
      );
      // Optionally refresh incidents after import
      if (typeof fetchIncidents === "function") fetchIncidents();
    } catch (err) {
      message.error("Import failed");
    }
  };

  const handleChangePriority = (record) => {
    setSelectedPriorityIncident(record);
    setNewPriority(null);
    setNewUrgency(null);
    setNewImpact(null);
    setClearedPriority(false);
    setPriorityModalVisible(true);
  };

  const handlePriorityUpdate = async () => {
    // If user cleared, allow submitting clears
    if (!newPriority && !clearedPriority) {
      message.warning('Please select a priority level');
      return;
    }
    try {
      const body = clearedPriority
        ? { incident_id: selectedPriorityIncident.id, priority: 'NONE', urgency: 'NONE', impact: 'NONE' }
        : { incident_id: selectedPriorityIncident.id, priority: newPriority, urgency: newUrgency, impact: newImpact };
      await api.patch(`/incident-assignments/update_priority/`, body);
      setRefreshTrigger(prev => prev + 1);
      setPriorityModalVisible(false);
      setNewPriority(null);
      setNewUrgency(null);
      setNewImpact(null);
      setClearedPriority(false);
      message.success('Priority updated successfully');
    } catch (error) {
      message.error('Failed to update priority');
    }
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: isDarkMode ? "#177ddc" : "#1890ff",
          colorBgContainer: isDarkMode ? "#141414" : "#ffffff",
          colorBgElevated: isDarkMode ? "#1f1f1f" : "#ffffff",
          colorText: isDarkMode ? "#d9d9d9" : "rgba(0, 0, 0, 0.88)",
          colorBorderSecondary: isDarkMode ? "#303030" : "#f0f0f0",
          fontFamily:
            "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        },
        components: {
          Table: {
            colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
            headerBg: isDarkMode ? "#262626" : "#fafafa",
            headerColor: isDarkMode ? "#e0e0e0" : "rgba(0, 0, 0, 0.88)",
            rowHoverBg: isDarkMode ? "#303030" : "#f5f5f5",
            borderColor: isDarkMode ? "#303030" : "#f0f0f0",
          },
          Card: {
            colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
            colorBorderSecondary: isDarkMode ? "#303030" : "#f0f0f0",
          },
          Button: {
            colorPrimary: isDarkMode ? "#177ddc" : "#1890ff",
            colorPrimaryHover: isDarkMode ? "#3c9ae8" : "#40a9ff",
          },
          Select: {
            colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
            colorBgElevated: isDarkMode ? "#1f1f1f" : "#ffffff",
            colorBorder: isDarkMode ? "#424242" : "#d9d9d9",
          },
          DatePicker: {
            colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
            colorBgElevated: isDarkMode ? "#1f1f1f" : "#ffffff",
            colorBorder: isDarkMode ? "#424242" : "#d9d9d9",
          },
        },
      }}
    >
      <div
        className={`incident-list-container ${isDarkMode ? "dark-mode" : ""}`}
      >
        <Card
          className="incident-list-header-card"
          bordered={true}
          style={{
            marginBottom: 24,
            borderRadius: 12,
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.09)",
            border: isDarkMode ? "1px solid #303030" : "1px solid #f0f0f0",
          }}
        >
          <div className="incident-list-header">
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <AppstoreOutlined
                style={{
                  fontSize: "22px",
                  color: isDarkMode ? "#8c8c8c" : "#8c8c8c",
                }}
              />
              <Typography.Title
                level={2}
                style={{
                  margin: 0,
                  color: isDarkMode ? "#d9d9d9" : "#595959",
                  fontWeight: 500,
                  fontSize: "24px",
                  letterSpacing: "-0.02em",
                }}
              >
                Incident List
              </Typography.Title>
            </div>
            <Space>
              <Input
                placeholder="Search incidents..."
                prefix={<SearchOutlined />}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                style={{ minWidth: 200 }}
                id="tour-case-search"
              />
              {user?.role !== 'HIGHER_MANAGER' && (
                <>
                  <Select
                    value={orderBy}
                    onChange={setOrderBy}
                    style={{ width: 140 }}
                    placeholder="Order by"
                    id="tour-case-orderby"
                  >
                    <Option value="updated_at">orderbyUpdatedDate</Option>
                    <Option value="created_at">orderbyCreatedDate</Option>
                  </Select>
                  <Button
                    id="tour-case-orderdirection"
                    icon={orderDirection === 'desc' ? <SortDescendingOutlined /> : <SortAscendingOutlined />}
                    onClick={() => setOrderDirection(prev => prev === 'desc' ? 'asc' : 'desc')}
                    style={{ borderRadius: 6 }}
                    title={orderDirection === 'desc' ? 'Newest First' : 'Oldest First'}
                  >
                    {orderDirection === 'desc' ? 'Newest' : 'Oldest'}
                  </Button>
                </>
              )}
              <Button
                icon={<FilterOutlined />}
                onClick={toggleFilters}
                type={showFilters ? "primary" : "default"}
                style={{
                  borderRadius: 6,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
                id="tour-case-filters-toggle"
              >
                Filters
              </Button>
              {['SUPER_USER', 'SOC_ADMIN', 'IR_ADMIN', 'HIGHER_MANAGER'].includes(user?.role) && (
                <Button
                  icon={<ExportOutlined />}
                  onClick={handleExport}
                  style={{
                    borderRadius: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                  id="tour-case-export"
                >
                  Export
                </Button>
              )}
              {['SUPER_USER', 'SOC_ADMIN', 'IR_ADMIN', 'HIGHER_MANAGER'].includes(user?.role) && (
                <Button
                  icon={<FileWordOutlined />}
                  onClick={handleGenerateReport}
                  style={{
                    borderRadius: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                  id="tour-case-generate-report"
                >
                  Generate Report
                </Button>
              )}
            </Space>
          </div>
        </Card>

        {showFilters && (
          <Card
            className="incident-list-header-card"
            bordered={true}
            style={{
              marginBottom: 24,
              borderRadius: 12,
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.09)",
              border: isDarkMode ? "1px solid #303030" : "1px solid #f0f0f0",
            }}
            id="tour-case-filters"
          >
            <div style={{ marginBottom: 16 }}>
              <FilterOutlined style={{ marginRight: 8 }} />
              <Typography.Text strong style={{ fontSize: 16 }}>Filter By</Typography.Text>
            </div>
            <div
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <RangePicker
                style={{ minWidth: 280 }}
                value={dateRange}
                onChange={setDateRange}
                placeholder={["Start Date", "End Date"]}
                format="DD MMM YYYY"
              />
              <Select
                style={{ minWidth: 180 }}
                placeholder="Attack Type"
                allowClear
                showSearch
                optionFilterProp="children"
                onChange={setIncidentType}
                value={incidentType}
                suffixIcon={<SearchOutlined />}
              >
                {attackTypes.map(type => (
                  <Option key={type} value={type}>{type}</Option>
                ))}
              </Select>
              <Select
                style={{ minWidth: 180 }}
                placeholder="Severity"
                allowClear
                onChange={(value) => setSeverityFilter(value)}
                value={severityFilter}
                suffixIcon={<SearchOutlined />}
              >
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((severity) => (
                  <Option key={severity} value={severity}>
                    {severity}
                  </Option>
                ))}
              </Select>
              {user?.role !== "SOC_ANALYST" && (
                <Select
                  style={{ minWidth: 180 }}
                  placeholder="Created By"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  value={createdByFilter}
                  onChange={setCreatedByFilter}
                  suffixIcon={<SearchOutlined />}
                >
                  {allUsers
                    .filter(
                      (u) =>
                        u.role === "SOC_ANALYST" || u.role === "IR_ADMIN"
                    )
                    .map((u) => (
                      <Option key={u.id} value={u.id}>
                        {u.first_name || u.last_name
                          ? `${u.first_name || ""} ${u.last_name || ""
                            }`.trim()
                          : u.username}
                      </Option>
                    ))}
                </Select>
              )}
              {user?.role !== "IR_ANALYST" && (
                <Select
                  style={{ minWidth: 180 }}
                  placeholder="Assigned To"
                  allowClear
                  showSearch
                  optionFilterProp="children"
                  value={assignedToFilter}
                  onChange={setAssignedToFilter}
                  suffixIcon={<SearchOutlined />}
                >
                  {allUsers
                    .filter((u) => u.role === "IR_ANALYST")
                    .map((u) => (
                      <Option key={u.id} value={u.id}>
                        {u.first_name || u.last_name
                          ? `${u.first_name || ""} ${u.last_name || ""
                            }`.trim()
                          : u.username}
                      </Option>
                    ))}
                </Select>
              )}
              <Select
                style={{ width: 180 }}
                placeholder="Asset Name"
                allowClear
                showSearch
                optionFilterProp="children"
                value={assetNameFilter}
                onChange={setAssetNameFilter}
                suffixIcon={<SearchOutlined />}
              >
                {assetNames.map(name => (
                  <Option key={name} value={name}>{name}</Option>
                ))}
              </Select>
              <Select
                style={{ width: 180 }}
                placeholder="Attack Origin"
                allowClear
                showSearch
                optionFilterProp="children"
                value={attackOriginFilter}
                onChange={setAttackOriginFilter}
                suffixIcon={<SearchOutlined />}
              >
                {attackOrigins.map(origin => (
                  <Option key={origin} value={origin}>{origin}</Option>
                ))}
              </Select>
              <Select
                style={{ width: 180 }}
                placeholder="HTTP Status"
                allowClear
                showSearch
                optionFilterProp="children"
                value={httpStatusFilter}
                onChange={setHttpStatusFilter}
                suffixIcon={<SearchOutlined />}
              >
                {httpStatuses.map(status => (
                  <Option key={status} value={status}>{status}</Option>
                ))}
              </Select>
              <Select
                style={{ minWidth: 180 }}
                placeholder="Status"
                allowClear
                showSearch
                optionFilterProp="children"
                value={statusFilter}
                onChange={setStatusFilter}
                suffixIcon={<SearchOutlined />}
              >
                {statusOptions.map((status) => (
                  <Option key={status.value} value={status.value}>
                    {status.label}
                  </Option>
                ))}
              </Select>
              {statusFilter === 'ATTEMPT' && (
                <Select
                  style={{ minWidth: 180 }}
                  placeholder="Attempt Report"
                  allowClear
                  value={attemptWithReportFilter}
                  onChange={setAttemptWithReportFilter}
                  suffixIcon={<SearchOutlined />}
                >
                  <Option value="true">With Report</Option>
                  <Option value="false">No Report</Option>
                </Select>
              )}
              <Button
                type="primary"
                onClick={() => {
                  setPagination(prev => ({ ...prev, current: 1 }));
                  message.success("Filters applied");
                }}
                style={{ borderRadius: 6 }}
              >
                Apply
              </Button>
              <Button
                onClick={resetFilters}
                icon={<ReloadOutlined />}
                style={{ borderRadius: 6 }}
              >
                Reset
              </Button>
            </div>
          </Card>
        )}

        <Card
          className="incidents-table-card"
          bordered={true}
          bodyStyle={{ padding: 0 }}
          style={{
            borderRadius: 12,
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.09)",
            border: isDarkMode ? "1px solid #303030" : "1px solid #f0f0f0",
            overflow: "hidden",
          }}
          id="tour-case-table"
        >
          <Table
            columns={getColumns()}
            dataSource={incidents}
            pagination={{
              ...pagination,
              showTotal: (total, range) =>
                `Showing ${range[0]}-${range[1]} of ${total}`,
              showSizeChanger: true,
              pageSizeOptions: ["10", "20", "50"],
              position: ["bottomRight"],
              style: { padding: "16px 24px" },
            }}
            loading={loading}
            onChange={handlePaginationChange}
            rowKey="id"
            size="middle"
            scroll={{ x: 1300 }}
          />
        </Card>

        <ViewIncidentModal
          visible={viewModalVisible}
          incident={incidentDetail}
          isLoading={isLoadingDetail}
          onCancel={() => {
            setViewModalVisible(false);
            setSelectedIncident(null);
            setViewingIncident(null);
          }}
          onIncidentUpdate={() => setRefreshTrigger(prev => prev + 1)}
        />

        {user?.role === "IR_ADMIN" && (
          <AssignIncidentModal
            visible={assignModalVisible}
            incident={selectedIncident}
            onCancel={() => {
              setAssignModalVisible(false);
              setSelectedIncident(null);
            }}
            onSuccess={() => {
              handleAssignSuccess();
              // Trigger refresh
              setRefreshTrigger(prev => prev + 1);
            }}
            isDarkMode={isDarkMode}
            context="list"
          />
        )}

        {user?.role === "IR_ANALYST" && (
          <>
            <SubmitInitialReportModal
              visible={isInitialReportModalVisible}
              incident={selectedIncident}
              onCancel={() => {
                setIsInitialReportModalVisible(false);
                setSelectedIncident(null);
              }}
              onSuccess={() => {
                setIsInitialReportModalVisible(false);
                // Update the selected incident's report status immediately
                if (selectedIncident) {
                  const updatedIncident = {
                    ...selectedIncident,
                    initial_report_submitted: true,
                  };
                  setIncidents((prev) =>
                    prev.map((inc) =>
                      inc.id === selectedIncident.id ? updatedIncident : inc
                    )
                  );
                  setPagination((prev) => ({
                    ...prev,
                    total: prev.total - 1,
                  }));
                }
                setSelectedIncident(null);
              }}
              isDarkMode={isDarkMode}
            />
            <SubmitFinalReportModal
              visible={isFinalReportModalVisible}
              incident={selectedIncident}
              onCancel={() => {
                setIsFinalReportModalVisible(false);
                setSelectedIncident(null);
              }}
              onSuccess={() => {
                setIsFinalReportModalVisible(false);
                // Update the selected incident's report status immediately
                if (selectedIncident) {
                  const updatedIncident = {
                    ...selectedIncident,
                    final_report_submitted: true,
                  };
                  setIncidents((prev) =>
                    prev.map((inc) =>
                      inc.id === selectedIncident.id ? updatedIncident : inc
                    )
                  );
                  setPagination((prev) => ({
                    ...prev,
                    total: prev.total - 1,
                  }));
                }
                setSelectedIncident(null);
              }}
              isDarkMode={isDarkMode}
            />
          </>
        )}
        {/* Import CSV button for SUPER_USER */}
        {user?.role === "SUPER_USER" && (
          <Upload
            accept=".csv"
            showUploadList={false}
            customRequest={({ file }) => handleImport(file)}
          >
            <Button icon={<UploadOutlined />}>Import CSV</Button>
          </Upload>
        )}

        {/* Priority Change Modal */}
        <Modal
          title="Change Priority"
          open={priorityModalVisible}
          onCancel={() => setPriorityModalVisible(false)}
          footer={[
            <Button key="cancel" onClick={() => setPriorityModalVisible(false)}>
              Cancel
            </Button>,
            <Button key="clear" onClick={() => {
              // Match Assign modal: only clear local selections, no immediate submit
              setNewPriority(null);
              setNewUrgency(null);
              setNewImpact(null);
              setClearedPriority(true);
            }}>Clear Priority</Button>,
            <Button
              key="update"
              type="primary"
              onClick={handlePriorityUpdate}
            >
              Update Priority
            </Button>
          ]}
          width={500}
        >
          {selectedPriorityIncident && (
            <div>
              {(() => {
                const active = (selectedPriorityIncident.assignments || []).filter(a => a.status === 'ACTIVE');
                const chosen = active.find(a => a.priority) || active[0] || {};
                const initUrgency = clearedPriority ? null : (chosen?.urgency || null);
                const initImpact = clearedPriority ? null : (chosen?.impact || null);
                const initPriority = clearedPriority ? null : (chosen?.priority || null);
                return (
                  <PriorityGridCalculator
                    key={`hm-${selectedPriorityIncident.id}-${clearedPriority ? 'cleared' : (initPriority || 'np')}`}
                    onPriorityChange={(p) => setNewPriority(p)}
                    onPriorityDataChange={({ impact, urgency }) => {
                      setNewImpact(impact);
                      setNewUrgency(urgency);
                    }}
                    initialUrgency={initUrgency}
                    initialImpact={initImpact}
                    initialPriority={initPriority}
                  />
                );
              })()}
            </div>
          )}
        </Modal>
        <ReportGenerationModal
          open={reportModalVisible}
          onCancel={() => setReportModalVisible(false)}
          filters={{
            dateRange,
            severityFilter,
            incidentType,
            statusFilter,
            createdByFilter,
            assignedToFilter,
            assetNameFilter,
            attackOriginFilter,
            httpStatusFilter,
            attemptWithReportFilter,
            searchQuery,
          }}
        />
      </div>
    </ConfigProvider>
  );
};

export default IncidentList;

