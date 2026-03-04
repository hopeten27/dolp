import React, { useState, useEffect, useCallback, useContext } from "react";
import {
  Modal,
  Descriptions,
  Tag,
  Card,
  Table,
  Row,
  Col,
  Image,
  Tooltip,
  Space,
  Button,
  Typography,
  Tabs,
  message,
  Dropdown,
  Divider,
  Spin,
  Empty,
  Input,
  Popconfirm,
} from "antd";
import {
  EyeOutlined,
  FileTextOutlined,
  CommentOutlined,
  DownloadOutlined,
  EditOutlined,
  FileDoneOutlined,
  UserOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  CloseCircleOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
  WarningOutlined,
  BellOutlined,
  TeamOutlined,
  FileOutlined,
  FileAddOutlined,
  FileSearchOutlined,
  FileExcelOutlined,
  FileExclamationOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  DownOutlined,
  BulbOutlined,
  BulbFilled,
  MessageOutlined,
  CheckSquareOutlined,
  SendOutlined,
  DeleteOutlined,
  SaveOutlined,
  ShareAltOutlined,
  FlagOutlined,
  FireOutlined,
} from "@ant-design/icons";
import { generateReportPDF } from '../../utils/pdfGenerator';
import moment from "moment";
import "../../styles/Detail.css";
import TaskBoard from "../Taskboared/TaskBoard";
import LeadAnalystPanel from "../Taskboared/LeadAnalystPanel";
import api from "../../api";
import { socReject } from "../../services/incidentUtils";
import { useTheme } from "../../context/ThemeContext";
import { useIncidentUpdate } from "../../context/IncidentUpdateContext";
import SubmitFinalReportModal from "../finalReport/SubmitFinalReportModal";
import ReportFeedbackModal from "./ReportFeedbackModal";
import InitialReportPreview from "../initialReport/InitialReportPreview";
import DefacementDetails from "../incident/DefacementDetails";
import ExternalReportDetails from "../incident/ExternalReportDetails";
import FinalReportPreview from "../finalReport/FinalReportPreview";
import RejectIncidentModal from "./RejectIncidentModal";

import SubmitInitialReportModal from "../initialReport/SubmitInitialReportModal";
import SubmitAttemptInitialReportModal from "../attemptInitialReport/SubmitAttemptInitialReportModal";
import AttemptInitialReportPreview from "../attemptInitialReport/AttemptInitialReportPreview";

import { AuthContext } from "../../context/AuthContext";
import ShareIncidentModal from './ShareIncidentModal';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

// Helper functions for color coding
const getSeverityColor = (severity) => {
  switch (severity?.toUpperCase()) {
    case "CRITICAL":
      return "error";
    case "HIGH":
      return "warning";
    case "MEDIUM":
      return "processing";
    case "LOW":
      return "success";
    default:
      return "default";
  }
};

const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case "PENDING_SOC_REVIEW":
      return "processing";
    case "IN_PROGRESS":
      return "warning";
    case "COMPLETED":
      return "success";
    case "REJECTED":
      return "error";
    default:
      return "default";
  }
};

// Helper function to check if user has SOC role
const hasSocRole = (role) => {
  return role === "SOC_ADMIN" || role === "SOC_ANALYST";
};

// Note: Permission checks removed to show all reports and remarks regardless of role

const IncidentDetailModal = ({
  visible,
  incident,
  onClose,
  hideRemarks = false,
  isArchivePage = false,
  onIncidentUpdate,
  isLoading = false,
}) => {
  const { isDarkMode, setIsDarkMode } = useTheme();
  const [sourceIPsExpanded, setSourceIPsExpanded] = useState(false);
  const [destIPsExpanded, setDestIPsExpanded] = useState(false);
  const [httpStatusExpanded, setHttpStatusExpanded] = useState(false);
  const [isDarkModeLocal, setIsDarkModeLocal] = useState(isDarkMode);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportContent, setReportContent] = useState(null);
  const [reportTitle, setReportTitle] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [activeTab, setActiveTab] = useState("1");

  // Reset to first tab when modal opens
  useEffect(() => {
    if (visible) {
      setActiveTab("1");
      setRelatedDataLoaded(false);
      const timer = setTimeout(() => {
        setRelatedDataLoaded(true);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [visible, incident]);
  const [isLeadAnalyst, setIsLeadAnalyst] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [editFinalReportModalVisible, setEditFinalReportModalVisible] =
    useState(false);
  const [viewFinalReportModalVisible, setViewFinalReportModalVisible] =
    useState(false);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [feedbackReportId, setFeedbackReportId] = useState(null);
  const [feedbackReportType, setFeedbackReportType] = useState(null);
  const [initialReportPreviewVisible, setInitialReportPreviewVisible] =
    useState(false);
  const [initialReportViewVisible, setInitialReportViewVisible] =
    useState(false);
  const [editInitialReportModalVisible, setEditInitialReportModalVisible] =
    useState(false);
  const [attemptReportModalVisible, setAttemptReportModalVisible] =
    useState(false);
  const [attemptReportPreviewVisible, setAttemptReportPreviewVisible] =
    useState(false);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [remarkComments, setRemarkComments] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [commentContent, setCommentContent] = useState({});
  const [submittingComment, setSubmittingComment] = useState({});
  const { triggerUpdate } = useIncidentUpdate();
  const [currentReport, setCurrentReport] = useState(null);
  const [initialReportHistoryVisible, setInitialReportHistoryVisible] =
    useState(false);
  const [finalReportHistoryVisible, setFinalReportHistoryVisible] =
    useState(false);
  const [editingComment, setEditingComment] = useState(null);
  const [editCommentContent, setEditCommentContent] = useState("");
  const [updatingComment, setUpdatingComment] = useState(false);
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [relatedDataLoaded, setRelatedDataLoaded] = useState(false);

  const { user } = useContext(AuthContext);

  const checkIfLeadAnalyst = useCallback(async () => {
    if (!incident) return false;
    try {
      const response = await api.get("/incident-assignments/", {
        params: { incident: incident.id },
      });
      const fetchedAssignments = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];
      setAssignments(fetchedAssignments);

      const isLead = fetchedAssignments.some(
        (assignment) =>
          assignment.assigned_to === user?.user_id && assignment.is_lead
      );

      setIsLeadAnalyst(isLead);
      return isLead;
    } catch (error) {
      console.error("Error checking lead analyst status:", error);
      setAssignments([]);
      return false;
    }
  }, [incident, user?.user_id]);

  const handleLeadChange = (analyst) => {
    setIsLeadAnalyst(analyst.id === user?.user_id);
    checkIfLeadAnalyst();
  };

  const handleRejectSuccess = () => {
    setRejectModalVisible(false);
    message.success("Incident rejected successfully");
    if (onClose) {
      onClose();
    }
  };

  const fetchRemarkComments = async (remarkType, remarkId) => {
    const commentKey = `${remarkType}-${remarkId}`;
    setLoadingComments((prev) => ({ ...prev, [commentKey]: true }));

    try {
      const response = await api.get("/remark-comments/", {
        params: { remark_type: remarkType, remark_id: remarkId },
      });

      setRemarkComments((prev) => ({
        ...prev,
        [commentKey]: response.data.results || response.data,
      }));
    } catch (error) {
      console.error("Error fetching remark comments:", error);
      message.error("Failed to load comments");
    } finally {
      setLoadingComments((prev) => ({ ...prev, [commentKey]: false }));
    }
  };

  const handleAddComment = async (remarkType, remarkId) => {
    const commentKey = `${remarkType}-${remarkId}`;
    const content = commentContent[commentKey];

    if (!content || content.trim() === "") {
      message.warning("Please enter a comment");
      return;
    }

    setSubmittingComment((prev) => ({ ...prev, [commentKey]: true }));

    try {
      const payload = {
        remark_type: remarkType.toUpperCase(),
        content: content,
      };

      if (remarkType.toUpperCase() === "REJECTION") {
        payload.rejection_remark = remarkId;
      } else {
        payload.processing_remark = remarkId;
      }

      await api.post("/remark-comments/", payload);

      message.success("Comment added successfully");
      setCommentContent((prev) => ({ ...prev, [commentKey]: "" }));
      fetchRemarkComments(remarkType, remarkId);
    } catch (error) {
      console.error("Error adding comment:", error);
      message.error("Failed to add comment");
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [commentKey]: false }));
    }
  };

  const handleDeleteComment = async (commentId, remarkType, remarkId) => {
    try {
      await api.delete(`/remark-comments/${commentId}/`);
      message.success("Comment deleted successfully");
      await fetchRemarkComments(remarkType, remarkId);
      triggerUpdate();
    } catch (error) {
      message.error("Failed to delete comment");
    }
  };

  const handleEditComment = (comment) => {
    setEditingComment(comment.id);
    setEditCommentContent(comment.content);
  };

  const handleUpdateComment = async (commentId, remarkType, remarkId) => {
    if (!editCommentContent.trim()) {
      message.warning("Please enter comment content");
      return;
    }

    setUpdatingComment(true);
    try {
      await api.patch(`/remark-comments/${commentId}/`, { content: editCommentContent });
      message.success("Comment updated successfully");
      setEditingComment(null);
      setEditCommentContent("");
      fetchRemarkComments(remarkType, remarkId);
    } catch (error) {
      message.error("Failed to update comment");
    } finally {
      setUpdatingComment(false);
    }
  };

  useEffect(() => {
    if (incident) {
      checkIfLeadAnalyst();
    }
  }, [incident, checkIfLeadAnalyst]);

  // Listen for incident updates
  useEffect(() => {
    const handleIncidentUpdate = (event) => {
      if (event.detail?.incidentId === incident?.id && onIncidentUpdate) {
        onIncidentUpdate();
      }
    };
    
    window.addEventListener('incidentUpdated', handleIncidentUpdate);
    return () => window.removeEventListener('incidentUpdated', handleIncidentUpdate);
  }, [incident?.id, onIncidentUpdate]);

  if (!incident) return null;

  const incident_id = incident.incident_id;

  const hasInitialReport =
    incident.initial_reports && incident.initial_reports.length > 0;
  const hasFinalReport =
    incident.final_reports && incident.final_reports.length > 0;
  const hasRejectionRemark =
    incident.rejection_remarks && incident.rejection_remarks.length > 0;
  const hasProcessingRemark =
    incident.processing_remarks && incident.processing_remarks.length > 0;
  // Only show rejection remarks to SOC roles
  const showRejectionRemarks = hasRejectionRemark && hasSocRole(user?.role);
  const hasRemarks =
    (!hideRemarks || isArchivePage) &&
    (hasProcessingRemark || (hasRejectionRemark && hasSocRole(user?.role)));

  let showInitialReport = false;
  let showFinalReport = false;

  if (hasInitialReport) {
    if (user?.role === "IR_ANALYST") {
      const isReportCreator = incident.initial_reports.some(
        (report) => report.created_by?.user_id === user?.user_id
      );
      showInitialReport = isReportCreator || isLeadAnalyst;
    } else if (user?.role === "IR_ADMIN" || user?.role === "HIGHER_MANAGER" || user?.role === "SUPER_USER") {
      showInitialReport =
        hasInitialReport &&
        (incident.status === "REPORT_SUBMITTED" ||
          incident.status === "COMPLETED" ||
          incident.initial_report_submitted);
    } else if (user?.role === "SOC_ANALYST" || user?.role === "SOC_ADMIN") {
      showInitialReport =
        incident.status === "COMPLETED" && !incident.is_confidential;
    }
  }

  if (hasFinalReport) {
    if (user?.role === "IR_ANALYST") {
      const isReportCreator = incident.final_reports.some(
        (report) => report.created_by?.user_id === user?.user_id
      );
      showFinalReport = isReportCreator || isLeadAnalyst;
    } else if (user?.role === "IR_ADMIN" || user?.role === "HIGHER_MANAGER" || user?.role === "SUPER_USER") {
      showFinalReport =
        hasFinalReport &&
        (incident.status === "REPORT_SUBMITTED" ||
          incident.status === "COMPLETED" ||
          incident.final_report_submitted);
    } else if (user?.role === "SOC_ANALYST" || user?.role === "SOC_ADMIN") {
      showFinalReport =
        incident.status === "COMPLETED" && !incident.is_confidential;
    }
  }

  const _showRemarks = !hideRemarks && hasRemarks;

  const handleSeeReport = (type) => {
    if (type === "initial") {
      setReportTitle("Initial Report");
      setReportContent(incident.initial_reports?.[0] || {});
      if (incident.initial_reports?.[0]?.full_report) {
        setInitialReportPreviewVisible(true);
      } else {
        setInitialReportViewVisible(true);
      }
    } else if (type === "final") {
      setCurrentReport(incident.final_reports?.[0] || {});
      setViewFinalReportModalVisible(true);
    }
  };

  const handleSeeAttemptReport = () => {
    setCurrentReport(incident.attempt_initial_reports?.[0] || {});
    setAttemptReportPreviewVisible(true);
  };

  const handleSeeRemarks = () => {
    setReportTitle("Remarks");
    const allRemarks = [];
    let remarkType = "none";

    if (showRejectionRemarks) {
      allRemarks.push(
        ...incident.rejection_remarks.map((remark) => ({
          ...remark,
          remarkType: "rejection",
        }))
      );
      remarkType = "combined";
    }

    if (hasProcessingRemark) {
      allRemarks.push(
        ...incident.processing_remarks.map((remark) => ({
          ...remark,
          remarkType: "processing",
        }))
      );
      remarkType = "combined";
    }

    setReportContent({
      remarks: allRemarks,
      type: remarkType,
    });
    allRemarks.forEach((remark) => {
      fetchRemarkComments(remark.remarkType, remark.id);
    });

    setReportModalVisible(true);
  };

  const handleDownloadFinalReport = () => {
    if (!hasFinalReport) {
      message.error("No final report available");
      return;
    }
    const downloadUrl = window.location.pathname.includes("/incidents/")
      ? `/incidents/${incident.id}/download_final_report/`
      : `/incidents/${incident.id}/download_final_report/`;

    api
      .get(downloadUrl, { responseType: "blob" })
      .then((response) => {
        const blob = new Blob([response.data], {
          type: response.headers["content-type"],
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `FinalReport_${incident.id}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      })
      .catch((error) => {
        message.error(
          error.response?.data?.detail || "Failed to download final report"
        );
      });
  };

  const handleEditFinalReport = () => {
    setEditFinalReportModalVisible(true);
  };

  const handleFinalReportSuccess = () => {
    setEditFinalReportModalVisible(false);
    message.success("Final report updated successfully");
    if (onClose) {
      onClose();
    }
  };

  const handleOpenFeedback = (reportId, type) => {
    setFeedbackReportId(reportId);
    setFeedbackReportType(type);
    setFeedbackModalVisible(true);
  };

  const handleFeedbackSuccess = () => {
    message.success("Feedback submitted successfully");
  };

  const togglePreview = () => {
    setShowPreview(!showPreview);
  };

  const handleOpenShareModal = () => setShareModalVisible(true);
  const handleCloseShareModal = () => setShareModalVisible(false);

  const renderReportContent = () => {
    if (!reportContent) return <p>No content available</p>;

    if (reportTitle === "Initial Report") {
      return (
        <InitialReportPreview
          visible={true}
          report={reportContent}
          isDarkMode={isDarkMode}
        />
      );
    } else if (reportTitle === "Final Report") {
      return (
        <FinalReportPreview
          report={reportContent} // Changed from latestFinalReport to report to match prop name
          isDarkMode={isDarkMode}
          incident={incident}
        />
      );
    } else if (reportTitle === "Remarks") {
      if (reportContent.type === "none") {
        return <p>No remarks available</p>;
      }

      const remarks = reportContent.remarks || [];

      // Filter remarks - only show rejection remarks to SOC roles
      const filteredRemarks = remarks.filter((remark) => {
        // Always show processing remarks
        if (remark.remarkType === "processing") return true;
        // Only show rejection remarks to SOC roles
        return remark.remarkType === "rejection"
          ? hasSocRole(user?.role)
          : true;
      });

      return (
        <div>
          {filteredRemarks.length === 0 ? (
            <p>No remarks available</p>
          ) : (
            filteredRemarks.map((remark, index) => {
              const remarkType =
                remark.remarkType === "rejection" ? "rejection" : "processing";
              const remarkId = remark.id;
              const commentKey = `${remarkType}-${remarkId}`;

              const handleViewComments = () => {
                if (!remarkComments[commentKey]) {
                  fetchRemarkComments(remarkType, remarkId);
                }
              };

              return (
                <Card
                  key={remark.id || index}
                  title={
                    <Space>
                      <span>
                        {remark.remarkType === "rejection"
                          ? "Rejection Remark"
                          : "Issue"}
                      </span>
                      <Tag color="blue">#{index + 1}</Tag>
                    </Space>
                  }
                  style={{ marginBottom: "16px" }}
                  extra={
                    <Space>
                      <Text type="secondary">
                        {moment(remark.created_at).format("LLL")}
                      </Text>

                    </Space>
                  }
                >
                  <div style={{ marginBottom: "16px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "12px",
                      }}
                    >
                      <UserOutlined style={{ marginRight: "8px" }} />
                      <span>
                        <strong>Created by:</strong>{" "}
                        {remark.created_by_name ||
                          (remark.created_by && (
                            (remark.created_by.first_name || "") +
                            (remark.created_by.last_name ? " " + remark.created_by.last_name : "")
                          )) ||
                          "Unknown"}
                        {remark.created_by && remark.created_by.role && (
                          <span style={{ marginLeft: 6 }}>
                            <Tag color="blue">{remark.created_by.role}</Tag>
                          </span>
                        )}
                      </span>
                    </div>
                    <div
                      style={{
                        whiteSpace: "pre-wrap",
                        padding: "12px",
                        backgroundColor: isDarkMode ? "#1f1f1f" : "#f9f9f9",
                        borderRadius: "4px",
                        border: `1px solid ${isDarkMode ? "#333" : "#e8e8e8"}`,
                      }}
                    >
                      {remark.content}
                    </div>
                  </div>

                  {remark.attachments && remark.attachments.length > 0 && (
                    <div>
                      <Typography.Title
                        level={5}
                        style={{ color: isDarkMode ? "#d0d0d0" : undefined }}
                      >
                        Attachments:
                      </Typography.Title>
                      <ul style={{ listStyleType: "none", padding: 0 }}>
                        {remark.attachments.map((attachment) => {
                          const fileUrl = attachment.file.startsWith("http")
                            ? attachment.file
                            : `/api${attachment.file}`;
                          const fileName = attachment.file.split("/").pop();
                          const isImage =
                            /\.(jpg|jpeg|png|gif|bmp|webp)$/i.test(fileName);

                          return (
                            <li
                              key={attachment.id}
                              style={{ marginBottom: "12px" }}
                            >
                              {isImage ? (
                                <div>
                                  <a
                                    href={fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      color: isDarkMode ? "#1890ff" : undefined,
                                      display: "block",
                                      marginBottom: "8px",
                                    }}
                                  >
                                    {fileName}
                                  </a>
                                  <div>
                                    <Image
                                      src={fileUrl}
                                      alt={fileName}
                                      style={{
                                        maxWidth: "100%",
                                        maxHeight: "300px",
                                      }}
                                      preview={true}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <a
                                  href={fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    color: isDarkMode ? "#1890ff" : undefined,
                                  }}
                                >
                                  <FileOutlined
                                    style={{ marginRight: "8px" }}
                                  />
                                  {fileName}
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <Divider orientation="left" onClick={handleViewComments}>
                    <Space>
                      <CommentOutlined />
                      <span>Comments</span>
                    </Space>
                  </Divider>

                  <div className="remark-comments">
                    {loadingComments[commentKey] ? (
                      <div style={{ textAlign: "center", padding: "10px" }}>
                        <Spin size="small" />
                      </div>
                    ) : remarkComments[commentKey] &&
                      remarkComments[commentKey].length > 0 ? (
                      remarkComments[commentKey].map((comment) => (
                        <div
                          key={comment.id}
                          className="remark-comment"
                          style={{
                            padding: "8px",
                            marginBottom: "8px",
                            backgroundColor: isDarkMode ? "#141414" : "#f0f2f5",
                            borderRadius: "4px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: "4px",
                            }}
                          >
                            <Space>
                              <UserOutlined />
                              <Text strong>{comment.user_name}</Text>
                              {comment.user_role && (
                                <Tag color="blue" size="small">
                                  {comment.user_role}
                                </Tag>
                              )}
                            </Space>
                            <Space>
                              <Text type="secondary" style={{ fontSize: "12px" }}>
                                {moment(comment.created_at).format("LLL")}
                              </Text>
                              {!isArchivePage && comment.user_id === user?.id && (
                                <Space>
                                  {moment().diff(moment(comment.created_at), 'hours') < 24 && (
                                    <Button
                                      type="text"
                                      size="small"
                                      icon={<EditOutlined />}
                                      onClick={() => handleEditComment(comment)}
                                    />
                                  )}
                                </Space>
                              )}
                            </Space>
                          </div>
                          {editingComment === comment.id ? (
                            <div style={{ marginTop: "8px" }}>
                              <Input.TextArea
                                value={editCommentContent}
                                onChange={(e) => setEditCommentContent(e.target.value)}
                                rows={2}
                                style={{ marginBottom: "8px" }}
                              />
                              <Space>
                                <Button
                                  type="primary"
                                  size="small"
                                  icon={<SaveOutlined />}
                                  loading={updatingComment}
                                  onClick={() => handleUpdateComment(comment.id, remarkType, remarkId)}
                                >
                                  Save
                                </Button>
                                <Button
                                  size="small"
                                  onClick={() => {
                                    setEditingComment(null);
                                    setEditCommentContent("");
                                  }}
                                >
                                  Cancel
                                </Button>
                              </Space>
                            </div>
                          ) : (
                            <div style={{ whiteSpace: "pre-wrap" }}>
                              {comment.content}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <Empty
                        description="No comments yet"
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                      />
                    )}

                    {!isArchivePage && (
                      <div style={{ marginTop: "12px", display: "flex" }}>
                        <Input.TextArea
                          placeholder="Add a comment..."
                          value={commentContent[commentKey] || ""}
                          onChange={(e) =>
                            setCommentContent((prev) => ({
                              ...prev,
                              [commentKey]: e.target.value,
                            }))
                          }
                          style={{ flex: 1, marginRight: "8px" }}
                          rows={1}
                        />
                        <Button
                          type="primary"
                          icon={<SendOutlined />}
                          onClick={() => handleAddComment(remarkType, remarkId)}
                          loading={submittingComment[commentKey]}
                        />
                      </div>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      );
    }
    return <p>No content available</p>;
  };

  const showTasksTab = user?.role === "IR_ANALYST";
  const showAnalystsTab = assignments.length > 0;

  console.log("User Role:", user?.role);
  console.log("Show Tasks Tab:", showTasksTab);
  console.log("Assignments:", assignments);
  console.log("Show Analysts Tab:", showAnalystsTab);

  // Handle loading and null incident states
  if (!incident || isLoading) {
    return (
      <Modal
        className={`incident-detail-modal ${isDarkMode ? "dark-mode" : ""}`}
        wrapClassName={isDarkMode ? "dark-mode-wrapper" : ""}
        data-theme={isDarkMode ? "dark" : "light"}
        title="Incident Details"
        open={visible}
        onCancel={onClose}
        width={900}
        footer={[
          <Button key="close" onClick={onClose}>
            Close
          </Button>,
        ]}
      >
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Spin size="large" />
          <div style={{ marginTop: '16px', color: isDarkMode ? '#d0d0d0' : '#666' }}>
            Loading incident details...
          </div>
        </div>
      </Modal>
    );
  }

  // Handle case where incident data is incomplete
  if (!incident.id || !incident.alert_name) {
    return (
      <Modal
        className={`incident-detail-modal ${isDarkMode ? "dark-mode" : ""}`}
        wrapClassName={isDarkMode ? "dark-mode-wrapper" : ""}
        data-theme={isDarkMode ? "dark" : "light"}
        title="Incident Details"
        open={visible}
        onCancel={onClose}
        width={900}
        footer={[
          <Button key="close" onClick={onClose}>
            Close
          </Button>,
        ]}
      >
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <ExclamationCircleOutlined style={{ fontSize: '48px', color: '#faad14', marginBottom: '16px' }} />
          <div style={{ marginTop: '16px', color: isDarkMode ? '#d0d0d0' : '#666' }}>
            Unable to load incident details.
          </div>
          <div style={{ marginTop: '8px', color: isDarkMode ? '#a0a0a0' : '#999', fontSize: '14px' }}>
            The incident may have been deleted or you may not have permission to view it.
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      className={`incident-detail-modal ${isDarkMode ? "dark-mode" : ""}`}
      wrapClassName={isDarkMode ? "dark-mode-wrapper" : ""}
      data-theme={isDarkMode ? "dark" : "light"}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Space>
            <span>Incident Details</span>
            <Tag color="blue" style={{ fontWeight: "bold" }}>
              #{String(incident_id).padStart(4, "0")}
            </Tag>
            {(() => {
              // Don't show priority for these statuses
              const hidePriorityStatuses = ['ATTEMPT', 'REJECTED', 'REPORT_SUBMITTED', 'COMPLETED'];
              if (hidePriorityStatuses.includes(incident.status)) return null;
              
              const activeAssignments = incident.assignments?.filter(a => a.status === 'ACTIVE') || [];
              const assignment = activeAssignments.find(a => a.priority) || activeAssignments[0];
              const priority = assignment?.priority;
              
              if (!priority) return null;
              
              const getPriorityConfig = (priority) => {
                switch (priority) {
                  case 'LOW': return { icon: <FlagOutlined />, color: '#52c41a', bg: '#f6ffed', text: 'Low Priority' };
                  case 'MEDIUM': return { icon: <ExclamationCircleOutlined />, color: '#fa8c16', bg: '#fff7e6', text: 'Medium Priority' };
                  case 'HIGH': return { icon: <WarningOutlined />, color: '#ff4d4f', bg: '#fff2f0', text: 'High Priority' };
                  case 'CRITICAL': return { icon: <FireOutlined />, color: '#ff4d4f', bg: '#fff2f0', text: 'Critical Priority' };
                  default: return null;
                }
              };
              
              const priorityConfig = getPriorityConfig(priority);
              return priorityConfig ? (
                <Tag 
                  icon={priorityConfig.icon}
                  color={priorityConfig.color}
                  style={{
                    backgroundColor: isDarkMode ? priorityConfig.color + '20' : priorityConfig.bg,
                    borderColor: priorityConfig.color,
                    color: priorityConfig.color,
                    fontWeight: 'bold',
                    marginLeft: '8px'
                  }}
                >
                  {priorityConfig.text}
                </Tag>
              ) : null;
            })()}
            {!(user?.role === "SOC_ANALYST" && incident.status === "PENDING_SOC_REVIEW") &&
              !(incident.status === "ADMIN_APPROVED" && incident.created_by?.role === "IR_ADMIN") && (
                <Tag color={getStatusColor(incident.status) || "default"}>
                  {user?.role === "SOC_ADMIN" && incident.status === "ADMIN_APPROVED"
                    ? "UNASSIGNED"
                    : incident.status.replace(/_/g, " ")}
                </Tag>
              )}
            {incident.severity && (() => {
              const severity = incident.severity;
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
                    width: 80,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center"
                  }}
                >
                  {severity || "N/A"}
                </Tag>
              );
            })()}
          </Space>
          {isArchivePage && (
            <Button
              icon={<ShareAltOutlined />}
              onClick={handleOpenShareModal}
              type="default"
              size="small"
              style={{ marginRight: 36 }}
            >
              Share
            </Button>
          )}
        </div>
      }
      open={visible}
      onCancel={onClose}
      width={900}
      footer={[
        <Button
          key="theme-toggle"
          onClick={toggleDarkMode}
          icon={isDarkMode ? <BulbOutlined /> : <BulbFilled />}
          style={{
            marginRight: "auto",
            backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f0f0",
            borderColor: isDarkMode ? "#505050" : "#d9d9d9",
            color: isDarkMode ? "#ffffff" : "#000000",
            fontWeight: "500",
          }}
          className="theme-toggle-btn"
        >
          {isDarkMode ? "Light Mode" : "Dark Mode"}
        </Button>,
        <Button key="close" onClick={onClose}>
          Close
        </Button>,
      ]}
    >
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        className={isDarkMode ? "dark-tabs" : ""}
      >
        <TabPane tab="Details" key="1">
          <div className="incident-detail-container">
            <Card
              title="Incident Information"
              size="small"
              className="mb-3"
              headStyle={{
                backgroundColor: isDarkMode ? "#252525" : "#f0f2f5",
              }}
            >
              <Descriptions bordered size="small" column={2}>
                <Descriptions.Item
                  label={
                    incident.created_by?.role === "IR_ADMIN"
                      ? "Incident Name"
                      : "Alert Name"
                  }
                  span={2}
                >
                  <Text strong>{incident.alert_name}</Text>
                </Descriptions.Item>
                {incident.source_ip && (
                  <Descriptions.Item label="Source IP">
                    <div style={{ 
                      display: 'flex', 
                      flexWrap: 'wrap', 
                      alignItems: 'flex-start',
                      maxWidth: '100%',
                      overflow: 'hidden'
                    }}>
                      {incident.source_ip.split(/[,\s]+/).map((ip, idx) => {
                        const allSourceIPs = incident.source_ip.split(/[,\s]+/);
                        const displaySourceIPs = sourceIPsExpanded ? allSourceIPs : allSourceIPs.slice(0, 5);
                        
                        if (idx < displaySourceIPs.length) {
                          return (
                            <Tag key={idx} color="blue" style={{ marginBottom: '4px', marginRight: '4px', flexShrink: 0, fontSize: '14px' }}>
                              {ip.trim()}
                            </Tag>
                          );
                        }
                        return null;
                      })}
                      {!sourceIPsExpanded && incident.source_ip.split(/[,\s]+/).length > 5 && (
                        <Button 
                          type="link" 
                          size="small" 
                          onClick={() => setSourceIPsExpanded(true)}
                          style={{ padding: '0', marginLeft: '8px', flexShrink: 0 }}
                        >
                          Show More (+{incident.source_ip.split(/[,\s]+/).length - 5})
                        </Button>
                      )}
                      {sourceIPsExpanded && (
                        <Button 
                          type="link" 
                          size="small" 
                          onClick={() => setSourceIPsExpanded(false)}
                          style={{ padding: '0', marginLeft: '8px', flexShrink: 0 }}
                        >
                          Show Less
                        </Button>
                      )}
                    </div>
                  </Descriptions.Item>
                )}
                {incident.destination_ip && (
                  <Descriptions.Item label="Destination IP">
                    <div style={{ 
                      display: 'flex', 
                      flexWrap: 'wrap', 
                      alignItems: 'flex-start',
                      maxWidth: '100%',
                      overflow: 'hidden'
                    }}>
                      {incident.destination_ip.split(/[,\s]+/).map((ip, idx) => {
                        const allDestIPs = incident.destination_ip.split(/[,\s]+/);
                        const displayDestIPs = destIPsExpanded ? allDestIPs : allDestIPs.slice(0, 5);
                        
                        if (idx < displayDestIPs.length) {
                          return (
                            <Tag key={idx} color="green" style={{ marginBottom: '4px', marginRight: '4px', flexShrink: 0, fontSize: '14px' }}>
                              {ip.trim()}
                            </Tag>
                          );
                        }
                        return null;
                      })}
                      {!destIPsExpanded && incident.destination_ip.split(/[,\s]+/).length > 5 && (
                        <Button 
                          type="link" 
                          size="small" 
                          onClick={() => setDestIPsExpanded(true)}
                          style={{ padding: '0', marginLeft: '8px', flexShrink: 0 }}
                        >
                          Show More (+{incident.destination_ip.split(/[,\s]+/).length - 5})
                        </Button>
                      )}
                      {destIPsExpanded && (
                        <Button 
                          type="link" 
                          size="small" 
                          onClick={() => setDestIPsExpanded(false)}
                          style={{ padding: '0', marginLeft: '8px', flexShrink: 0 }}
                        >
                          Show Less
                        </Button>
                      )}
                    </div>
                  </Descriptions.Item>
                )}
                {incident.date && (
                  <Descriptions.Item label="Incident Date">
                    {moment(incident.date).format("LLL")}
                  </Descriptions.Item>
                )}
                {incident.http_status && incident.http_status !== 'NONE' && (
                  <Descriptions.Item label="HTTP Status">
                    <div style={{ 
                      display: 'flex', 
                      flexWrap: 'wrap', 
                      gap: '4px',
                      alignItems: 'center',
                      overflow: 'hidden'
                    }}>
                      {incident.http_status.split(/[,\s]+/).map((status, idx) => {
                        const allStatuses = incident.http_status.split(/[,\s]+/);
                        const displayStatuses = httpStatusExpanded ? allStatuses : allStatuses.slice(0, 5);
                        
                        if (idx < displayStatuses.length) {
                          return (
                            <Tag key={idx} style={{ margin: 0, fontSize: '12px' }}>
                              {status}
                            </Tag>
                          );
                        }
                        return null;
                      })}
                      {!httpStatusExpanded && incident.http_status.split(/[,\s]+/).length > 5 && (
                        <Button 
                          type="link" 
                          size="small"
                          onClick={() => setHttpStatusExpanded(true)}
                          style={{ padding: '0', marginLeft: '8px', flexShrink: 0 }}
                        >
                          Show More (+{incident.http_status.split(/[,\s]+/).length - 5})
                        </Button>
                      )}
                      {httpStatusExpanded && incident.http_status.split(/[,\s]+/).length > 5 && (
                        <Button 
                          type="link" 
                          size="small"
                          onClick={() => setHttpStatusExpanded(false)}
                          style={{ padding: '0', marginLeft: '8px', flexShrink: 0 }}
                        >
                          Show Less
                        </Button>
                      )}
                    </div>
                  </Descriptions.Item>
                )}
                {incident.attack_origin && incident.attack_origin !== 'Unknown' && (
                  <Descriptions.Item label="Attack Origin">
                    {incident.attack_origin}
                  </Descriptions.Item>
                )}
                {incident.attack_type && (
                  <Descriptions.Item label="Attack Type">
                    {incident.attack_type}
                  </Descriptions.Item>
                )}
                {incident.asset_name && (
                  <Descriptions.Item label="Asset Name">
                    {incident.asset_name}
                  </Descriptions.Item>
                )}
                {incident.shift && !(
                  incident.source_type &&
                  incident.source_type.toUpperCase().startsWith("EXTERNAL_")
                ) && (
                  <Descriptions.Item label="Shift">
                    {incident.shift}
                  </Descriptions.Item>
                )}
                <Descriptions.Item label="Severity">
                  {(() => {
                    const severity = incident.severity;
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
                          width: 80,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          textAlign: "center"
                        }}
                      >
                        {severity || "N/A"}
                      </Tag>
                    );
                  })()}
                </Descriptions.Item>
                {!(
                  user?.role === "SOC_ANALYST" &&
                  incident.status === "PENDING_SOC_REVIEW"
                ) &&
                  !(
                    user?.role === "IR_ADMIN" &&
                    incident.status === "ADMIN_APPROVED" &&
                    incident.created_by?.role === "IR_ADMIN"
                  ) && (
                    <Descriptions.Item label="Status">
                      <Tag color={getStatusColor(incident.status) || "default"}>
                        {user?.role === "SOC_ADMIN" && incident.status === "ADMIN_APPROVED" 
                          ? "UNASSIGNED" 
                          : incident.status.replace(/_/g, " ")}
                      </Tag>
                    </Descriptions.Item>
                  )}
                <Descriptions.Item label="Created At">
                  {incident.created_at
                    ? moment(incident.created_at).format("LLL")
                    : "N/A"}
                </Descriptions.Item>
                <Descriptions.Item label="Last Updated">
                  {incident.updated_at
                    ? moment(incident.updated_at).format("LLL")
                    : "N/A"}
                </Descriptions.Item>
                <Descriptions.Item label="Created By" span={2}>
                  {incident.created_by ? (
                    <Space>
                      {incident.created_by.photo && (
                        <Image
                          src={incident.created_by.photo}
                          alt={incident.created_by.username}
                          width={24}
                          height={24}
                          style={{ borderRadius: "50%" }}
                          preview={false}
                        />
                      )}
                      <span>
                        {incident.created_by.first_name}{" "}
                        {incident.created_by.last_name}
                      </span>
                      <Tag color="blue">
                        {incident.created_by.role.replace(/_/g, " ")}
                      </Tag>
                    </Space>
                  ) : (
                    "N/A"
                  )}
                </Descriptions.Item>
                {incident.closed_at && (
                  <Descriptions.Item label="Closed At">
                    {moment(incident.closed_at).format("LLL")}
                  </Descriptions.Item>
                )}
                {incident.closed_by && (
                  <Descriptions.Item label="Closed By">
                    <Space>
                      {incident.closed_by.photo && (
                        <Image
                          src={incident.closed_by.photo}
                          alt={incident.closed_by.username}
                          width={24}
                          height={24}
                          style={{ borderRadius: "50%" }}
                          preview={false}
                        />
                      )}
                      <span>
                        {incident.closed_by.first_name}{" "}
                        {incident.closed_by.last_name}
                      </span>
                      <Tag color="blue">
                        {incident.closed_by.role.replace(/_/g, " ")}
                      </Tag>
                    </Space>
                  </Descriptions.Item>
                )}
                {incident.summary && (
                  <Descriptions.Item label="Summary" span={2}>
                    <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
                      {incident.summary}
                    </div>
                  </Descriptions.Item>
                )}
                {incident.impact && (
                  <Descriptions.Item label="Impact" span={2}>
                    <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
                      {incident.impact}
                    </div>
                  </Descriptions.Item>
                )}
                {incident.recommendation && (
                  <Descriptions.Item label="Recommendation" span={2}>
                    <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
                      {incident.recommendation}
                    </div>
                  </Descriptions.Item>
                )}
              </Descriptions>
            </Card>

            <ExternalReportDetails 
              externalReportDetails={incident.external_report_details}
              isDarkMode={isDarkMode}
            />

            <DefacementDetails defacementDetails={incident.defacement_details} />

            {relatedDataLoaded && 
              (incident.created_by?.role === "IR_ADMIN" || 
               incident.source_type?.startsWith('EXTERNAL_')) &&
              incident.incident_attachments &&
              incident.incident_attachments.length > 0 && (
                <Card
                  title="Attachments"
                  size="small"
                  className="mb-3"
                  headStyle={{
                    backgroundColor: isDarkMode ? "#252525" : "#f0f2f5",
                  }}
                  style={{
                    backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
                    marginBottom: "20px",
                  }}
                >
                  <div style={{ marginTop: "12px" }}>
                    {incident.incident_attachments.map((file, index) => {
                      const fileUrl = file.file?.startsWith("http")
                        ? file.file
                        : `/api${file.file}`;
                      const fileName =
                        file.file_name || file.file?.split("/").pop();
                      return (
                        <div
                          key={file.id || index}
                          style={{
                            marginBottom: "8px",
                            padding: "8px",
                            borderRadius: "4px",
                            backgroundColor: isDarkMode ? "#1f1f1f" : "#f9f9f9",
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          <FileOutlined
                            style={{
                              marginRight: "8px",
                              color: isDarkMode ? "#1890ff" : "#1890ff",
                            }}
                          />
                          <span
                            style={{
                              color: isDarkMode ? "#1890ff" : "#1890ff",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              maxWidth: "80%",
                            }}
                          >
                            {fileName}
                          </span>
                          <Space style={{ marginLeft: "auto" }}>
                            {fileName && (fileName.toLowerCase().endsWith('.pdf') || fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg') || fileName.toLowerCase().endsWith('.png') || fileName.toLowerCase().endsWith('.gif')) && (
                              <Button
                                type="link"
                                icon={<EyeOutlined />}
                                size="small"
                                onClick={(e) => {
                                  e.preventDefault();
                                  window.open(fileUrl, "_blank");
                                }}
                              >
                                Preview
                              </Button>
                            )}
                            <Button
                              type="link"
                              icon={<DownloadOutlined />}
                              size="small"
                              onClick={(e) => {
                                e.preventDefault();
                                const link = document.createElement('a');
                                link.href = fileUrl;
                                link.download = fileName;
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }}
                            >
                              Download
                            </Button>
                          </Space>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

            {relatedDataLoaded && incident.iocs?.length > 0 && (
              <Card
                title={
                  <div
                    style={{
                      color: isDarkMode ? "#e0e0e0" : "#1a237e",
                      fontSize: "18px",
                      fontWeight: "600",
                    }}
                  >
                    Indicators of Compromise
                  </div>
                }
                size="small"
                className="mb-3"
                style={{
                  backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
                  color: isDarkMode ? "#e0e0e0" : "#333333",
                  marginBottom: "20px",
                  boxShadow: isDarkMode
                    ? "0 2px 8px rgba(0, 0, 0, 0.3)"
                    : "0 2px 8px rgba(0, 0, 0, 0.1)",
                }}
              >
                {incident.iocs.length === 0 ? (
                  <div
                    style={{
                      padding: "16px",
                      textAlign: "center",
                      color: isDarkMode ? "#a0a0a0" : "#999999",
                    }}
                  >
                    No IOCs added for this incident.
                  </div>
                ) : (
                  incident.iocs.map((ioc, index) => (
                    <Card
                      key={`ioc-${ioc.id || index}`}
                      size="small"
                      title={
                        <div
                          style={{
                            color: isDarkMode ? "#e0e0e0" : "#1a237e",
                            fontSize: "14px",
                            fontWeight: "600",
                          }}
                        >
                          IOC #{index + 1}
                        </div>
                      }
                      style={{
                        marginBottom: "12px",
                        backgroundColor: isDarkMode ? "#1f1f1f" : "#fafafa",
                        border: `1px solid ${isDarkMode ? "#333" : "#e8e8e8"}`,
                        borderRadius: "6px",
                      }}
                    >
                      <div style={{ padding: "4px 0" }}>
                        <Row gutter={[16, 16]}>
                          {ioc.ioc_value && (
                            <Col span={24}>
                              <div className="detail-item">
                                <strong>Description:</strong>
                                <div
                                  style={{
                                    marginTop: "4px",
                                    whiteSpace: "pre-wrap",
                                    maxHeight: "120px",
                                    overflowY: "auto",
                                    padding: "8px",
                                    backgroundColor: isDarkMode
                                      ? "#1f1f1f"
                                      : "#f9f9f9",
                                    borderRadius: "4px",
                                    border: `1px solid ${
                                      isDarkMode ? "#333" : "#e8e8e8"
                                    }`,
                                  }}
                                >
                                  {ioc.ioc_value}
                                </div>
                              </div>
                            </Col>
                          )}
                          {ioc.ioc_type && (
                            <Col span={12}>
                              <div className="detail-item">
                                <strong>IOC Type:</strong> {ioc.ioc_type}
                              </div>
                            </Col>
                          )}
                          {ioc.source && (
                            <Col span={12}>
                              <div className="detail-item">
                                <strong>Threat Intelligence Source:</strong>{" "}
                                {ioc.source}
                              </div>
                            </Col>
                          )}
                          {ioc.count !== null && ioc.count !== undefined && (
                            <Col span={12}>
                              <div className="detail-item">
                                <strong>Count:</strong> {ioc.count}
                              </div>
                            </Col>
                          )}
                          {ioc.percentage !== null &&
                            ioc.percentage !== undefined && (
                              <Col span={12}>
                                <div className="detail-item">
                                  <strong>Percentage:</strong> {ioc.percentage}%
                                </div>
                              </Col>
                            )}
                          {ioc.last_accessed && (
                            <Col span={12}>
                              <div className="detail-item">
                                <strong>Last Accessed:</strong>{" "}
                                {moment(ioc.last_accessed).format(
                                  "YYYY-MM-DD HH:mm"
                                )}
                              </div>
                            </Col>
                          )}

                          {ioc.images && ioc.images.length > 0 && (
                            <Col span={24}>
                              <div className="detail-item">
                                <strong>Attached Images:</strong>
                                <Image.PreviewGroup>
                                  <Row
                                    gutter={[16, 16]}
                                    style={{ marginTop: "12px" }}
                                  >
                                    {ioc.images.map((image, imageIndex) => (
                                      <Col
                                        span={8}
                                        key={`image-${image.id || imageIndex}`}
                                      >
                                        <Card
                                          hoverable
                                          bodyStyle={{ padding: "12px" }}
                                          cover={
                                            <Image
                                              src={image.image || image.url}
                                              alt={`IOC Image ${
                                                imageIndex + 1
                                              }`}
                                              style={{
                                                height: "160px",
                                                objectFit: "cover",
                                              }}
                                              preview={{
                                                src: image.image || image.url,
                                              }}
                                            />
                                          }
                                        ></Card>
                                      </Col>
                                    ))}
                                  </Row>
                                </Image.PreviewGroup>
                              </div>
                            </Col>
                          )}

                          {ioc.files && ioc.files.length > 0 && (
                            <Col span={24}>
                              <div className="detail-item">
                                <strong>Attached Documents:</strong>
                                <div style={{ marginTop: "12px" }}>
                                  {ioc.files.map((file, fileIndex) => {
                                    const fileUrl = file.file.startsWith("http")
                                      ? file.file
                                      : `/api${file.file}`;
                                    const fileName =
                                      file.file_name ||
                                      file.file.split("/").pop();

                                    return (
                                      <div
                                        key={`file-${file.id || fileIndex}`}
                                        style={{
                                          marginBottom: "8px",
                                          padding: "8px",
                                          borderRadius: "4px",
                                          backgroundColor: isDarkMode
                                            ? "#1f1f1f"
                                            : "#f9f9f9",
                                          display: "flex",
                                          alignItems: "center",
                                        }}
                                      >
                                        <FileOutlined
                                          style={{
                                            marginRight: "8px",
                                            color: isDarkMode
                                              ? "#1890ff"
                                              : "#1890ff",
                                          }}
                                        />
                                        <a
                                          href={fileUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          style={{
                                            color: isDarkMode
                                              ? "#1890ff"
                                              : "#1890ff",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap",
                                            maxWidth: "80%",
                                          }}
                                        >
                                          {fileName}
                                        </a>
                                        <Button
                                          type="link"
                                          icon={<DownloadOutlined />}
                                          size="small"
                                          style={{ marginLeft: "auto" }}
                                          onClick={(e) => {
                                            e.preventDefault();
                                            window.open(fileUrl, "_blank");
                                          }}
                                        >
                                          Download
                                        </Button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </Col>
                          )}
                        </Row>
                      </div>
                    </Card>
                  ))
                )}
              </Card>
            )}

            {relatedDataLoaded && incident.images?.length > 0 && (
              <Card title="Evidence Images" size="small">
                <Image.PreviewGroup>
                  <Row gutter={[16, 16]}>
                    {incident.images.map((image, index) => (
                      <Col span={8} key={index}>
                        <Card
                          hoverable
                          cover={
                            <Image
                              src={image.image}
                              alt={`Evidence ${index + 1}`}
                              style={{ height: "160px", objectFit: "cover" }}
                              preview={{ src: image.image }}
                            />
                          }
                          bodyStyle={{ padding: "12px" }}
                        >
                          <div className="text-center">
                            <Text type="secondary" ellipsis>
                              {image.description || `Image ${index + 1}`}
                            </Text>
                          </div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </Image.PreviewGroup>
              </Card>
            )}

            <div
              className="action-buttons"
              style={{ margin: "16px 0", display: "flex", gap: "8px" }}
            >
              {hasRemarks && (
                <Button onClick={handleSeeRemarks} icon={<CommentOutlined />}>
                  View Remarks
                </Button>
              )}
              {incident.show_attempt_report && incident.attempt_initial_reports && incident.attempt_initial_reports.length > 0 && (
                <Button onClick={handleSeeAttemptReport} icon={<FileTextOutlined />}>
                  View Attempt Report
                </Button>
              )}
              {user?.role === "SOC_ANALYST" &&
                incident.status === "PENDING_SOC_REVIEW" &&
                hasProcessingRemark && (
                  <Popconfirm
                    title="Are you sure you want to close this case?"
                    description="This action will reject the incident and notify relevant users."
                    onConfirm={() => {
                      socReject(incident.id, () => {
                        triggerUpdate();
                        // Force parent component to refresh by dispatching a custom event
                        window.dispatchEvent(
                          new CustomEvent("incidentStatusChanged", {
                            detail: {
                              incidentId: incident.id,
                              newStatus: "REJECTED",
                            },
                          })
                        );
                        onClose();
                      });
                    }}
                    okText="Yes, Close Case"
                    cancelText="Cancel"
                  >
                    <Button icon={<CloseCircleOutlined />} danger>
                      Close Case
                    </Button>
                  </Popconfirm>
                )}
            </div>

            {(showInitialReport || showFinalReport) && (
              <Card title="Reports" size="small" className="mb-3">
                <Space direction="vertical" style={{ width: "100%" }}>
                  {showInitialReport && (
                    <Card
                      type="inner"
                      title="Initial Report"
                      extra={
                        <Space>
                          <Button
                            type="link"
                            onClick={() => handleSeeReport("initial")}
                            icon={<EyeOutlined />}
                          >
                            View
                          </Button>

                          {incident.status !== "COMPLETED" &&
                            user?.role !== "IR_ANALYST" &&
                            user?.role !== "HIGHER_MANAGER" && (
                              <Button
                                type="link"
                                onClick={() => {
                                  setCurrentReport(incident.initial_reports[0]);
                                  setEditInitialReportModalVisible(true);
                                }}
                                icon={<EditOutlined />}
                              >
                                Edit
                              </Button>
                            )}
                          {user?.role !== "SOC_ANALYST" &&
                            user?.role !== "SOC_ADMIN" &&
                            !isArchivePage && (
                              <Button
                                type="link"
                                onClick={() =>
                                  handleOpenFeedback(
                                    incident.initial_reports[0].id,
                                    "initial"
                                  )
                                }
                                icon={<MessageOutlined />}
                              >
                                Feedback
                              </Button>
                            )}
                          {incident.initial_reports[0]?.edit_history?.length >
                            0 && (
                            <Button
                              type="link"
                              onClick={() =>
                                setInitialReportHistoryVisible(true)
                              }
                              icon={<ClockCircleOutlined />}
                            >
                              History (
                              {incident.initial_reports[0].edit_history.length})
                            </Button>
                          )}
                        </Space>
                      }
                    >
                      <div>
                        <Text type="secondary">
                          Created on{" "}
                          {moment(
                            incident.initial_reports[0]?.created_at
                          ).format("LLL")}
                        </Text>
                        {incident.initial_reports[0]?.last_edited_by && (
                          <div>
                            <Text type="secondary" style={{ fontSize: "12px" }}>
                              Last edited by{" "}
                              {
                                incident.initial_reports[0].last_edited_by
                                  .first_name
                              }{" "}
                              {
                                incident.initial_reports[0].last_edited_by
                                  .last_name
                              }{" "}
                              on{" "}
                              {moment(
                                incident.initial_reports[0]?.updated_at
                              ).format("LLL")}
                            </Text>
                          </div>
                        )}
                      </div>
                    </Card>
                  )}
                  {showFinalReport && (
                    <Card
                      type="inner"
                      title="Final Report"
                      extra={
                        <Space>
                          <Button
                            type="link"
                            onClick={() => handleSeeReport("final")}
                            icon={<EyeOutlined />}
                          >
                            View
                          </Button>

                          {incident.status !== "COMPLETED" &&
                            user?.role !== "IR_ANALYST" &&
                            user?.role !== "HIGHER_MANAGER" && (
                              <Button
                                type="link"
                                onClick={handleEditFinalReport}
                                icon={<EditOutlined />}
                              >
                                Edit
                              </Button>
                            )}
                          {user?.role !== "SOC_ANALYST" &&
                            user?.role !== "SOC_ADMIN" &&
                            !isArchivePage && (
                              <Button
                                type="link"
                                onClick={() =>
                                  handleOpenFeedback(
                                    incident.final_reports[0].id,
                                    "final"
                                  )
                                }
                                icon={<MessageOutlined />}
                              >
                                Feedback
                              </Button>
                            )}
                          {incident.final_reports[0]?.edit_history?.length >
                            0 && (
                            <Button
                              type="link"
                              onClick={() => setFinalReportHistoryVisible(true)}
                              icon={<ClockCircleOutlined />}
                            >
                              History (
                              {incident.final_reports[0].edit_history.length})
                            </Button>
                          )}
                        </Space>
                      }
                    >
                      <div>
                        <Text type="secondary">
                          Created on{" "}
                          {moment(incident.final_reports[0]?.created_at).format(
                            "LLL"
                          )}
                        </Text>
                        {incident.final_reports[0]?.last_edited_by && (
                          <div>
                            <Text type="secondary" style={{ fontSize: "12px" }}>
                              Last edited by{" "}
                              {
                                incident.final_reports[0].last_edited_by
                                  .first_name
                              }{" "}
                              {
                                incident.final_reports[0].last_edited_by
                                  .last_name
                              }{" "}
                              on{" "}
                              {moment(
                                incident.final_reports[0]?.updated_at
                              ).format("LLL")}
                            </Text>
                          </div>
                        )}
                      </div>
                    </Card>
                  )}
                </Space>
              </Card>
            )}
          </div>
        </TabPane>

        {showAnalystsTab && (
          <TabPane
            tab={
              <span>
                <TeamOutlined /> Analysts
              </span>
            }
            key="2"
          >
            <LeadAnalystPanel
              incidentId={incident.id}
              onLeadChange={handleLeadChange}
              hideChangeLeadButton={isArchivePage}
              incidentStatus={incident.status}
            />
          </TabPane>
        )}

        {showTasksTab && (
          <TabPane
            tab={
              <span>
                <CheckSquareOutlined /> Tasks
              </span>
            }
            key="3"
          >
            <TaskBoard incidentId={incident.id} isLeadAnalyst={isLeadAnalyst} />
          </TabPane>
        )}
      </Tabs>

      <Modal
        className={`report-modal ${isDarkMode ? "dark-mode" : ""}`}
        wrapClassName={isDarkMode ? "dark-mode-wrapper" : ""}
        data-theme={isDarkMode ? "dark" : "light"}
        title={reportTitle}
        open={reportModalVisible}
        onCancel={() => setReportModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setReportModalVisible(false)}>
            Close
          </Button>,
          reportTitle === "Final Report" && (
            <Button
              key="preview"
              onClick={togglePreview}
              style={{ marginLeft: "8px" }}
            >
              {showPreview ? "Switch to Summary" : "Preview Full Report"}
            </Button>
          ),
          reportTitle === "Final Report" && (
            <Button
              key="download"
              onClick={handleDownloadFinalReport}
              style={{ marginLeft: "8px" }}
            >
              Download
            </Button>
          ),
        ]}
        width={700}
      >
        <div
          className="report-content"
          style={{ maxHeight: "60vh", overflowY: "auto" }}
        >
          {renderReportContent()}
        </div>
      </Modal>

      <InitialReportPreview
        visible={initialReportViewVisible}
        onCancel={() => setInitialReportViewVisible(false)}
        report={reportContent}
        isDarkMode={isDarkMode}
      />

      {editInitialReportModalVisible && (
        <SubmitInitialReportModal
          visible={editInitialReportModalVisible}
          incident={incident}
          report={currentReport}
          onCancel={() => setEditInitialReportModalVisible(false)}
          onSuccess={() => {
            setEditInitialReportModalVisible(false);
            triggerUpdate();
            message.success("Initial report updated successfully");
            if (onClose) {
              onClose();
            }
          }}
        />
      )}

      <AttemptInitialReportPreview
        visible={attemptReportPreviewVisible}
        onCancel={() => setAttemptReportPreviewVisible(false)}
        report={currentReport}
        isDarkMode={isDarkMode}
      />

      {attemptReportModalVisible && (
        <SubmitAttemptInitialReportModal
          visible={attemptReportModalVisible}
          incident={incident}
          viewMode={true}
          onCancel={() => setAttemptReportModalVisible(false)}
          onSuccess={() => {
            setAttemptReportModalVisible(false);
            triggerUpdate();
            message.success("Attempt report viewed successfully");
          }}
        />
      )}

      <SubmitFinalReportModal
        visible={editFinalReportModalVisible}
        incident={incident}
        onCancel={() => setEditFinalReportModalVisible(false)}
        onSuccess={handleFinalReportSuccess}
      />

      <FinalReportPreview
        visible={viewFinalReportModalVisible}
        report={currentReport}
        onCancel={() => setViewFinalReportModalVisible(false)}
        isDarkMode={isDarkMode}
      />

      <ReportFeedbackModal
        visible={feedbackModalVisible}
        reportId={feedbackReportId}
        reportType={feedbackReportType}
        incident={incident}
        onCancel={() => setFeedbackModalVisible(false)}
        onSuccess={handleFeedbackSuccess}
      />

      <InitialReportPreview
        visible={initialReportPreviewVisible}
        onCancel={() => {
          setInitialReportPreviewVisible(false);
          setReportContent(null);
        }}
        report={reportContent}
        isDarkMode={isDarkMode}
      />

      <RejectIncidentModal
        visible={rejectModalVisible}
        incident={incident}
        onCancel={() => setRejectModalVisible(false)}
        onSuccess={handleRejectSuccess}
      />

      <Modal
        title="Initial Report Edit History"
        open={initialReportHistoryVisible}
        onCancel={() => setInitialReportHistoryVisible(false)}
        footer={[
          <Button
            key="close"
            onClick={() => setInitialReportHistoryVisible(false)}
          >
            Close
          </Button>,
        ]}
        width={600}
      >
        {incident.initial_reports[0]?.edit_history?.map((edit, index) => (
          <Card key={edit.id} style={{ marginBottom: "8px" }}>
            <Text strong>
              {edit.edited_by.first_name} {edit.edited_by.last_name}
            </Text>
            <br />
            <Text type="secondary">{moment(edit.edited_at).format("LLL")}</Text>
            {edit.changes_summary && (
              <div style={{ marginTop: "8px" }}>
                <Text>{edit.changes_summary}</Text>
              </div>
            )}
          </Card>
        ))}
      </Modal>

      <Modal
        title="Final Report Edit History"
        open={finalReportHistoryVisible}
        onCancel={() => setFinalReportHistoryVisible(false)}
        footer={[
          <Button
            key="close"
            onClick={() => setFinalReportHistoryVisible(false)}
          >
            Close
          </Button>,
        ]}
        width={600}
      >
        {incident.final_reports[0]?.edit_history?.map((edit, index) => (
          <Card key={edit.id} style={{ marginBottom: "8px" }}>
            <Text strong>
              {edit.edited_by.first_name} {edit.edited_by.last_name}
            </Text>
            <br />
            <Text type="secondary">{moment(edit.edited_at).format("LLL")}</Text>
            {edit.changes_summary && (
              <div style={{ marginTop: "8px" }}>
                <Text>{edit.changes_summary}</Text>
              </div>
            )}
          </Card>
        ))}
      </Modal>

      <ShareIncidentModal
        visible={shareModalVisible}
        incident={incident}
        onCancel={handleCloseShareModal}
        onSuccess={() => {
          setShareModalVisible(false);
          message.success('Incident shared successfully');
        }}
      />
    </Modal>
  );
};

export default IncidentDetailModal;
