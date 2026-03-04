import React, { useState, useEffect } from "react";
import { Steps, message, ConfigProvider, theme } from "antd";
import DefacementIncidentForm from "./DefacementIncidentForm";
import IocForm from "./IocForm";
import ReviewForm from "./ReviewForm";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import "../../styles/AddIncidentForm.css";
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';

const { Step } = Steps;

const EditDefacementForm = ({ incidentId, onSubmit, onCancel }) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [currentStep, setCurrentStep] = useState(0);
  const [incidentData, setIncidentData] = useState({});
  const [iocs, setIocs] = useState([]);
  const [ThreatIntelSources, setThreatIntelSources] = useState([]);
  const [sourceOther, setSourceOther] = useState({});
  const [isIRAdmin, setIsIRAdmin] = useState(false);

  useEffect(() => {
    setCurrentStep(0);
  }, [incidentId]);

  useEffect(() => {
    setIsIRAdmin(user?.role === 'IR_ADMIN');
  }, [user]);

  useEffect(() => {
    const fetchIncidentData = async () => {
      try {
        const response = await api.get(`/incidents/${incidentId}/`);
        const incident = response.data;

        const formattedIncident = {
          alert_name: incident.alert_name || "",
          source_ip: incident.source_ip || "",
          destination_ip: incident.destination_ip || "",
          date: incident.date ? new Date(incident.date) : null,
          attack_origin: incident.attack_origin || "",
          attack_type: incident.attack_type || "",
          asset_name: incident.asset_name || "",
          severity: incident.severity || "",
          shift: incident.shift || "",
          summary: incident.summary || "",
          impact: incident.impact || "",
          recommendation: incident.recommendation || "",
          http_status: incident.http_status || "",
          status: incident.status || "PENDING_SOC_REVIEW",
          defacement_details: incident.defacement_details || {}
        };

        setIncidentData(formattedIncident);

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
            }
          } catch (imageError) {
            console.warn("EditDefacementForm: Could not fetch IOC images:", imageError);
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
            }
          } catch (fileError) {
            console.warn("EditDefacementForm: Could not fetch IOC files:", fileError);
          }
        }

        const fetchedIocs = incident.iocs?.map((ioc) => {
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
                id: image.id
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
                id: file.id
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
            files: ioc.files || []
          };
        }) || [];

        setIocs(fetchedIocs.length > 0 ? fetchedIocs : []);

        const initialSourceOther = fetchedIocs.reduce((acc, ioc, index) => ({
          ...acc,
          [index]: ioc.source === "Other",
        }), {});
        setSourceOther(initialSourceOther);
      } catch (error) {
        console.error("Failed to fetch incident data:", error);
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
            <Step title="Defacement Details" />
            {!isIRAdmin && <Step title="Edit IOCs" />}
            <Step title="Review" />
          </Steps>
        </div>

        {currentStep === 0 && (
          <DefacementIncidentForm
            setCurrentStep={setCurrentStep}
            setIncidentData={setIncidentData}
            setThreatIntelSources={setThreatIntelSources}
            onCancel={onCancel}
            initialValues={incidentData}
            key={incidentId}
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
            isDefacement={!!(incidentData?.attack_type === 'Defacement' || incidentData?.attack_type === 'Website Defacement' || incidentData?.defacement_details)}
          />
        )}
        {(currentStep === 2 || (currentStep === 1 && isIRAdmin)) && (
          <ReviewForm
            incidentData={incidentData}
            iocs={iocs}
            setCurrentStep={setCurrentStep}
            onSubmit={() => {
              onSubmit();
              // Force refresh of parent component
              window.dispatchEvent(new CustomEvent('incidentUpdated', {
                detail: { incidentId }
              }));
            }}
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

export default EditDefacementForm;