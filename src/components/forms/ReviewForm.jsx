import React, { useState, useEffect, useContext } from "react";
import { Button, message, Row, Col, Card, Image, Tag } from "antd";
import { FileOutlined, DownloadOutlined, DownOutlined, UpOutlined } from "@ant-design/icons";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import {
  deleteIocImage,
  fetchIocImages,
  deleteIocFile,
  fetchIocFiles,
} from "../../services/incidentUtils";
import dayjs from "dayjs";
import { AuthContext } from '../../context/AuthContext';

const ReviewForm = ({
  incidentData,
  iocs,
  setCurrentStep,
  onSubmit,
  setIncidentData,
  setIocs,
  incidentId,
  isIRAdmin,
}) => {
  const { isDarkMode } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const [sourceIPsExpanded, setSourceIPsExpanded] = useState(false);
  const [destIPsExpanded, setDestIPsExpanded] = useState(false);
  const [httpStatusExpanded, setHttpStatusExpanded] = useState(false);
  const { user } = useContext(AuthContext);

  // Fetch images and files for existing IOCs when component mounts
  useEffect(() => {
    const fetchImagesAndFilesForExistingIocs = async () => {
      const updatedIocs = [...iocs];
      let hasChanges = false;

      for (let i = 0; i < iocs.length; i++) {
        const ioc = iocs[i];
        // Only fetch images/files for IOCs that have an ID (existing IOCs) and don't already have data loaded
        if (ioc.id) {
          // Fetch images
          if (!ioc.images || ioc.images.length === 0) {
            try {
              console.log(`ReviewForm: Fetching images for IOC ID ${ioc.id}`);
              const images = await fetchIocImages(incidentId, ioc.id);
              if (Array.isArray(images) && images.length > 0) {
                if (ioc.fileList && ioc.fileList.length > 0) {
                  const fileListIds = ioc.fileList
                    .filter(
                      (file) => file.id || (file.response && file.response.id)
                    )
                    .map(
                      (file) => file.id || (file.response && file.response.id)
                    );
                  const filteredImages = images.filter((img) =>
                    fileListIds.includes(img.id)
                  );
                  updatedIocs[i] = {
                    ...updatedIocs[i],
                    images: filteredImages,
                  };
                } else {
                  updatedIocs[i] = { ...updatedIocs[i], images };
                }
                hasChanges = true;
                console.log(
                  `ReviewForm: Loaded ${images.length} images for IOC ID ${ioc.id}`,
                  images
                );
              }
            } catch (error) {
              console.error(
                `ReviewForm: Error fetching images for IOC ID ${ioc.id}:`,
                error
              );
            }
          }
          // Fetch files
          if (!ioc.files || ioc.files.length === 0) {
            try {
              console.log(`ReviewForm: Fetching files for IOC ID ${ioc.id}`);
              const files = await fetchIocFiles(incidentId, ioc.id);
              if (Array.isArray(files) && files.length > 0) {
                if (ioc.documentList && ioc.documentList.length > 0) {
                  const documentListIds = ioc.documentList
                    .filter(
                      (file) => file.id || (file.response && file.response.id)
                    )
                    .map(
                      (file) => file.id || (file.response && file.response.id)
                    );
                  const filteredFiles = files.filter((file) =>
                    documentListIds.includes(file.id)
                  );
                  updatedIocs[i] = { ...updatedIocs[i], files: filteredFiles };
                } else {
                  updatedIocs[i] = { ...updatedIocs[i], files: [] };
                }
                hasChanges = true;
                console.log(
                  `ReviewForm: Loaded ${files.length} files for IOC ID ${ioc.id}`,
                  files
                );
              }
            } catch (error) {
              console.error(
                `ReviewForm: Error fetching files for IOC ID ${ioc.id}:`,
                error
              );
            }
          }
        }
      }

      if (hasChanges) {
        setIocs(updatedIocs);
      }
    };

    if (iocs && iocs.length > 0) {
      fetchImagesAndFilesForExistingIocs();
    }
  }, [iocs, setIocs, incidentId]);

  const handleFinalSubmit = async () => {
    try {
      if (submitting) {
        return;
      }

      if (!incidentData) {
        message.error(
          "No incident data available. Please fill in the incident form."
        );
        setCurrentStep(0);
        return;
      }

      const isIRAdmin = user?.role === "IR_ADMIN";

      const isDefacement = !!incidentData?.defacement_details;

      const validIocs = isDefacement 
        ? iocs.filter((ioc) => 
            ioc.ioc_type || ioc.ioc_value || ioc.source || 
            (ioc.fileList && ioc.fileList.length > 0) ||
            (ioc.documentList && ioc.documentList.length > 0)
          )
        : iocs.filter((ioc) => ioc.ioc_type && ioc.source);

      if (validIocs.length === 0 && !isIRAdmin && !isDefacement) {
        message.error(
          "Please add at least one valid IOC with Type, Description, and Threat Intelligence Source."
        );
        setCurrentStep(1);
        return;
      }

      setSubmitting(true);

      let newIncidentId = incidentId;
      if (!incidentId) {
        const incidentPayload = {
          ...incidentData,
          date:
            incidentData.date instanceof Date
              ? incidentData.date.toISOString()
              : null,
        };
        console.log(
          "ReviewForm: Creating incident with payload:",
          incidentPayload
        );
        const response = await api.post("/incidents/", incidentPayload);
        newIncidentId = response.data.id;
        console.log("ReviewForm: Incident created, ID:", newIncidentId);

        // Upload incident attachments for IR Admin
        if (isIRAdmin && incidentData.attachments && incidentData.attachments.length > 0) {
          for (const file of incidentData.attachments) {
            if (file.originFileObj) {
              const formData = new FormData();
              formData.append("file", file.originFileObj);
              console.log("ReviewForm: Uploading incident attachment:", file.name);
              await api.post(`/incidents/${newIncidentId}/upload_attachment/`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
              });
            }
          }
        }

        for (const ioc of validIocs) {
          const iocPayload = {
            ioc_type: ioc.ioc_type || "Unknown",
            ioc_value: ioc.ioc_value || "",
            count: ioc.count || null,
            percentage: ioc.percentage || null,
            source: ioc.source === "Other" ? ioc.source_other : (ioc.source || "Unknown"),
            description: ioc.description || ioc.ioc_value || "",
          };
          console.log("ReviewForm: Sending IOC payload:", iocPayload);
          const iocResponse = await api.post(
            `/incidents/${newIncidentId}/add_ioc/`,
            iocPayload
          );
          const iocId = iocResponse.data.id;
          console.log("ReviewForm: IOC added, ID:", iocId);

          if (ioc.fileList && ioc.fileList.length > 0) {
            for (const fileItem of ioc.fileList) {
              const formData = new FormData();
              formData.append("image", fileItem.originFileObj);
              formData.append("ioc_id", iocId);
              console.log(
                "ReviewForm: Uploading image for IOC:",
                fileItem.name,
                "IOC ID:",
                iocId
              );
              await api.post(
                `/incidents/${newIncidentId}/upload_ioc_image/`,
                formData,
                {
                  headers: { "Content-Type": "multipart/form-data" },
                }
              );
            }
          } else if (ioc.file) {
            const formData = new FormData();
            formData.append("image", ioc.file);
            formData.append("ioc_id", iocId);
            console.log(
              "ReviewForm: Uploading single image:",
              ioc.file.name,
              "IOC ID:",
              iocId
            );
            await api.post(
              `/incidents/${newIncidentId}/upload_ioc_image/`,
              formData,
              {
                headers: { "Content-Type": "multipart/form-data" },
              }
            );
          }

          if (ioc.documentList && ioc.documentList.length > 0) {
            for (const fileItem of ioc.documentList) {
              const formData = new FormData();
              formData.append("file", fileItem.originFileObj);
              formData.append("ioc_id", iocId);
              console.log(
                "ReviewForm: Uploading document for IOC:",
                fileItem.name,
                "IOC ID:",
                iocId
              );
              await api.post(
                `/incidents/${newIncidentId}/upload_ioc_file/`,
                formData,
                {
                  headers: { "Content-Type": "multipart/form-data" },
                }
              );
            }
          }
        }
        message.success("New case created successfully");
        // Clear localStorage after successful creation
        localStorage.removeItem('incident_form_new');
        localStorage.removeItem('ioc_form_new');
        localStorage.removeItem('ioc_source_other_new');
      } else {
        const incidentPayload = {
          ...incidentData,
          date:
            incidentData.date instanceof Date
              ? incidentData.date.toISOString()
              : null,
        };
        console.log(
          "ReviewForm: Updating incident with payload:",
          incidentPayload
        );
        await api.put(`/incidents/${incidentId}/`, incidentPayload);

        // Handle incident attachments for IR Admin
        if (isIRAdmin && incidentData.attachments) {
          // Upload new attachments
          for (const file of incidentData.attachments) {
            if (file.originFileObj) {
              const formData = new FormData();
              formData.append("file", file.originFileObj);
              console.log("ReviewForm: Uploading new incident attachment:", file.name);
              await api.post(`/incidents/${incidentId}/upload_attachment/`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
              });
            }
          }
        }

        for (const ioc of validIocs) {
          const iocPayload = {
            ioc_type: ioc.ioc_type || "Unknown",
            ioc_value: ioc.ioc_value || "",
            count: ioc.count || null,
            percentage: ioc.percentage || null,
            source: ioc.source === "Other" ? ioc.source_other : (ioc.source || "Unknown"),
            description: ioc.description || ioc.ioc_value || "",
          };
          console.log("ReviewForm: Sending IOC payload:", iocPayload);

          let iocId;
          if (ioc.id) {
            console.log(
              "ReviewForm: Updating IOC with ID:",
              ioc.id,
              "Payload:",
              iocPayload
            );
            await api.put(
              `/incidents/${incidentId}/add_ioc/${ioc.id}/`,
              iocPayload
            );
            console.log("ReviewForm: IOC updated, ID:", ioc.id);
            iocId = ioc.id;
          } else {
            console.log("ReviewForm: Adding new IOC with payload:", iocPayload);
            const iocResponse = await api.post(
              `/incidents/${incidentId}/add_ioc/`,
              iocPayload
            );
            iocId = iocResponse.data.id;
            console.log("ReviewForm: IOC added, ID:", iocId);
          }

          if (ioc.fileList || ioc.id) {
            let existingImageIds = [];
            try {
              const images = await fetchIocImages(incidentId, iocId);
              if (Array.isArray(images)) {
                existingImageIds = images.map((img) => img.id);
              }
            } catch (error) {
              console.warn(
                "ReviewForm: Could not fetch existing IOC images:",
                error
              );
            }

            const remainingImageIds = (ioc.fileList || [])
              .filter(
                (fileItem) =>
                  fileItem.id || (fileItem.response && fileItem.response.id)
              )
              .map(
                (fileItem) =>
                  fileItem.id || (fileItem.response && fileItem.response.id)
              );

            const removedImageIds = existingImageIds.filter(
              (id) => !remainingImageIds.includes(id)
            );
            console.log("ReviewForm: Images to delete:", removedImageIds);

            if (removedImageIds.length > 0) {
              for (const imageId of removedImageIds) {
                if (!imageId) {
                  console.warn(
                    "ReviewForm: Skipping deletion of image with invalid ID"
                  );
                  continue;
                }

                try {
                  console.log(
                    `ReviewForm: Deleting image ID: ${imageId} for IOC: ${iocId}`
                  );
                  const result = await deleteIocImage(incidentId, imageId);
                  console.log(
                    `ReviewForm: Delete result for image ${imageId}:`,
                    result
                  );
                } catch (error) {
                  console.error(
                    `ReviewForm: Error deleting image ${imageId}:`,
                    error
                  );
                }
              }
            }

            if (ioc.fileList && ioc.fileList.length > 0) {
              for (const fileItem of ioc.fileList) {
                if (fileItem.originFileObj) {
                  const formData = new FormData();
                  formData.append("image", fileItem.originFileObj);
                  formData.append("ioc_id", iocId);
                  console.log(
                    "ReviewForm: Uploading new image for IOC:",
                    fileItem.name,
                    "IOC ID:",
                    iocId
                  );
                  await api.post(
                    `/incidents/${incidentId}/upload_ioc_image/`,
                    formData,
                    {
                      headers: { "Content-Type": "multipart/form-data" },
                    }
                  );
                }
              }
            }
          } else if (ioc.file) {
            const formData = new FormData();
            formData.append("image", ioc.file);
            formData.append("ioc_id", iocId);
            console.log(
              "ReviewForm: Uploading single image:",
              ioc.file.name,
              "IOC ID:",
              iocId
            );
            await api.post(
              `/incidents/${incidentId}/upload_ioc_image/`,
              formData,
              {
                headers: { "Content-Type": "multipart/form-data" },
              }
            );
          }

          if (ioc.documentList || ioc.id) {
            let existingFileIds = [];
            try {
              const files = await fetchIocFiles(incidentId, iocId);
              if (Array.isArray(files)) {
                existingFileIds = files.map((file) => file.id);
              }
            } catch (error) {
              console.warn(
                "ReviewForm: Could not fetch existing IOC files:",
                error
              );
            }

            const remainingFileIds = (ioc.documentList || [])
              .filter((file) => file.id || (file.response && file.response.id))
              .map((file) => file.id || (file.response && file.response.id));

            const removedFileIds = existingFileIds.filter(
              (id) => !remainingFileIds.includes(id)
            );
            console.log("ReviewForm: Files to delete:", removedFileIds);

            if (removedFileIds.length > 0) {
              for (const fileId of removedFileIds) {
                if (!fileId) {
                  console.warn(
                    "ReviewForm: Skipping deletion of file with invalid ID"
                  );
                  continue;
                }

                try {
                  console.log(
                    `ReviewForm: Deleting file ID: ${fileId} for IOC: ${iocId}`
                  );
                  const result = await deleteIocFile(incidentId, fileId);
                  console.log(
                    `ReviewForm: Delete result for file ${fileId}:`,
                    result
                  );
                } catch (error) {
                  console.error(
                    `ReviewForm: Error deleting file ${fileId}:`,
                    error
                  );
                }
              }
            }

            if (ioc.documentList && ioc.documentList.length > 0) {
              for (const fileItem of ioc.documentList) {
                if (fileItem.originFileObj) {
                  const formData = new FormData();
                  formData.append("file", fileItem.originFileObj);
                  formData.append("ioc_id", iocId);
                  console.log(
                    "ReviewForm: Uploading new file for IOC:",
                    fileItem.name,
                    "IOC ID:",
                    iocId
                  );
                  await api.post(
                    `/incidents/${incidentId}/upload_ioc_file/`,
                    formData,
                    {
                      headers: { "Content-Type": "multipart/form-data" },
                    }
                  );
                }
              }
            }
          }
        }
        message.success("Case updated successfully");
      }

      onSubmit();
    } catch (error) {
      console.error(
        "ReviewForm: Error details:",
        error.response?.data || error
      );
      const errorMessage =
        error.response?.data?.detail ||
        Object.entries(error.response?.data || {})
          .map(([key, value]) => `${key}: ${value}`)
          .join(", ") ||
        error.message ||
        "An unknown error occurred";
      message.error(`Failed to update incident: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreviousStep = () => {
    setCurrentStep(isIRAdmin ? 0 : 1);
  };

  const formatDate = (date) => {
    if (!date) return isIRAdmin ? "N/A" : "Not specified";
    const dayjsDate = dayjs(date);
    if (!dayjsDate.isValid()) return isIRAdmin ? "N/A" : "Not specified";
    return dayjsDate.format("MMMM D, YYYY HH:mm");
  };

  const renderDefacementDetails = () => {
    if (!incidentData.defacement_details) return null;
    
    const defacement = incidentData.defacement_details;
    return (
      <Card
        title={
          <div
            style={{
              color: isDarkMode ? "#e0e0e0" : "#1a237e",
              fontSize: "18px",
              fontWeight: "600",
            }}
          >
            Defacement Details
          </div>
        }
        style={{
          backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
          color: isDarkMode ? "#e0e0e0" : "#333333",
          marginBottom: "20px",
          boxShadow: isDarkMode
            ? "0 2px 8px rgba(0, 0, 0, 0.3)"
            : "0 2px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        <Row gutter={[16, 16]}>
          <Col span={12}>
            <div className="review-item">
              <strong>Mirror Saved On:</strong> {dayjs(defacement.mirror_saved_on).format("YYYY-MM-DD HH:mm:ss")}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Notified By:</strong> {defacement.notified_by}
            </div>
          </Col>
          <Col span={24}>
            <div className="review-item">
              <strong>Defaced Domain:</strong> {defacement.domain}
            </div>
          </Col>
          <Col span={8}>
            <div className="review-item">
              <strong>IP Address:</strong> {defacement.ip_address}
            </div>
          </Col>
          <Col span={8}>
            <div className="review-item">
              <strong>Country:</strong> {defacement.country || "N/A"}
            </div>
          </Col>
          <Col span={8}>
            <div className="review-item">
              <strong>System:</strong> {defacement.system || "N/A"}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Web Server:</strong> {defacement.web_server || "Unknown"}
            </div>
          </Col>
        </Row>
      </Card>
    );
  };

  const renderIncidentDetails = () => {
    return (
      <Card
        title={
          <div
            style={{
              color: isDarkMode ? "#e0e0e0" : "#1a237e",
              fontSize: "18px",
              fontWeight: "600",
            }}
          >
            Incident Details
          </div>
        }
        style={{
          backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
          color: isDarkMode ? "#e0e0e0" : "#333333",
          marginBottom: "20px",
          boxShadow: isDarkMode
            ? "0 2px 8px rgba(0, 0, 0, 0.3)"
            : "0 2px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        <Row gutter={[16, 16]}>
          <Col span={12}>
            <div className="review-item">
              <strong>{isIRAdmin ? "Incident Name" : "Alert Name"}:</strong>{" "}
              {incidentData.alert_name || (isIRAdmin ? "N/A" : "Not specified")}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Date:</strong> {formatDate(incidentData.date)}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Source IP:</strong>{" "}
              {incidentData.source_ip ? (
                <div style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-start',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  gap: '4px'
                }}>
                  {(Array.isArray(incidentData.source_ip)
                    ? incidentData.source_ip
                    : incidentData.source_ip.split(/[,\s]+/)).map((ip, idx) => {
                      const allSourceIPs = Array.isArray(incidentData.source_ip)
                        ? incidentData.source_ip
                        : incidentData.source_ip.split(/[,\s]+/);
                      const displaySourceIPs = sourceIPsExpanded ? allSourceIPs : allSourceIPs.slice(0, 5);
                      const remainingSourceCount = allSourceIPs.length - 5;

                      if (idx < displaySourceIPs.length) {
                        return (
                          <Tag key={idx} color="blue" style={{ fontSize: '14px', flex: 'none' }}>
                            {ip.trim()}
                          </Tag>
                        );
                      }
                      return null;
                    })}
                  {!sourceIPsExpanded && (Array.isArray(incidentData.source_ip)
                    ? incidentData.source_ip
                    : incidentData.source_ip.split(/[,\s]+/)).length > 5 && (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => setSourceIPsExpanded(true)}
                        style={{ padding: '0', marginLeft: '8px', flex: 'none' }}
                      >
                        Show More (+{(Array.isArray(incidentData.source_ip)
                          ? incidentData.source_ip
                          : incidentData.source_ip.split(/[,\s]+/)).length - 5})
                      </Button>
                    )}
                  {sourceIPsExpanded && (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => setSourceIPsExpanded(false)}
                      style={{ padding: '0', marginLeft: '8px', flex: 'none' }}
                    >
                      Show Less
                    </Button>
                  )}
                </div>
              ) : (
                isIRAdmin ? "N/A" : "Not specified"
              )}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Destination IP:</strong>{" "}
              {incidentData.destination_ip ? (
                <div style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-start',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  gap: '4px'
                }}>
                  {(Array.isArray(incidentData.destination_ip)
                    ? incidentData.destination_ip
                    : incidentData.destination_ip.split(/[,\s]+/)).map((ip, idx) => {
                      const allDestIPs = Array.isArray(incidentData.destination_ip)
                        ? incidentData.destination_ip
                        : incidentData.destination_ip.split(/[,\s]+/);
                      const displayDestIPs = destIPsExpanded ? allDestIPs : allDestIPs.slice(0, 5);
                      const remainingDestCount = allDestIPs.length - 5;

                      if (idx < displayDestIPs.length) {
                        return (
                          <Tag key={idx} color="green" style={{ fontSize: '14px', flex: 'none' }}>
                            {ip.trim()}
                          </Tag>
                        );
                      }
                      return null;
                    })}
                  {!destIPsExpanded && (Array.isArray(incidentData.destination_ip)
                    ? incidentData.destination_ip
                    : incidentData.destination_ip.split(/[,\s]+/)).length > 5 && (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => setDestIPsExpanded(true)}
                        style={{ padding: '0', marginLeft: '8px', flex: 'none' }}
                      >
                        Show More (+{(Array.isArray(incidentData.destination_ip)
                          ? incidentData.destination_ip
                          : incidentData.destination_ip.split(/[,\s]+/)).length - 5})
                      </Button>
                    )}
                  {destIPsExpanded && (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => setDestIPsExpanded(false)}
                      style={{ padding: '0', marginLeft: '8px', flex: 'none' }}
                    >
                      Show Less
                    </Button>
                  )}
                </div>
              ) : (
                isIRAdmin ? "N/A" : "Not specified"
              )}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Attack Origin:</strong>{" "}
              {incidentData.attack_origin || (isIRAdmin ? "N/A" : "Not specified")}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Attack Type:</strong>{" "}
              {incidentData.attack_type || (isIRAdmin ? "N/A" : "Not specified")}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>HTTP Status:</strong>{" "}
              {incidentData.http_status && incidentData.http_status !== "NONE" ? (
                <div style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  maxWidth: '100%',
                  gap: '4px'
                }}>
                  {(Array.isArray(incidentData.http_status)
                    ? incidentData.http_status
                    : incidentData.http_status.split(/[,\s]+/)).map((status, idx) => {
                      const allStatuses = Array.isArray(incidentData.http_status)
                        ? incidentData.http_status
                        : incidentData.http_status.split(/[,\s]+/);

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
                  {!httpStatusExpanded && (Array.isArray(incidentData.http_status)
                    ? incidentData.http_status
                    : incidentData.http_status.split(/[,\s]+/)).length > 5 && (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => setHttpStatusExpanded(true)}
                        style={{ padding: '0', marginLeft: '8px', flex: 'none' }}
                      >
                        Show More (+{(Array.isArray(incidentData.http_status)
                          ? incidentData.http_status
                          : incidentData.http_status.split(/[,\s]+/)).length - 5})
                      </Button>
                    )}
                  {httpStatusExpanded && (Array.isArray(incidentData.http_status)
                    ? incidentData.http_status
                    : incidentData.http_status.split(/[,\s]+/)).length > 5 && (
                      <Button
                        type="link"
                        size="small"
                        onClick={() => setHttpStatusExpanded(false)}
                        style={{ padding: '0', marginLeft: '8px', flex: 'none' }}
                      >
                        Show Less
                      </Button>
                    )}
                </div>
              ) : (
                isIRAdmin ? "N/A" : "Not specified"
              )}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Asset Name:</strong>{" "}
              {incidentData.asset_name || (isIRAdmin ? "N/A" : "Not specified")}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Severity:</strong>{" "}
              {incidentData.severity || (isIRAdmin ? "N/A" : "Not specified")}
            </div>
          </Col>
          <Col span={12}>
            <div className="review-item">
              <strong>Shift:</strong> {incidentData.shift || (isIRAdmin ? "N/A" : "Not specified")}
            </div>
          </Col>
          {!(isIRAdmin && incidentData.status === "ADMIN_APPROVED") && (
            <Col span={12}>
              <div className="review-item">
                <strong>Status:</strong>{" "}
                {incidentData.status
                  ? incidentData.status.replace(/_/g, " ")
                  : (isIRAdmin ? "N/A" : "Not specified")}
              </div>
            </Col>
          )}
          <Col span={24}>
            <div className="review-item">
              <strong>Summary:</strong>
              <div>{incidentData.summary || (isIRAdmin ? "N/A" : "Not specified")}</div>
            </div>
          </Col>
          <Col span={24}>
            <div className="review-item">
              <strong>Impact:</strong>
              <div>{incidentData.impact || (isIRAdmin ? "N/A" : "Not specified")}</div>
            </div>
          </Col>
          <Col span={24}>
            <div className="review-item">
              <strong>Recommendation:</strong>
              <div>{incidentData.recommendation || (isIRAdmin ? "N/A" : "Not specified")}</div>
            </div>
          </Col>
          {isIRAdmin && ((incidentData.attachments && incidentData.attachments.length > 0) || (incidentData.incident_attachments && incidentData.incident_attachments.length > 0)) && (
            <Col span={24}>
              <div className="review-item">
                <strong>Attachments:</strong>
                <div style={{ marginTop: "12px" }}>
                  {(incidentData.attachments || incidentData.incident_attachments || []).map((file, index) => {
                    const fileUrl = file.url || (file.response && file.response.url) || file.thumbUrl || (file.file?.startsWith('http') ? file.file : `/api${file.file}`);
                    const fileName = file.name || file.file_name || file.file?.split('/').pop();
                    return (
                      <div
                        key={index}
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
                        {fileUrl && (
                          <Button
                            type="link"
                            icon={<DownloadOutlined />}
                            size="small"
                            style={{ marginLeft: "auto" }}
                            onClick={(e) => {
                              e.preventDefault();
                              if (file.id) {
                                window.open(fileUrl, "_blank");
                              } else {
                                const link = document.createElement('a');
                                link.href = fileUrl;
                                link.download = fileName;
                                link.click();
                              }
                            }}
                          >
                            Download
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </Col>
          )}
        </Row>
      </Card>
    );
  };

  const renderIocDetails = () => {
    if (isIRAdmin) {
      return null;
    }

    if (iocs.length === 0) {
      return (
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
          style={{
            backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
            color: isDarkMode ? "#e0e0e0" : "#333333",
            marginBottom: "20px",
            boxShadow: isDarkMode
              ? "0 2px 8px rgba(0, 0, 0, 0.3)"
              : "0 2px 8px rgba(0, 0, 0, 0.1)",
          }}
        >
          <div
            style={{
              padding: "20px",
              textAlign: "center",
              color: isDarkMode ? "#a0a0a0" : "#666666",
            }}
          >
            No IOCs added for this incident.
          </div>
        </Card>
      );
    }

    return (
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
        style={{
          backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
          color: isDarkMode ? "#e0e0e0" : "#333333",
          marginBottom: "20px",
          boxShadow: isDarkMode
            ? "0 2px 8px rgba(0, 0, 0, 0.3)"
            : "0 2px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        {iocs.map((ioc, index) => (
          <Card
            key={`ioc-${index}`}
            size="small"
            title={
              <div style={{
                color: isDarkMode ? "#e0e0e0" : "#1a237e",
                fontSize: "16px",
                fontWeight: "600"
              }}>
                IOC #{index + 1}
              </div>
            }
            style={{
              marginBottom: "16px",
              backgroundColor: isDarkMode ? "#1f1f1f" : "#fafafa",
              border: `1px solid ${isDarkMode ? "#333" : "#e8e8e8"}`,
              borderRadius: "8px"
            }}
          >
            <div style={{ padding: "8px 0" }}>
              <Row gutter={[16, 16]}>
                {ioc.ioc_value && (
                  <Col span={24}>
                    <div className="review-item">
                      <strong>Description:</strong>
                      <div
                        style={{
                          marginTop: "4px",
                          whiteSpace: "pre-wrap",
                          maxHeight: "120px",
                          overflowY: "auto",
                          padding: "8px",
                          backgroundColor: isDarkMode ? "#1f1f1f" : "#f9f9f9",
                          borderRadius: "4px",
                          border: `1px solid ${isDarkMode ? "#333" : "#e8e8e8"}`,
                        }}
                      >
                        {ioc.ioc_value}
                      </div>
                    </div>
                  </Col>
                )}
                {ioc.ioc_type && (
                  <Col span={12}>
                    <div className="review-item">
                      <strong>IOC Type:</strong> {ioc.ioc_type}
                    </div>
                  </Col>
                )}
                <Col span={12}>
                  <div className="review-item">
                    <strong>Threat Intelligence Source:</strong>{" "}
                    {ioc.source === "Other" ? ioc.source_other || "Not specified" : ioc.source || "Not specified"}
                  </div>
                </Col>

                {ioc.count && (
                  <Col span={12}>
                    <div className="review-item">
                      <strong>Count:</strong> {ioc.count}
                    </div>
                  </Col>
                )}
                {ioc.percentage && (
                  <Col span={12}>
                    <div className="review-item">
                      <strong>Percentage:</strong> {ioc.percentage}
                    </div>
                  </Col>
                )}
                {(ioc.fileList && ioc.fileList.length > 0) && (
                  <Col span={24}>
                    <div className="review-item">
                      <strong>Attached Images:</strong>
                      <Image.PreviewGroup>
                        <Row style={{ marginTop: "12px" }}>
                          {ioc.images &&
                            ioc.images.length > 0 &&
                            ioc.fileList &&
                            ioc.fileList.length > 0 &&
                            ioc.images.map((image, imageIndex) => {
                              const fileListIds = ioc.fileList
                                .filter(
                                  (file) =>
                                    file.id ||
                                    (file.response && file.response.id)
                                )
                                .map(
                                  (file) =>
                                    file.id ||
                                    (file.response && file.response.id)
                                );
                              if (!fileListIds.includes(image.id)) {
                                return null;
                              }
                              return (
                                <Col span={6} key={`image-${image.id}`}>
                                  <Card
                                    hoverable
                                    bodyStyle={{ padding: "12px" }}
                                    cover={
                                      <Image
                                        src={image.image || image.url}
                                        alt={`IOC Image ${imageIndex + 1}`}
                                        style={{
                                          height: "160px",
                                          objectFit: "cover",
                                        }}
                                        preview={{
                                          src: image.image || image.url,
                                        }}
                                        fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYzMPBHMDBsayhILEqEO4DxG0txmrERhM29nYGBddr//5/DGRjYNRkY/l7////39v///y4Dmn+LgeHANwDrkl1AuO+pmgAAADhlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAAqACAAQAAAABAAAAwqADAAQAAAABAAAAwwAAAAD9b/HnAAAHlklEQVR4Ae3dP3PTWBSGcbGzM6GCKqlIBRV0dHRJFarQ0eUT8LH4BnRU0NHR0UEFVdIlFRV7TzRksomPY8uykTk/zewQfKw/9znv4yvJynLv4uLiV2dBoDiBf4qP3/ARuCRABEFAoBEgghggQAQZQKAnYEaQBAQaASKIAQJEkAEEegJmBElAoBEgghggQAQZQKAnYEaQBAQaASKIAQJEkAEEegJmBElAoBEgghggQAQZQKAnYEaQBAQaASKIAQJEkAEEegJmBElAoBEgghgg0Aj8i0JO4OzsrPv69Wv+hi2qPHr0qNvf39+iI97soRIh4f3z58/u7du3SXX7Xt7Z2enevHmzfQe+oSN2apSAPj09TSrb+XKI/f379+08+A0cNRE2ANkupk+ACNPvkSPcAAEibACyXUyfABGm3yNHuAECRNgAZLuYPgEirKlHu7u7XdyytGwHAd8jjNyng4OD7vnz51dbPT8/7z58+NB9+/bt6jU/TI+AGWHEnrx48eJ/EsSmHzx40L18+fLyzxF3ZVMjEyDCiEDjMYZZS5wiPXnyZFbJaxMhQIQRGzHvWR7XCyOCXsOmiDAi1HmPMMQjDpbpEiDCiL358eNHurW/5SnWdIBbXiDCiA38/Pnzrce2YyZ4//59F3ePLNMl4PbpiL2J0L979+7yDtHDhw8vtzzvdGnEXdvUigSIsCLAWavHp/+qM0BcXMd/q25n1vF57TYBp0a3mUzilePj4+7k5KSLb6gt6ydAhPUzXnoPR0dHl79WGTNCfBnn1uvSCJdegQhLI1vvCk+fPu2ePXt2tZOYEV6/fn31dz+shwAR1sP1cqvLntbEN9MxA9xcYjsxS1jWR4AIa2Ibzx0tc44fYX/16lV6NDFLXH+YL32jwiACRBiEbf5KcXoTIsQSpzXx4N28Ja4BQoK7rgXiydbHjx/P25TaQAJEGAguWy0+2Q8PD6/Ki4R8EVl+bzBOnZY95fq9rj9zAkTI2SxdidBHqG9+skdw43borCXO/ZcJdraPWdv22uIEiLA4q7nvvCug8WTqzQveOH26fodo7g6uFe/a17W3+nFBAkRYENRdb1vkkz1CH9cPsVy/jrhr27PqMYvENYNlHAIesRiBYwRy0V+8iXP8+/fvX11Mr7L7ECueb/r48eMqm7FuI2BGWDEG8cm+7G3NEOfmdcTQw4h9/55lhm7DekRYKQPZF2ArbXTAyu4kDYB2YxUzwg0gi/41ztHnfQG26HbGel/crVrm7tNY+/1btkOEAZ2M05r4FB7r9GbAIdxaZYrHdOsgJ/wCEQY0J74TmOKnbxxT9n3FgGGWWsVdowHtjt9Nnvf7yQM2aZU/TIAIAxrw6dOnAWtZZcoEnBpNuTuObWMEiLAx1HY0ZQJEmHJ3HNvGCBBhY6jtaMoEiJB0Z29vL6ls58vxPcO8/zfrdo5qvKO+d3Fx8Wu8zf1dW4p/cPzLly/dtv9Ts/EbcvGAHhHyfBIhZ6NSiIBTo0LNNtScABFyNiqFCBChULMNNSdAhJyNSiEC/wGgKKC4YMA4TAAAAABJRU5ErkJggg=="
                                      />
                                    }
                                  />
                                </Col>
                              );
                            })}
                          {ioc.fileList &&
                            ioc.fileList.length > 0 &&
                            ioc.fileList.map((file, fileIndex) => {
                              if (file.id || (file.response && file.response.id))
                                return null;
                              const fileUrl =
                                file.url ||
                                (file.response && file.response.url) ||
                                file.thumbUrl;
                              const isImage =
                                file.type?.startsWith("image/") ||
                                file.name?.match(
                                  /\.(jpg|jpeg|png|gif|bmp|webp)$/i
                                );
                              return (
                                <Col span={6} key={`new-image-${fileIndex}`}>
                                  <Card
                                    hoverable
                                    bodyStyle={{ padding: "12px" }}
                                    cover={
                                      isImage && fileUrl ? (
                                        <Image
                                          src={fileUrl}
                                          alt={file.name}
                                          style={{
                                            height: "160px",
                                            objectFit: "cover",
                                          }}
                                          preview={{ src: fileUrl, width: '100%' }}
                                        />
                                      ) : (
                                        <div
                                          style={{
                                            height: "160px",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            backgroundColor: isDarkMode
                                              ? "#2a2a2a"
                                              : "#f5f5f5",
                                          }}
                                        >
                                          <FileOutlined
                                            style={{
                                              fontSize: "48px",
                                              color: isDarkMode
                                                ? "#a0a0a0"
                                                : "#666666",
                                            }}
                                          />
                                        </div>
                                      )
                                    }
                                  />
                                </Col>
                              );
                            })}
                        </Row>
                      </Image.PreviewGroup>
                    </div>
                  </Col>
                )}

                {/* Display files based on current form state */}
                {(ioc.documentList && ioc.documentList.length > 0) && (
                  <Col span={24}>
                    <div className="review-item">
                      <strong>Attached Documents:</strong>
                      <Row style={{ marginTop: "12px" }}>
                        {ioc.files &&
                          ioc.files.length > 0 &&
                          ioc.documentList &&
                          ioc.documentList.length > 0 &&
                          ioc.files.map((file) => {
                            if (ioc.documentList && ioc.documentList.length > 0) {
                              const documentListIds = ioc.documentList
                                .filter(
                                  (file) =>
                                    file.id || (file.response && file.response.id)
                                )
                                .map(
                                  (file) =>
                                    file.id || (file.response && file.response.id)
                                );
                              if (!documentListIds.includes(file.id)) {
                                return null;
                              }
                            }
                            const fileUrl = file.file.startsWith("http")
                              ? file.file
                              : `/api${file.file}`;
                            const fileName = file.file_name || file.file.split("/").pop();
                            return (
                              <Col span={12} key={`file-${file.id}`}>
                                <div
                                  style={{
                                    marginBottom: "8px",
                                    padding: "8px",
                                    borderRadius: "4px",
                                    backgroundColor: isDarkMode ? "#1f1f1f" : "#f9f9f9",
                                    display: "flex",
                                    alignItems: "center",
                                    width: "87%",
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", flex: 1, gap: "4px" }}>
                                    <FileOutlined
                                      style={{
                                        color: isDarkMode ? "#1890ff" : "#1890ff",
                                        fontSize: "14px",
                                      }}
                                    />
                                    <span
                                      style={{
                                        color: isDarkMode ? "#1890ff" : "#1890ff",
                                      }}
                                    >
                                      {fileName}
                                    </span>
                                  </div>
                                  <div>
                                    <Button
                                      type="link"
                                      icon={<DownloadOutlined />}
                                      size="small"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        window.open(fileUrl, "_blank");
                                      }}
                                    >
                                      Download
                                    </Button>
                                  </div>
                                </div>
                              </Col>
                            );
                          })}
                        {ioc.documentList &&
                          ioc.documentList.length > 0 &&
                          ioc.documentList.map((file, fileIndex) => {
                            if (file.id || (file.response && file.response.id))
                              return null;
                            return (
                              <Col span={12} key={`new-file-${fileIndex}`}>
                                <div
                                  style={{
                                    marginBottom: "8px",
                                    padding: "8px",
                                    borderRadius: "4px",
                                    backgroundColor: isDarkMode ? "#1f1f1f" : "#f9f9f9",
                                    display: "flex",
                                    alignItems: "center",
                                    width: "87%",
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", flex: 1, gap: "4px" }}>
                                    <FileOutlined
                                      style={{
                                        color: isDarkMode ? "#1890ff" : "#1890ff",
                                        fontSize: "14px",
                                      }}
                                    />
                                    <span
                                      style={{
                                        color: isDarkMode ? "#1890ff" : "#1890ff",
                                      }}
                                    >
                                      {file.name}
                                    </span>
                                  </div>
                                  <div>
                                    <Button
                                      type="link"
                                      icon={<DownloadOutlined />}
                                      size="small"
                                      style={{ visibility: "hidden" }}
                                      disabled
                                    >
                                      Download
                                    </Button>
                                  </div>
                                </div>
                              </Col>
                            );
                          })}
                      </Row>
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          </Card>
        ))}
      </Card>
    );
  };

  return (
    <div className={`review-form ${isDarkMode ? "dark-mode" : ""}`}>
      <div className="review-content">
        {incidentData.defacement_details ? renderDefacementDetails() : renderIncidentDetails()}
        {renderIocDetails()}
      </div>

      <div
        className="flex form-actions"
        style={{ marginTop: "32px", marginBottom: "0", textAlign: "right" }}
      >
        <Button
          onClick={handlePreviousStep}
          style={{
            marginRight: "10px",
            backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f0f0",
            color: isDarkMode ? "#e0e0e0" : "#333333",
            border: isDarkMode ? "1px solid #444" : "1px solid #d9d9d9",
          }}
        >
          Previous
        </Button>
        <Button
          type="primary"
          onClick={handleFinalSubmit}
          loading={submitting}
          style={{
            backgroundColor: isDarkMode ? "#177ddc" : "#1890ff",
            borderColor: isDarkMode ? "#177ddc" : "#1890ff",
          }}
        >
          {incidentId ? "Update Case" : "Create Case"}
        </Button>
      </div>
    </div>
  );
};

export default ReviewForm;
