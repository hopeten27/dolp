import React, { useState, useEffect } from "react";
import {
  Modal,
  Input,
  message,
  Spin,
  Avatar,
  Button,
  Checkbox,
  ConfigProvider,
  theme,
  Switch,
  Radio,
  Divider,
  Tooltip,
  Select,
} from "antd";
import {
  UserOutlined,
  SearchOutlined,
  LockOutlined,
  UnlockOutlined,
  StarOutlined,
} from "@ant-design/icons";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import PriorityGridCalculator from "../common/PriorityGridCalculator";

const apiUrl = import.meta.env.VITE_APP_API_URL;

const AssignIncidentModal = ({ visible, incident, onCancel, onSuccess, context = 'panel' }) => {
  const { isDarkMode } = useTheme();
  const [irAnalysts, setIrAnalysts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [selectedAnalysts, setSelectedAnalysts] = useState([]);
  const [isConfidential, setIsConfidential] = useState(false);
  const [leadAnalystId, setLeadAnalystId] = useState(null);
  const [previouslyAssigned, setPreviouslyAssigned] = useState([]);
  const [priority, setPriority] = useState(null);
  const [impact, setImpact] = useState(null);
  const [urgency, setUrgency] = useState(null);
  const [initialPriority, setInitialPriority] = useState(null);
  const [assignmentMap, setAssignmentMap] = useState({}); // analystId -> {impact, urgency, priority, is_lead}
  const [prefillReady, setPrefillReady] = useState(false);
  const [clearedPriority, setClearedPriority] = useState(false);

  useEffect(() => {
    if (visible) {
      fetchIrAnalysts();
      // First try to prefill from incident payload (already contains assignments like IncidentDetailModal)
      tryPrefillFromIncident();
      // Then refresh from API to ensure latest
      fetchCurrentAssignments();
    }
  }, [visible, incident]);

  // Also react when assignments arrive on the incident after initial open
  useEffect(() => {
    if (!visible) return;
    tryPrefillFromIncident();
  }, [visible, incident?.assignments]);

  const tryPrefillFromIncident = () => {
    if (!incident) return;
    const assignments = incident.assignments || [];
    const activeAssignments = (assignments || []).filter((a) => a.status === "ACTIVE");
    if (activeAssignments.length === 0) return;

    const assignedAnalystIds = activeAssignments.map((a) => a.assigned_to?.id).filter(Boolean);
    setPreviouslyAssigned(assignedAnalystIds);
    if (selectedAnalysts.length === 0) {
      setSelectedAnalysts(assignedAnalystIds);
    }

    // Build lookup map like the details modal uses implicitly
    const map = {};
    activeAssignments.forEach((a) => {
      if (a?.assigned_to?.id != null) {
        map[a.assigned_to.id] = {
          impact: a.impact || null,
          urgency: a.urgency || null,
          priority: a.priority || null,
          is_lead: !!a.is_lead,
        };
      }
    });
    setAssignmentMap(map);

    // Prefer lead; else any with priority; else first
    const lead = activeAssignments.find((a) => a.is_lead);
    const chosen = lead || activeAssignments.find((a) => a.priority) || activeAssignments[0];
    setLeadAnalystId(lead ? lead.assigned_to.id : null);
    const nextImpact = chosen?.impact || null;
    const nextUrgency = chosen?.urgency || null;
    const nextPriority = chosen?.priority || null;
    setImpact(nextImpact);
    setUrgency(nextUrgency);
    setPriority(nextPriority);
    setInitialPriority(nextPriority);
    setIsConfidential(!!incident.is_confidential);
    setPrefillReady(true);
    setClearedPriority(false);
  };

  const fetchCurrentAssignments = async () => {
    if (!incident?.id) return;
    
    try {
      const response = await api.get(`/incident-assignments/?incident=${incident.id}`);
      const assignments = response.data.results || response.data;
      // eslint-disable-next-line no-console
      console.log('[ASSIGN_MODAL] assignments response:', assignments);
      
      // Get currently active assignments
      const activeAssignments = (assignments || []).filter((assignment) => assignment.status === "ACTIVE");
      // eslint-disable-next-line no-console
      console.log('[ASSIGN_MODAL] activeAssignments (ACTIVE):', activeAssignments);

      if (activeAssignments.length > 0) {
        // Set previously assigned analysts
        const assignedAnalystIds = activeAssignments.map(
          (assignment) => assignment.assigned_to.id
        );
        setPreviouslyAssigned(assignedAnalystIds);
        setSelectedAnalysts(assignedAnalystIds);

        // Build a map for quick lookup by analyst id
        const map = {};
        activeAssignments.forEach(a => {
          if (a?.assigned_to?.id != null) {
            map[a.assigned_to.id] = {
              impact: a.impact || null,
              urgency: a.urgency || null,
              priority: a.priority || null,
              is_lead: !!a.is_lead,
            };
          }
        });
        setAssignmentMap(map);

        // Set lead analyst if one exists
        const leadAnalyst = activeAssignments.find((a) => a.is_lead);
        setLeadAnalystId(leadAnalyst ? leadAnalyst.assigned_to.id : null);

        // Choose a current selection to prefill: prefer lead, otherwise first selected, otherwise first active
        const currentAnalystId = leadAnalyst
          ? leadAnalyst.assigned_to.id
          : (assignedAnalystIds[0] || activeAssignments[0]?.assigned_to?.id || null);
        const selectedAssignment = currentAnalystId ? map[currentAnalystId] : null;
        const nextImpact = selectedAssignment?.impact || null;
        const nextUrgency = selectedAssignment?.urgency || null;
        const nextPriority = selectedAssignment?.priority || null;
        setImpact(nextImpact);
        setUrgency(nextUrgency);
        setPriority(nextPriority);
        setInitialPriority(nextPriority);

        // Set confidentiality status
        setIsConfidential(incident.is_confidential || false);
      } else {
        // Reset selections for new assignment
        setSelectedAnalysts([]);
        setPreviouslyAssigned([]);
        setIsConfidential(false);
        setLeadAnalystId(null);
        setImpact(null);
        setUrgency(null);
        setPriority(null);
        setInitialPriority(null);
        setAssignmentMap({});
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
      // Fallback to incident data if API fails
      setSelectedAnalysts([]);
      setPreviouslyAssigned([]);
      setIsConfidential(incident?.is_confidential || false);
      setLeadAnalystId(null);
      setImpact(null);
      setUrgency(null);
      setPriority(null);
      setInitialPriority(null);
      setAssignmentMap({});
    }
    finally {
      setPrefillReady(true);
    }
  };

  // Keep the form values in sync when user changes selection
  useEffect(() => {
    if (clearedPriority) return; // do not override user's cleared state
    // Prefer explicit lead selection
    const preferredAnalystId = leadAnalystId || (selectedAnalysts.length === 1 ? selectedAnalysts[0] : null);
    if (preferredAnalystId && assignmentMap[preferredAnalystId]) {
      const a = assignmentMap[preferredAnalystId];
      setImpact(a.impact || null);
      setUrgency(a.urgency || null);
      setPriority(a.priority || null);
      setInitialPriority(a.priority || null);
      return;
    }
    // Otherwise, try first selected that has data
    const fallbackId = selectedAnalysts.find(id => assignmentMap[id]);
    if (fallbackId) {
      const a = assignmentMap[fallbackId];
      setImpact(a.impact || null);
      setUrgency(a.urgency || null);
      setPriority(a.priority || null);
      setInitialPriority(a.priority || null);
      return;
    }
    // No known assignment data; do not override manual edits
  }, [leadAnalystId, selectedAnalysts, assignmentMap, clearedPriority]);

  const fetchIrAnalysts = async () => {
    setLoading(true);
    try {
      const response = await api.get("/users/ir-analysts/");
      const analysts = response.data.results || response.data;
      // Exclude deactivated users
      const activeAnalysts = (analysts || []).filter((u) => u.is_active !== false);
      setIrAnalysts(activeAnalysts);
    } catch (error) {
      console.error("Error fetching IR Analysts:", error);
      message.error("Failed to fetch IR Analysts");
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async () => {
    if (selectedAnalysts.length === 0) {
      message.warning("Please select at least one analyst");
      return;
    }

    if (selectedAnalysts.length > 1 && !leadAnalystId) {
      message.warning(
        "Please select a lead analyst when assigning to multiple analysts"
      );
      return;
    }

    try {
      // Check if this is a reassignment (has previous assignments)
      const isReassignment = previouslyAssigned.length > 0;
      
      const baseUrl = '/incidents';
      // Debug: print payload we are about to send
      // eslint-disable-next-line no-console
      console.log("[ASSIGN_MODAL] submit:", {
        path: isReassignment
          ? (context === 'list' ? `/incidents/incident_list_role_based/${incident.id}/reassign/` : `${baseUrl}/${incident.id}/reassign/`)
          : `${baseUrl}/${incident.id}/assign/`,
        analyst_ids: selectedAnalysts,
        previously_assigned_ids: previouslyAssigned,
        lead_analyst_id: leadAnalystId || (selectedAnalysts.length === 1 ? selectedAnalysts[0] : null),
        is_confidential: isConfidential,
        priority,
        impact,
        urgency,
      });
      
      if (isReassignment) {
        const response = await api.post(`${context === 'list' ? `/incidents/incident_list_role_based/${incident.id}/reassign` : `${baseUrl}/${incident.id}/reassign`}/`, {
          analyst_ids: selectedAnalysts,
          previously_assigned_ids: previouslyAssigned,
          lead_analyst_id:
            leadAnalystId ||
            (selectedAnalysts.length === 1 ? selectedAnalysts[0] : null),
          is_confidential: isConfidential,
          priority: priority,
          impact: impact,
          urgency: urgency,
        });
        message.success('Incident reassigned successfully');
      } else {
        await api.post(`${baseUrl}/${incident.id}/assign/`, {
          analyst_ids: selectedAnalysts,
          previously_assigned_ids: previouslyAssigned,
          lead_analyst_id:
            leadAnalystId ||
            (selectedAnalysts.length === 1 ? selectedAnalysts[0] : null),
          is_confidential: isConfidential,
          priority: priority,
          impact: impact,
          urgency: urgency,
        });
        message.success('Incident assigned successfully');
      }

      if (onSuccess) onSuccess();
      onCancel();
    } catch (error) {
      console.error("Error assigning incident:", error);
      message.error("Failed to assign incident");
    }
  };

  const toggleAnalystSelection = (analystId) => {
    setSelectedAnalysts((prev) => {
      if (prev.includes(analystId)) {
        // If removing the lead analyst, clear the lead analyst selection
        if (leadAnalystId === analystId) {
          setLeadAnalystId(null);
        }
        return prev.filter((id) => id !== analystId);
      }
      // If this is the first analyst selected and no lead is set, make them the lead
      const newSelected = [...prev, analystId];
      if (newSelected.length === 1 && !leadAnalystId) {
        setLeadAnalystId(analystId);
      }
      return newSelected;
    });
  };

  const handleLeadAnalystChange = (analystId) => {
    setLeadAnalystId(analystId);
    console.log("Lead analyst changed to:", analystId); // Add logging for debugging
  };

  const handleClearPriority = () => {
    setImpact(null);
    setUrgency(null);
    setPriority(null);
    setInitialPriority(null);
    setClearedPriority(true);
  };

  const filteredAnalysts = irAnalysts.filter((analyst) =>
    `${analyst.first_name} ${analyst.last_name}`
      .toLowerCase()
      .includes(searchText.toLowerCase())
  );

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorBgContainer: isDarkMode ? "#1a1a1a" : "#ffffff",
          colorText: isDarkMode ? "#d0d0d0" : "#000000",
          colorBorderSecondary: isDarkMode ? "#303030" : "#f0f0f0",
          colorPrimary: isDarkMode ? "#177ddc" : "#1890ff",
        },
      }}
    >
      <Modal
        title={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#000000" }}>
            Assign Incident to IR Analyst
          </span>
        }
        open={visible}
        onCancel={onCancel}
        width={500}
        style={{
          top: "50%",
          transform: "translateY(-50%)",
        }}
        bodyStyle={{
          backgroundColor: isDarkMode ? "#1a1a1a" : "#f8f9fa",
          borderRadius: "8px",
          padding: "20px",
        }}
        footer={
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ color: isDarkMode ? "#a0a0a0" : "#666" }}>
              {selectedAnalysts.length} analyst
              {selectedAnalysts.length !== 1 ? "s" : ""} selected
            </span>
            <Button
              type="primary"
              disabled={selectedAnalysts.length === 0}
              onClick={handleAssign}
              style={{
                borderRadius: "6px",
                boxShadow: isDarkMode
                  ? "0 2px 4px rgba(23,125,220,0.2)"
                  : "0 2px 4px rgba(24,144,255,0.2)",
              }}
            >
              Assign to Selected ({selectedAnalysts.length})
            </Button>
          </div>
        }
      >
        <Spin spinning={loading}>
          <div
            style={{
              marginBottom: 16,
              backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f2f5",
              padding: "16px",
              borderRadius: "8px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center" }}>
                <Tooltip title="Mark incident as confidential. Only assigned analysts will be able to view it.">
                  <span
                    style={{
                      marginRight: 8,
                      color: isDarkMode ? "#a0a0a0" : "#666",
                    }}
                  >
                    Confidential:
                  </span>
                </Tooltip>
                <Switch
                  checkedChildren={<LockOutlined />}
                  unCheckedChildren={<UnlockOutlined />}
                  checked={isConfidential}
                  onChange={setIsConfidential}
                />
              </div>
              {selectedAnalysts.length > 1 && (
                <div style={{ display: "flex", alignItems: "center" }}>
                  <Tooltip title="Select a lead analyst for this incident">
                    <span
                      style={{
                        marginRight: 8,
                        color: isDarkMode ? "#a0a0a0" : "#666",
                      }}
                    >
                      Lead Required
                    </span>
                  </Tooltip>
                  <StarOutlined style={{ color: "#faad14" }} />
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginBottom: 8 }}>
              <Button size="small" onClick={handleClearPriority} disabled={!impact && !urgency && !priority}>
                Clear priority
              </Button>
            </div>
            {prefillReady && (
            <PriorityGridCalculator
              key={`calc-${incident?.id}-${leadAnalystId || 'none'}-${clearedPriority ? 'cleared' : (initialPriority || 'np')}`}
              onPriorityChange={setPriority}
              onPriorityDataChange={({ impact, urgency }) => {
                // Already uppercase from calculator
                setImpact(impact);
                setUrgency(urgency);
                if (impact || urgency) setClearedPriority(false);
              }}
              initialImpact={impact}
              initialUrgency={urgency}
              initialPriority={initialPriority}
            />)}
          </div>

          <div style={{ marginBottom: 16 }}>
            <Input
              prefix={
                <SearchOutlined
                  style={{ color: isDarkMode ? "#a0a0a0" : undefined }}
                />
              }
              placeholder="Search members..."
              onChange={(e) => setSearchText(e.target.value)}
              style={{
                borderRadius: "8px",
                padding: "8px",
                backgroundColor: isDarkMode ? "#2a2a2a" : "white",
                boxShadow: isDarkMode
                  ? "0 2px 4px rgba(0,0,0,0.2)"
                  : "0 2px 4px rgba(0,0,0,0.05)",
                color: isDarkMode ? "#d0d0d0" : undefined,
              }}
            />
          </div>

          <div
            style={{
              maxHeight: "400px",
              overflowY: "auto",
              backgroundColor: isDarkMode ? "#2a2a2a" : "white",
              borderRadius: "8px",
              padding: "8px",
              boxShadow: isDarkMode
                ? "0 2px 4px rgba(0,0,0,0.2)"
                : "0 2px 4px rgba(0,0,0,0.05)",
            }}
          >
            {filteredAnalysts.map((analyst) => (
              <div
                key={analyst.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "12px 8px",
                  borderBottom: `1px solid ${
                    isDarkMode ? "#3a3a3a" : "#f0f0f0"
                  }`,
                  transition: "all 0.3s",
                  backgroundColor: selectedAnalysts.includes(analyst.id)
                    ? isDarkMode
                      ? "#1f3a58"
                      : "#e6f7ff"
                    : isDarkMode
                    ? "#2a2a2a"
                    : "white",
                  borderRadius: "4px",
                  marginBottom: "4px",
                }}
              >
                <Checkbox
                  checked={selectedAnalysts.includes(analyst.id)}
                  style={{ marginRight: 12 }}
                  onChange={() => toggleAnalystSelection(analyst.id)}
                />

                <Avatar
                  src={analyst.photo ? `${apiUrl}${analyst.photo}` : null}
                  icon={!analyst.photo && <UserOutlined />}
                  style={{
                    marginRight: 12,
                    backgroundColor: isDarkMode ? "#177ddc" : "#1890ff",
                    boxShadow: isDarkMode
                      ? "0 2px 4px rgba(23,125,220,0.2)"
                      : "0 2px 4px rgba(24,144,255,0.2)",
                  }}
                />

                <div style={{ flexGrow: 1 }}>
                  <div
                    style={{
                      fontWeight: 500,
                      fontSize: "14px",
                      color: isDarkMode ? "#e0e0e0" : undefined,
                    }}
                  >
                    {analyst.first_name} {analyst.last_name}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: isDarkMode ? "#a0a0a0" : "#666",
                    }}
                  >
                    {analyst.username}
                  </div>
                </div>

                {selectedAnalysts.includes(analyst.id) && (
                  <div style={{ marginLeft: "auto" }}>
                    {selectedAnalysts.length > 1 ? (
                      <Radio
                        checked={leadAnalystId === analyst.id}
                        onChange={() => handleLeadAnalystChange(analyst.id)}
                        style={{
                          color:
                            leadAnalystId === analyst.id
                              ? "#faad14"
                              : undefined,
                        }}
                      >
                        <Tooltip title="Set as lead analyst">
                          <StarOutlined
                            style={{
                              color:
                                leadAnalystId === analyst.id
                                  ? "#faad14"
                                  : isDarkMode
                                  ? "#a0a0a0"
                                  : "#666",
                              fontSize: "16px",
                            }}
                          />
                        </Tooltip>
                      </Radio>
                    ) : (
                      <Tooltip title="Default lead analyst (single assignment)">
                        <StarOutlined
                          style={{
                            color: "#faad14",
                            fontSize: "16px",
                          }}
                        />
                      </Tooltip>
                    )}
                  </div>
                )}
              </div>
            ))}

            {filteredAnalysts.length === 0 && (
              <div
                style={{
                  padding: "16px",
                  textAlign: "center",
                  color: isDarkMode ? "#a0a0a0" : "#666",
                }}
              >
                No analysts found matching your search
              </div>
            )}
          </div>

          {selectedAnalysts.length > 0 && (
            <div
              style={{
                marginTop: 16,
                padding: "12px",
                backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f2f5",
                borderRadius: "8px",
                fontSize: "13px",
                color: isDarkMode ? "#a0a0a0" : "#666",
              }}
            >
              <div style={{ marginBottom: 8 }}>
                <span style={{ fontWeight: 500 }}>Selected Analysts:</span>{" "}
                {selectedAnalysts.length}
              </div>

              {leadAnalystId && (
                <div>
                  <span style={{ fontWeight: 500 }}>Lead Analyst:</span>{" "}
                  {irAnalysts.find((a) => a.id === leadAnalystId)?.first_name +
                    " " +
                    irAnalysts.find((a) => a.id === leadAnalystId)?.last_name}
                </div>
              )}

              {isConfidential && (
                <div
                  style={{
                    marginTop: 8,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <LockOutlined
                    style={{
                      marginRight: 4,
                      color: isDarkMode ? "#177ddc" : "#1890ff",
                    }}
                  />
                  <span>This incident will be marked as confidential</span>
                </div>
              )}
            </div>
          )}
        </Spin>
      </Modal>
    </ConfigProvider>
  );
};

export default AssignIncidentModal;
