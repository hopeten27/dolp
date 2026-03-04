import React, { useState, useEffect, useContext } from "react";
import {
  Table,
  Card,
  Space,
  Tag,
  Button,
  Input,
  Select,
  Tooltip,
  Typography,
  Empty,
  DatePicker,
  Avatar,
  message,
  ConfigProvider,
  theme,
} from "antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchUsers } from "../../services/userUtils";

const { RangePicker } = DatePicker;
import {
  EyeOutlined,
  SearchOutlined,
  InboxOutlined,
  FilterOutlined,
  ReloadOutlined,
  UserOutlined,
  ExportOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { AuthContext } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useIncidentUpdate } from "../../context/IncidentUpdateContext";
import ViewIncidentModal from "../modals/ViewIncidentModal";
import ReportGenerationModal from "./ReportGenerationModal";
import moment from "moment";
import api from "../../api";
import "../../styles/IncidentList.css";

const { Title } = Typography;
const { Option } = Select;

const Archive = () => {
  const { user, isAuthenticated } = useContext(AuthContext);
  const { isDarkMode } = useTheme();

  // Add state for all filters
  const [dateRange, setDateRange] = useState([null, null]);
  const [incidentType, setIncidentType] = useState(null);
  const [severityFilter, setSeverityFilter] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);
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
  const [backendIncidents, setBackendIncidents] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  });
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [orderBy, setOrderBy] = useState('updated_at'); // default to updated_at
  const [orderDirection, setOrderDirection] = useState('desc'); // default to desc

  // Fetch users on component mount
  useEffect(() => {
    fetchUsers().then(setAllUsers).catch(() => setAllUsers([]));
  }, []);

  // Fetch archived filter options only when filters are shown
  useEffect(() => {
    if (showFilters && attackTypes.length === 0) {
      api.get('/incidents/archived_filter_options/')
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
  }, [showFilters]);

  // Debounce search input for live search
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchQuery(searchInput);
      setPagination(prev => ({ ...prev, current: 1 }));
    }, 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch paginated archived incidents from backend (all filters/search sent as query params)
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    let queryParams = new URLSearchParams();
    if (dateRange && dateRange[0] && dateRange[1]) {
      queryParams.append("start_date", dateRange[0].format("YYYY-MM-DD"));
      queryParams.append("end_date", dateRange[1].add(1, 'day').format("YYYY-MM-DD"));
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
    if (searchQuery) { queryParams.append("q", searchQuery); }
    if (orderBy) { queryParams.append("order_by", orderBy); }
    if (orderDirection) { queryParams.append("order_direction", orderDirection); }
    queryParams.append("page", pagination.current);
    queryParams.append("page_size", pagination.pageSize);
    const apiUrl = `/incidents/archived_incidents/?${queryParams.toString()}`;
    api.get(apiUrl).then(response => {
      const results = response.data.results || response.data;
      setBackendIncidents(results);
      setPagination(prev => ({
        ...prev,
        total: response.data.count || results.length,
      }));
    }).catch(() => setBackendIncidents([])).finally(() => setLoading(false));
  }, [user, pagination.current, pagination.pageSize, dateRange, severityFilter, incidentType, statusFilter, createdByFilter, assignedToFilter, assetNameFilter, attackOriginFilter, httpStatusFilter, attemptWithReportFilter, searchQuery, orderBy, orderDirection]);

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
      link.setAttribute('download', `archived-incidents-export-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      message.success("Archived incidents exported successfully");
    } catch (error) {
      message.error("Export failed");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: "Incident ID",
      dataIndex: "id",
      key: "id",
      width: 120,
      render: (id, record) => (
        <Typography.Text strong style={{ fontSize: "14px" }}>
          {record.incident_id || `INC-${String(id).padStart(8, "0")}`}
        </Typography.Text>
      ),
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
            whiteSpace: "normal"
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
          {attack_type || "Security Alert"}
        </Typography.Text>
      ),
    },
    {
      title: "Severity",
      dataIndex: "severity",
      key: "severity",
      width: 120,
      render: (severity) => {
        let color, textColor;
        switch ((severity || '').toUpperCase()) {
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
              width: 80, // fixed width for all severities
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center"
            }}
          >
            {severity}
          </Tag>
        );
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (status) => {
        let statusText = status?.replace("_", " ") || "Unknown";
        if (status === "ATTEMPT") statusText = "Attempt";
        let color, textColor;
        switch ((status || '').toUpperCase()) {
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
              width: 80, // fixed width for all statuses
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center"
            }}
          >
            {statusText}
          </Tag>
        );
      },
    },
    {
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
          const displayName = assignedTo
            ? `${assignedTo.first_name || ""}${assignedTo.last_name ? " " + assignedTo.last_name : ""}`.trim()
            : "";
          return (
            <Typography.Text style={{ fontSize: "14px" }}>
              {displayName || assignedTo?.username || "Unknown"}
            </Typography.Text>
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
          <div>
            <div style={{ fontWeight: "bold", marginBottom: "5px" }}>
              Assigned Analysts:
            </div>
            {activeAssignments.map((assignment, index) => {
              const analyst = assignment.assigned_to;
              return (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <Avatar
                    src={analyst?.photo ? `${analyst.photo}` : null}
                    icon={!analyst?.photo && <UserOutlined />}
                    size="small"
                    style={{ marginRight: "8px" }}
                  />
                  <span>
                    {(() => {
                      const name = analyst
                        ? `${analyst.first_name || ""}${analyst.last_name ? " " + analyst.last_name : ""}`.trim()
                        : "";
                      return name || analyst?.username || "Unknown";
                    })()}
                    {assignment.is_lead && " (Lead)"}
                  </span>
                </div>
              );
            })}
          </div>
        );

        return (
          <Tooltip title={tooltipContent} placement="right">
            <Typography.Text style={{ fontSize: "14px" }}>
              {(() => {
                const name = displayAnalyst
                  ? `${displayAnalyst.first_name || ""}${displayAnalyst.last_name ? " " + displayAnalyst.last_name : ""}`.trim()
                  : "";
                return name || displayAnalyst?.username || "Unknown";
              })()}
              {activeAssignments.length > 1 &&
                ` +${activeAssignments.length - 1}`}
            </Typography.Text>
          </Tooltip>
        );
      },
    },
    {
      title: "Created By",
      dataIndex: "created_by",
      key: "created_by",
      width: 120,
      render: (created_by) => {
        if (created_by?.first_name || created_by?.last_name) {
          return (
            <Typography.Text style={{ fontSize: "14px" }}>
              {`${created_by.first_name || ''} ${created_by.last_name || ''}`.trim()}
            </Typography.Text>
          );
        }
        return (
          <Typography.Text style={{ fontSize: "14px" }}>
            {created_by?.username || 'Unknown'}
          </Typography.Text>
        );
      },
    },
    {
      title: "Action",
      key: "action",
      width: 80,
      fixed: "right",
      align: "center",
      render: (_, record) => (
        <Tooltip title="View Details">
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={async () => {
              try {
                const response = await api.get(`/incidents/archived_incident_detail/${record.id}/`);
                setSelectedIncident(response.data);
                setViewModalVisible(true);
              } catch (error) {
                console.error('Failed to fetch archived incident details:', error);
              }
            }}
            className="action-button"
          />
        </Tooltip>
      ),
    },
  ];

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <div
        className="incident-list-container"
        data-theme={isDarkMode ? "dark" : "light"}
      >
        <Card
          className="incident-list-header-card"
          style={{
            marginBottom: 16,
            borderRadius: 12,
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.09)",
            border: isDarkMode ? "1px solid #303030" : "1px solid #f0f0f0",
          }}
        >
          <div className="incident-list-header">
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <InboxOutlined
                style={{
                  fontSize: "22px",
                  color: "#8c8c8c",
                }}
              />
              <Title
                level={2}
                style={{
                  margin: 0,
                  color: isDarkMode ? "#d9d9d9" : "#595959",
                  fontWeight: 500,
                  fontSize: "24px",
                  letterSpacing: "-0.02em",
                }}
              >
                Archive
              </Title>
            </div>
            <Space>
              <Input
                placeholder="Search archived incidents..."
                prefix={<SearchOutlined />}
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                style={{ minWidth: 200 }}
                id="tour-archive-search"
              />
              <Select
                id="tour-archive-orderby"
                value={orderBy}
                onChange={setOrderBy}
                style={{ width: 140 }}
                placeholder="Order by"
              >
                <Option value="updated_at">orderbyUpdatedDate</Option>
                <Option value="created_at">orderbyCreatedDate</Option>
              </Select>
              <Button
                id="tour-archive-orderdirection"
                icon={orderDirection === 'desc' ? <SortDescendingOutlined /> : <SortAscendingOutlined />}
                onClick={() => setOrderDirection(prev => prev === 'desc' ? 'asc' : 'desc')}
                style={{ borderRadius: 6 }}
                title={orderDirection === 'desc' ? 'Newest First' : 'Oldest First'}
              >
                {orderDirection === 'desc' ? 'Newest' : 'Oldest'}
              </Button>
              <Button
                icon={<FilterOutlined />}
                onClick={() => setShowFilters(!showFilters)}
                style={{ borderRadius: 6 }}
                id="tour-archive-filters-toggle"
              >
                Filters
              </Button>
              {['SUPER_USER', 'SOC_ADMIN', 'IR_ADMIN', 'HIGHER_MANAGER'].includes(user?.role) && (
                <>
                  <Button
                    icon={<FileTextOutlined />}
                    onClick={() => setReportModalVisible(true)}
                    style={{
                      borderRadius: 6,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                    id="tour-archive-generate-report"
                  >
                    Generate Report
                  </Button>
                  <Button
                    icon={<ExportOutlined />}
                    onClick={handleExport}
                    style={{
                      borderRadius: 6,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                    id="tour-archive-export"
                  >
                    Export
                  </Button>
                </>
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
            id="tour-archive-filters"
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
                onClick={() => {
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
                  setPagination(prev => ({ ...prev, current: 1 }));
                  message.success("Filters have been reset");
                }}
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
        >
          <Table
            columns={columns}
            dataSource={backendIncidents}
            rowKey="id"
            loading={loading}
            id="tour-archive-table"
            pagination={{
              ...pagination,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) => `Showing ${range[0]}-${range[1]} of ${total} archived incidents`,
              pageSizeOptions: ["10", "20", "50"],
              position: ["bottomRight"],
              style: { padding: "16px 24px" },
            }}
            size="middle"
            scroll={{ x: 1300 }}
            rowClassName={() => isDarkMode ? "dark-mode-row" : "light-mode-row"}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={<span style={{ color: isDarkMode ? "#a0a0a0" : "#999" }}>No archived incidents found</span>}
                />
              ),
            }}
            onChange={(pagination) => setPagination({
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
            })}
          />
        </Card>

        <ViewIncidentModal
          visible={viewModalVisible}
          incident={selectedIncident}
          onCancel={() => {
            setViewModalVisible(false);
            setSelectedIncident(null);
          }}
          hideRemarks={true}
          isArchivePage={true}
        />

        <ReportGenerationModal
          open={reportModalVisible}
          onCancel={() => setReportModalVisible(false)}
          filters={{
            dateRange,
            incidentType,
            severityFilter,
            statusFilter,
            createdByFilter,
            assignedToFilter,
            assetNameFilter,
            attackOriginFilter,
            httpStatusFilter,
            attemptWithReportFilter,
            searchQuery
          }}
        />
      </div>
    </ConfigProvider>
  );
};

export default Archive;
