import React, { useState, useContext } from "react";
import {
  Table,
  Tag,
  Space,
  Button,
  Tooltip,
  Popconfirm,
  ConfigProvider,
  theme,
  Avatar,
  Typography,
  message,
} from "antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EditOutlined,
  DeleteOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  StopOutlined,
  UserOutlined,
  LockOutlined,
  SafetyOutlined,
  UserSwitchOutlined,
  UserAddOutlined,
  RollbackOutlined,
  FlagOutlined,
  ExclamationCircleOutlined,
  WarningOutlined,
  FireOutlined,
} from "@ant-design/icons";
import {
  escalateIncident,
  deleteIncident,
  approveIncident,
  closeIncident,
  revertToReview,
  escalateToAssigned, 
  revertToSocReview
} from "../../services/incidentUtils";
import AssignIncidentModal from "../modals/AssignIncidentModal";
import RejectIncidentModal from "../modals/RejectIncidentModal";
import ProcessIncidentModal from "../modals/ProcessIncidentModal";
import { useTheme } from "../../context/ThemeContext";
import { useIncidentUpdate } from "../../context/IncidentUpdateContext";
import moment from "moment";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api";
import { useIncidentPanelBadge } from '../../context/IncidentPanelBadgeContext';

const IncidentTable = ({
  incidents,
  loading,
  pagination,
  onPaginationChange,
  onEdit,
  onView,
  onEditModalOpen,
  onViewModalOpen,
  onRefresh,
  activeTab,
}) => {
  const { isDarkMode } = useTheme();
  const { triggerUpdate } = useIncidentUpdate();
  const [isRejectModalVisible, setIsRejectModalVisible] = useState(false);
  const [isProcessModalVisible, setIsProcessModalVisible] = useState(false);
  const [isAssignModalVisible, setIsAssignModalVisible] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [isRevertModalVisible, setIsRevertModalVisible] = useState(false);
  const { user } = useContext(AuthContext);
  const { refetchBadgeCount } = useIncidentPanelBadge();
  const queryClient = useQueryClient();

  const handleViewIncident = async (record) => {
    setSelectedIncident(record);
    try {
      // Always fetch fresh data when viewing
      const response = await api.get(`/incidents/${record.id}/`);
      const freshData = response.data;
      onView(freshData);
    } catch (error) {
      if (
        !(
          error.response?.status === 401 ||
          error.message === 'Network Error' ||
          (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
        )
      ) {
        // Fallback to record data if fetch fails
        onView(record);
      }
    }
    onViewModalOpen();
  };

  const handleRevert = (record) => {
    revertToReview(record.id, null, [], () => {
      onRefresh();
      triggerUpdate();
      refetchBadgeCount();
      queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
    });
  };


  const handleAccept = async (record) => {
    try {
      const response = await api.post(`/incidents/${record.id}/process/`, {
        decision: 'ACCEPTED',
        content: ''
      });
      onRefresh();
      triggerUpdate();
      refetchBadgeCount();
      queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
    } catch (error) {
      if (
        !(
          error.response?.status === 401 ||
          error.message === 'Network Error' ||
          (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
        )
      ) {
        console.error('Error accepting incident:', error);
      }
    }
  };

  const handleFalsePositive = (record) => {
    setSelectedIncident({...record, preselectedDecision: 'ATTEMPT'});
    setIsProcessModalVisible(true);
  };

  const handleAssign = (record) => {
    setSelectedIncident(record);
    setIsAssignModalVisible(true);
  };

  const handleEscalate = async (incidentId) => {
    try {
      await escalateIncident(incidentId, () => {
        onRefresh();
        triggerUpdate();
        refetchBadgeCount();
        queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
      });
    } catch (error) {
      if (
        !(
          error.response?.status === 401 ||
          error.message === 'Network Error' ||
          (typeof error.message === 'string' && error.message.toLowerCase().includes('failed to fetch'))
        )
      ) {
        console.error(error.message || "Failed to escalate incident");
      }
    }
  };

  const getActionButtons = (record) => {
    console.log("Incident Record:", record);
    console.log("Status:", record.status);
console.log("Last updated by:", record.last_updated_by);
console.log("Role:", record.last_updated_by?.role);
    if (
      record.initial_report_submitted === undefined ||
      record.final_report_submitted === undefined
    ) {
      console.warn(`Missing submission flags for incident ${record.id}:`, {
        initial_report_submitted: record.initial_report_submitted,
        final_report_submitted: record.final_report_submitted,
      });
    }

    switch (user?.role) {
      case "SOC_ANALYST":
        return (
          <Space size="middle">
            <Tooltip title="View Details">
              <Button
                type="text"
                icon={<EyeOutlined />}
                onClick={() => handleViewIncident(record)}
              />
            </Tooltip>
            {user?.id === (record.created_by?.id || record.created_by) ? (
              <Tooltip title="Edit">
                <Button
                type="text"
                icon={<EditOutlined />}
                onClick={() => {
                  onEdit(record);
                  onEditModalOpen();
                }}
                  style={{ border: 'none' }}
              />
              </Tooltip>
            ) : (
              <Tooltip title="Cannot edit: You are not the creator">
                <Button type="text" icon={<EditOutlined />} disabled />
              </Tooltip>
            )}
            <Popconfirm
              title="Are you sure you want to escalate this incident to SOC Admin?"
              onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
              onConfirm={() => handleEscalate(record.id)}
              okText="Yes"
              cancelText="No"
            >
              <Tooltip title="Escalate to Soc Admin">
                <Button
                  type="text"
                  icon={<ArrowUpOutlined />}
                />
              </Tooltip>
            </Popconfirm>
            {user?.id === (record.created_by?.id || record.created_by) &&
            record.status === "PENDING_SOC_REVIEW" &&
            activeTab === 'new' ? (
              <Popconfirm
                title="Are you sure you want to delete this incident?"
                onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }} onConfirm={() =>{
                  deleteIncident(record.id, () => {
                    onRefresh();
                    triggerUpdate();
                    refetchBadgeCount();
                    queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                  })
                }}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Delete">
                  <Button type="text" danger icon={<DeleteOutlined />} />
                </Tooltip>
              </Popconfirm>
            ) : (
              <Tooltip title={activeTab === 'new' ? "Cannot delete: Only PENDING_SOC_REVIEW incidents you created can be deleted" : "Cannot delete rejected incidents"}>
                <Button type="text" danger icon={<DeleteOutlined />} disabled />
              </Tooltip>
            )}
          </Space>
        );

        case "SOC_ADMIN":
          return (
            <Space size="middle">
              <Tooltip title="View Details">
                <Button
                  type="text"
                  icon={<EyeOutlined />}
                  onClick={() => handleViewIncident(record)}
                  style={{ border: 'none' }}
                />
              </Tooltip>
              
              {record.status === "PENDING_ADMIN_REVIEW" && 
               record.last_updated_by && 
               record.last_updated_by.role === "IR_ADMIN" ? (
                <>
                  <Popconfirm
                    title="Are you sure you want to escalate this incident to IR Admin?"
                    onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
                    onConfirm={() => {
                      approveIncident(record.id, () => {
                        onRefresh();
                        triggerUpdate();
                        refetchBadgeCount();
                        queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                      });
                    }}
                    okText="Yes"
                    cancelText="No"
                  >
                    <Tooltip title="Escalate to IR Admin">
                      <Button
                        type="text"
                        icon={<ArrowUpOutlined />}
                      />
                    </Tooltip>
                  </Popconfirm>
                  <Popconfirm
                    title="Are you sure you want to return this incident to SOC Analyst?"
                    onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
                    onConfirm={() => {
                      revertToSocReview(record.id, () => {
                        onRefresh();
                        triggerUpdate();
                        refetchBadgeCount();
                        queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                      })
                    }}
                    okText="Yes"
                    cancelText="No"
                  >
                    <Tooltip title="Return to Soc Analyst">
                      <Button
                        type="text"
                        icon={<ArrowDownOutlined />}
                      />
                    </Tooltip>
                  </Popconfirm>
                </>
              ) : (
                <>
                  <Popconfirm
                    title="Are you sure you want to approve this incident?"
                    onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }} onConfirm={() => {
                      approveIncident(record.id, () => {
                        onRefresh();
                        triggerUpdate();
                        refetchBadgeCount();
                        queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                      })
                    }}
                    okText="Yes"
                    cancelText="No"
                  >
                    <Tooltip title="Approve">
                      <Button
                        type="text"
                        icon={<CheckOutlined style={{ color: "#52c41a" }} />}
                        style={{
                          borderRadius: "6px",
                        }}
                      />
                    </Tooltip>
                  </Popconfirm>
                  
                  <Tooltip title="Reject">
                    <Button
                      type="text"
                      icon={<CloseOutlined style={{ color: "#ff4d4f" }} />}
                      onClick={() => {
                        setSelectedIncident(record);
                        setIsRejectModalVisible(true);
                      }}
                      style={{
                        borderRadius: "6px",
                      }}
                    />
                  </Tooltip>
                </>
              )}
            </Space>
          );

      case "IR_ADMIN":
        return (
          <Space size="middle">
            <Tooltip title="View Details">
              <Button
                type="text"
                icon={<EyeOutlined />}
                onClick={() => handleViewIncident(record)}
              />
            </Tooltip>
            {user?.id === (record.created_by?.id || record.created_by) ? (
              <Tooltip title="Edit">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => {
                    onEdit(record);
                    onEditModalOpen();
                  }}
                />
              </Tooltip>
            ) : (
              <Tooltip title="Cannot edit: You are not the creator">
                <Button type="text" icon={<EditOutlined />} disabled />
              </Tooltip>
            )}
            {user?.id === (record.created_by?.id || record.created_by) && (
              <Popconfirm
                title="Are you sure you want to delete this incident?"
                onConfirm={() => {
                  deleteIncident(record.id, () => {
                    onRefresh();
                    triggerUpdate();
                    refetchBadgeCount();
                    queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                  })
                }}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Delete Incident">
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    style={{
                      color: "#ff4d4f",
                    }}
                  />
                </Tooltip>
              </Popconfirm>
            )}
            {record.status === "ADMIN_APPROVED" && (
              <>
                {record.assignments &&
                record.assignments.some((a) => a.status === "ACTIVE") ? (
                  <>
                    {activeTab !== 'to_be_closed' && (
                      <Tooltip title="Reassign" placement="left">
                        <Button
                          type="text"
                          icon={<UserSwitchOutlined />}
                          onClick={() => handleAssign(record)}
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
                    <Popconfirm
                      title="Are you sure you want to forward this incident to IR Analyst?"
                      onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
                      onConfirm={() => {
                        escalateToAssigned(record.id, () => {
                          onRefresh();
                          triggerUpdate();
                          refetchBadgeCount();
                          queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                        })
                      }}
                      okText="Yes"
                      cancelText="No"
                    >
                      <Tooltip title="Forward to IR Analyst">
                        <Button
                          type="text"
                          icon={<ArrowUpOutlined />}
                        />
                      </Tooltip>
                    </Popconfirm>
                  </>
                ) : (
                  <Tooltip title="Assign Analyst">
                    <Button
                      type="text"
                      icon={<UserAddOutlined />}
                      onClick={() => handleAssign(record)}
                      style={{
                        color: isDarkMode ? "#177ddc" : "#1890ff",
                        borderRadius: "6px",
                      }}
                    />
                  </Tooltip>
                )}
                {activeTab === 'to_be_closed' ? (
                  <Popconfirm
                    title="Are you sure you want to reject this incident?"
                    onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
                    onConfirm={async () => {
                      try {
                        await api.post(`/incidents/${record.id}/reject_to_be_closed/`);
                        message.success('Incident rejected successfully');
                        onRefresh();
                        triggerUpdate();
                        refetchBadgeCount();
                        queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                      } catch (error) {
                        console.error('Error rejecting incident:', error);
                      }
                    }}
                    okText="Yes"
                    cancelText="No"
                  >
                    <Tooltip title="Reject Incident">
                      <Button
                        type="text"
                        icon={<CloseOutlined style={{ color: "#ff4d4f" }} />}
                      />
                    </Tooltip>
                  </Popconfirm>
                ) : (
                  record.created_by?.role !== "IR_ADMIN" && 
                  !(record.last_updated_by?.role === "SOC_ADMIN" && 
                    (!record.assignments || record.assignments.length === 0)) && (
                    <Popconfirm
                      title="Are you sure you want to return this incident to SOC Admin?"
                      onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
                      onConfirm={() => handleRevert(record)}
                      okText="Yes"
                      cancelText="No"
                    >
                      <Tooltip title="Return to Soc Admin">
                        <Button
                          type="text"
                          icon={<ArrowDownOutlined />}
                        />
                      </Tooltip>
                    </Popconfirm>
                  )
                )}
              </>
            )}
            {record.status === "REPORT_SUBMITTED" && (
              <Popconfirm
                title="Are you sure you want to close this incident?"
                onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }} onConfirm={() => {
                  closeIncident(record.id, () => {
                    onRefresh();
                    triggerUpdate();
                    refetchBadgeCount();
                    queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
                  })
                }}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Close Incident">
                  <Button
                    type="text"
                    icon={<StopOutlined />}
                  />
                </Tooltip>
              </Popconfirm>
            )}
          </Space>
        );

      case "IR_ANALYST":
        return (
          <Space size="middle">
              <Tooltip title="View Details">
                <Button
                  type="text"
                  icon={<EyeOutlined />}
                  onClick={() => handleViewIncident(record)}
                />
              </Tooltip>
              {record.status === "ASSIGNED" &&
                record.assignments?.some(
                 (assignment) => assignment.assigned_to?.id === user?.id && assignment.is_lead
                ) && (
                  <>
                    <Popconfirm
                      title="Are you sure you want to accept this incident?"
                      onConfirm={() => handleAccept(record)}
                      okText="Yes"
                      cancelText="No"
                    >
                      <Tooltip title="Accept">
                        <Button
                          type="text"
                          icon={<CheckOutlined style={{ color: "#52c41a" }} />}
                          style={{
                            borderRadius: "6px",
                          }}
                        />
                      </Tooltip>
                    </Popconfirm>
                    <Tooltip title="Reject">
                      <Button
                        type="text"
                        icon={<CloseOutlined style={{ color: "#ff4d4f" }} />}
                        onClick={() => {
                          setSelectedIncident({...record, preselectedDecision: 'REJECTED'});
                          setIsProcessModalVisible(true);
                        }}
                        style={{
                          borderRadius: "6px",
                        }}
                      />
                    </Tooltip>
                    <Tooltip title="Attempt">
                      <Button
                        type="text"
                        icon={
                          <div style={{ position: 'relative', display: 'inline-block' }}>
                            <div style={{ backgroundColor: '#52c41a', borderRadius: '50%', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <CheckOutlined style={{ color: 'white', fontSize: '10px' }} />
                            </div>
                            <div style={{ position: 'absolute', bottom: '-2px', right: '-2px', backgroundColor: '#ff4d4f', borderRadius: '50%', width: '8px', height: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <CloseOutlined style={{ color: 'white', fontSize: '6px' }} />
                            </div>
                          </div>
                        }
                        onClick={() => handleFalsePositive(record)}
                        style={{
                          borderRadius: "6px",
                        }}
                      />
                    </Tooltip>
                  </>
                )}
          </Space>
        );

      case "SUPER_USER":
        return (
          <Space size="middle">
            <Tooltip title="View Details">
              <Button
                type="text"
                icon={<EyeOutlined />}
                onClick={() => handleViewIncident(record)}
              />
            </Tooltip>
          </Space>
        );

      default:
        return null;
    }
  };

  const columns = [
    ...(user?.role === "SOC_ADMIN"
      ? [
          {
            title: "Created By",
            dataIndex: "created_by",
            key: "created_by",
            width: 160,
            render: (created_by) => {
              if (!created_by) return "Unknown";
              return (
                <Space>
                  <Avatar
                    src={created_by.photo ? `${created_by.photo}` : null}
                    icon={!created_by.photo && <UserOutlined />}
                    size="small"
                    style={{
                      border: isDarkMode
                        ? "1px solid #303030"
                        : "1px solid #f0f0f0",
                    }}
                  />
                  <Typography.Text style={{ fontSize: "14px" }}>
                    {`${created_by.first_name || ""}${
                      created_by.last_name ? " " + created_by.last_name : ""
                    }`}
                  </Typography.Text>
                </Space>
              );
            },
          },
        ]
      : []),

    {
      title: "Incident ID",
      dataIndex: "id",
      key: "id",
      width: 150,
      render: (id, record) => {
        // Show priority for any user if assignments exist, not just current IR_ANALYST
        const assignment = record.assignments?.find(a => a.priority) || record.assignments?.[0];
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
            {priority && (() => {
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
                <SafetyOutlined style={{ color: "#1890ff", fontSize: "14px" }} />
              </Tooltip>
            )}
            
            {user?.role === "IR_ADMIN" && 
            record.last_updated_by && 
            record.last_updated_by.role === "IR_ANALYST" && (
              <Tooltip title="Returned from IR Analyst">
                <RollbackOutlined style={{ color: "#fa8c16", fontSize: "14px" }} />
              </Tooltip>
            )}
            
            {user?.role === "SOC_ADMIN" && 
            record.last_updated_by && 
            record.last_updated_by.role === "IR_ADMIN" && (
              <Tooltip title="Returned from IR Admin">
                <RollbackOutlined style={{ color: "#722ed1", fontSize: "14px" }} />
              </Tooltip>
            )}
            
            {user?.role === "SOC_ANALYST" && 
            record.last_updated_by && 
            record.last_updated_by.role === "SOC_ADMIN" && (
              <Tooltip title="Returned from SOC Admin">
                <RollbackOutlined style={{ color: "#eb2f96", fontSize: "14px" }} />
              </Tooltip>
            )}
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
          {attack_type || "N/A"}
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
            textColor = "#fff";
            break;
          case "HIGH":
            color = isDarkMode ? "#ffb74d" : "#ff9800";
            textColor = isDarkMode ? "#222" : "#fff";
            break;
          case "MEDIUM":
            color = isDarkMode ? "#fff176" : "#ffeb3b";
            textColor = isDarkMode ? "#222" : "#666";
            break;
          case "LOW":
            color = isDarkMode ? "#81c784" : "#4caf50";
            textColor = isDarkMode ? "#222" : "#fff";
            break;
          default:
            color = isDarkMode ? "#bdbdbd" : "#e0e0e0";
            textColor = isDarkMode ? "#222" : "#666";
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
            {severity || "N/A"}
          </Tag>
        );
      },
    },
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
    },
    {
      title: "Action",
      key: "action",
      width: 80,
      fixed: "right",
      align: "center",
      render: (_, record) => getActionButtons(record),
    },
  ];

  return (
    <>
      <ConfigProvider
        theme={{
          algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
          token: {
            colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
            colorText: isDarkMode ? "#e0e0e0" : "#000000",
            colorBorderSecondary: isDarkMode ? "#303030" : "#f0f0f0",
            colorFillAlter: isDarkMode ? "#262626" : "#fafafa",
            colorPrimary: isDarkMode ? "#177ddc" : "#1890ff",
            fontFamily:
              "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
            borderRadius: 12,
          },
          components: {
            Table: {
              colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
              headerBg: isDarkMode ? "#262626" : "#f8f9fc",
              headerColor: isDarkMode ? "#e0e0e0" : "#1a237e",
              rowHoverBg: isDarkMode ? "#303030" : "#f0f2ff",
              borderColor: isDarkMode ? "#303030" : "#f0f0f0",
              borderRadiusLG: 12,
            },
            Card: {
              colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
              colorBorderSecondary: isDarkMode ? "#303030" : "#f0f0f0",
              borderRadiusLG: 12,
            },
          },
        }}
      >
        <div className="incidents-table-card">
          <Table
            columns={columns}
            dataSource={incidents}
            pagination={{
              ...pagination,
              showTotal: (total, range) => `Showing ${range[0]}-${range[1]} of ${total}`,
              showSizeChanger: true,
              pageSizeOptions: ["10", "20", "50"],
              position: ["bottomRight"],
              style: { padding: "16px 24px" },
            }}
            loading={loading}
            onChange={(pagination) => onPaginationChange(pagination)}
            rowKey="id"
            size="middle"
            scroll={{ x: "max-content" }}
          />
        </div>
      </ConfigProvider>
      <RejectIncidentModal
        visible={isRejectModalVisible}
        incident={selectedIncident || {}}
        onCancel={() => setIsRejectModalVisible(false)}
        onSuccess={() => {
          setIsRejectModalVisible(false);
          setSelectedIncident(null);
          onRefresh();
          triggerUpdate();
          refetchBadgeCount();
          queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
        }}
        isDarkMode={isDarkMode}
      />
      <ProcessIncidentModal
        visible={isProcessModalVisible}
        incident={selectedIncident || {}}
        onCancel={() => setIsProcessModalVisible(false)}
        onSuccess={() => {
          setIsProcessModalVisible(false);
          setSelectedIncident(null);
          onRefresh();
          triggerUpdate();
          refetchBadgeCount();
          queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
        }}
        isDarkMode={isDarkMode}
      />
      <AssignIncidentModal
        visible={isAssignModalVisible}
        incident={selectedIncident || {}}
        onCancel={() => {
          setIsAssignModalVisible(false);
          setSelectedIncident(null);
        }}
        onSuccess={() => {
          setIsAssignModalVisible(false);
          setSelectedIncident(null);
          onRefresh();
          triggerUpdate();
          refetchBadgeCount();
          queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
        }}
        isDarkMode={isDarkMode}
      />
      <RejectIncidentModal
        visible={isRevertModalVisible}
        incident={selectedIncident || {}}
        onCancel={() => setIsRevertModalVisible(false)}
        onSuccess={() => {
          setIsRevertModalVisible(false);
          setSelectedIncident(null);
          onRefresh();
          triggerUpdate();
          refetchBadgeCount();
          queryClient.invalidateQueries(['incidents', 'sidebar_counts', user?.id]);
        }}
        isDarkMode={isDarkMode}
        title="Return to Soc Admin"
        okText="Revert"
        onSubmit={(id, content, files, onSuccess) => {
          revertToReview(id, content, files, onSuccess);
        }}
      />
    </>
  );
};

export default IncidentTable;