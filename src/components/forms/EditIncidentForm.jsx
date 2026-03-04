import React, { useState, useEffect } from "react";
import { Steps, message, ConfigProvider, theme } from "antd";
import IncidentForm from "./IncidentForm";
import IocForm from "./IocForm";
import ReviewForm from "./ReviewForm";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import "../../styles/AddIncidentForm.css";
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';

const { Step } = Steps;

const EditIncidentForm = ({ incidentId, onSubmit, onCancel }) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [currentStep, setCurrentStep] = useState(0);
  const [incidentData, setIncidentData] = useState({});
  const [iocs, setIocs] = useState([]);
  const [ThreatIntelSources, setThreatIntelSources] = useState([]);
  const [sourceOther, setSourceOther] = useState({});
  const [isIRAdmin, setIsIRAdmin] = useState(false);

  // Reset currentStep when incidentId changes
  useEffect(() => {
    console.log("EditIncidentForm: incidentId changed:", incidentId);
    setCurrentStep(0); // Reset to IncidentForm
  }, [incidentId]);

  // Check if user is IR Admin
  useEffect(() => {
    setIsIRAdmin(user?.role === 'IR_ADMIN');
  }, [user]);

  useEffect(() => {
    const fetchIncidentData = async () => {
      try {
        const response = await api.get(`/incidents/${incidentId}/`);
        const incident = response.data;
        console.log("EditIncidentForm: Fetched Incident Data:", incident);

        // If the API doesn't include images in the initial response, fetch them separately
        if (incident.iocs && incident.iocs.length > 0 && !incident.iocs[0].images) {
          try {
            const imagesResponse = await api.get(`/api/ioc-images/`);
            if (imagesResponse.data && Array.isArray(imagesResponse.data)) {
              // Map images to their respective IOCs
              const iocImagesMap = {};
              imagesResponse.data.forEach(image => {
                if (!iocImagesMap[image.ioc_id]) {
                  iocImagesMap[image.ioc_id] = [];
                }
                iocImagesMap[image.ioc_id].push(image);
              });
              
              // Add images to incident IOCs
              incident.iocs = incident.iocs.map(ioc => ({
                ...ioc,
                images: iocImagesMap[ioc.id] || []
              }));
              
              console.log("EditIncidentForm: Added IOC images to incident data", incident.iocs);
            }
          } catch (imageError) {
            console.warn("EditIncidentForm: Could not fetch IOC images:", imageError);
            // Continue with the rest of the function even if image fetching fails
          }
        }

        // Fetch IOC files if they're not included in the initial response
        if (incident.iocs && incident.iocs.length > 0 && !incident.iocs[0].files) {
          try {
            const filesResponse = await api.get(`/api/ioc-files/`);
            if (filesResponse.data && Array.isArray(filesResponse.data)) {
              // Map files to their respective IOCs
              const iocFilesMap = {};
              filesResponse.data.forEach(file => {
                if (!iocFilesMap[file.ioc]) {
                  iocFilesMap[file.ioc] = [];
                }
                iocFilesMap[file.ioc].push(file);
              });
              
              // Add files to incident IOCs
              incident.iocs = incident.iocs.map(ioc => ({
                ...ioc,
                files: iocFilesMap[ioc.id] || []
              }));
              
              console.log("EditIncidentForm: Added IOC files to incident data", incident.iocs);
            }
          } catch (fileError) {
            console.warn("EditIncidentForm: Could not fetch IOC files:", fileError);
            // Continue with the rest of the function even if file fetching fails
          }
        }

        let incidentDate = null;
        if (incident.date) {
          const parsedDate = new Date(incident.date);
          if (!isNaN(parsedDate.getTime())) {
            incidentDate = parsedDate;
          } else {
            console.warn("EditIncidentForm: Invalid date in API response:", incident.date);
          }
        }

        // Parse IP addresses from space-separated strings to arrays
        const parseIPAddresses = (ipData) => {
          console.log("EditIncidentForm: parseIPAddresses input:", ipData, "type:", typeof ipData);
          if (!ipData) return [];
          
          // If it's already an array, return it
          if (Array.isArray(ipData)) {
            console.log("EditIncidentForm: IP data is already an array:", ipData);
            return ipData;
          }
          
          // If it's a string, split by both space and comma for backward compatibility
          if (typeof ipData === 'string') {
            const result = ipData.split(/[,\s]+/).map(ip => ip.trim()).filter(ip => ip.length > 0);
            console.log("EditIncidentForm: Parsed IP string to array:", result);
            return result;
          }
          
          console.log("EditIncidentForm: Invalid IP data format:", ipData);
          return [];
        };

        const parseHttpStatus = (statusData) => {
          console.log("EditIncidentForm: parseHttpStatus input:", statusData, "type:", typeof statusData);
          if (!statusData || statusData === "NONE") return [];
          
          // If it's already an array, return it
          if (Array.isArray(statusData)) {
            console.log("EditIncidentForm: HTTP status data is already an array:", statusData);
            return statusData;
          }
          
          // If it's a string, split by both space and comma for backward compatibility
          if (typeof statusData === 'string') {
            const result = statusData.split(/[,\s]+/).map(status => status.trim()).filter(status => status.length > 0);
            console.log("EditIncidentForm: Parsed HTTP status string to array:", result);
            return result;
          }
          
          console.log("EditIncidentForm: Invalid HTTP status data format:", statusData);
          return [];
        };

        const formattedIncident = {
          alert_name: incident.alert_name || "",
          source_ip: parseIPAddresses(incident.source_ip),
          destination_ip: parseIPAddresses(incident.destination_ip),
          date: incidentDate,
          attack_origin: incident.attack_origin || "",
          attack_type: incident.attack_type || "",
          asset_name: incident.asset_name || "",
          severity: incident.severity || "",
          shift: incident.shift || "",
          summary: incident.summary || "",
          impact: incident.impact || "",
          recommendation: incident.recommendation || "",
          http_status: parseHttpStatus(incident.http_status),
          status: incident.status || "PENDING_SOC_REVIEW",
        };
        console.log("EditIncidentForm: Formatted Incident Data:", formattedIncident);
        setIncidentData(formattedIncident);

        const fetchedIocs = incident.iocs.map((ioc) => {
          // Convert IOC images to fileList format if they exist
          const fileList = ioc.images && ioc.images.length > 0 
            ? ioc.images.map((image, index) => ({
                uid: `-${index}`,
                name: image.name || `Image ${index + 1}`,
                status: 'done',
                url: image.url,
                thumbUrl: image.url,
                response: { url: image.url },
                iocId: ioc.id,
                id: image.id // Preserve the image ID for tracking deletions
              }))
            : [];
            
          // Convert IOC files to documentList format if they exist
          const documentList = ioc.files && ioc.files.length > 0
            ? ioc.files.map((file, index) => ({
                uid: `-${index}`,
                name: file.file_name || `File ${index + 1}`,
                status: 'done',
                url: file.file,
                response: { url: file.file },
                iocId: ioc.id,
                id: file.id // Preserve the file ID for tracking deletions
              }))
            : [];
            
          return {
            id: ioc.id,
            ioc_type: ioc.ioc_type || "",
            ioc_value: ioc.ioc_value || "",
            description: ioc.description || "",
            source: ioc.source || "",
            source_other: ioc.source === "Other" ? ioc.source || "" : "",
            count: ioc.count || "",
            percentage: ioc.percentage || "",
            fileList: fileList,
            documentList: documentList,
            files: ioc.files || [] // Keep the original files array for reference
          };
        });
        console.log("EditIncidentForm: Fetched IOCs:", fetchedIocs);
        // Use functional update to avoid dependency on iocs
        setIocs(prevIocs => fetchedIocs.length > 0 ? fetchedIocs : prevIocs);

        const initialSourceOther = fetchedIocs.reduce((acc, ioc, index) => ({
          ...acc,
          [index]: ioc.source === "Other",
        }), {});
        setSourceOther(initialSourceOther);
      } catch (error) {
        console.error("EditIncidentForm: Failed to fetch incident data:", error);
        message.error("Failed to load incident data.");
      }
    };

    fetchIncidentData();
  }, [incidentId]);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorBgContainer: isDarkMode ? '#1a1a1a' : '#ffffff',
          colorText: isDarkMode ? '#d0d0d0' : '#000000',
          colorBorderSecondary: isDarkMode ? '#303030' : '#f0f0f0',
          colorPrimary: isDarkMode ? '#177ddc' : '#1890ff',
        },
      }}
    >
      <div className={`edit-incident-form ${isDarkMode ? "dark-mode" : ""}`}>
        <div
          className={`incident-steps-container ${isDarkMode ? "dark-mode" : ""}`}
        >
          <Steps
            current={currentStep}
            className="incident-steps"
            style={{ backgroundColor: isDarkMode ? "#1a1a1a" : "white" }}
          >
            <Step title="Incident Details" />
            {!isIRAdmin && <Step title="Edit IOCs" />}
            <Step title="Review" />
          </Steps>
        </div>

        {currentStep === 0 && (
          <IncidentForm
            setCurrentStep={setCurrentStep}
            setIncidentData={setIncidentData}
            setThreatIntelSources={setThreatIntelSources}
            onCancel={onCancel}
            initialValues={incidentData}
            key={incidentId} // Force remount on incidentId change
            isIRAdmin={isIRAdmin}
          />
        )}
        {currentStep === 1 && !isIRAdmin && (
          <IocForm
            iocs={iocs}
            setIocs={setIocs}
            setCurrentStep={setCurrentStep}
            ThreatIntelSources={ThreatIntelSources}
            sourceOther={sourceOther}
            setSourceOther={setSourceOther}
            isDefacement={!!(incidentData?.attack_type === 'Defacement' || incidentData?.attack_type === 'Website Defacement')}
          />
        )}
        {(currentStep === 2 || (currentStep === 1 && isIRAdmin)) && (
          <ReviewForm
            incidentData={incidentData}
            iocs={iocs}
            setCurrentStep={setCurrentStep}
            onSubmit={onSubmit}
            setIncidentData={setIncidentData}
            setIocs={setIocs}
            incidentId={incidentId}
            isIRAdmin={isIRAdmin}
          />
        )}
      </div>
    </ConfigProvider>
  );
};

export default EditIncidentForm;