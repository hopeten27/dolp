import React, { useState, useEffect } from "react";
import { Steps, ConfigProvider, theme } from "antd";
import { useTheme } from "../../context/ThemeContext";
import DefacementIncidentForm from "./DefacementIncidentForm";
import IocForm from "./IocForm";
import ReviewForm from "./ReviewForm";
import "../../styles/AddIncidentForm.css";
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';

const { Step } = Steps;

const DefacementAddIncidentForm = ({ onSubmit, onCancel }) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [currentStep, setCurrentStep] = useState(0);
  const [incidentData, setIncidentData] = useState(null);
  const [iocs, setIocs] = useState([
    {
      ioc_type: "",
      fileList: [],
      count: "",
      percentage: "",
      ioc_value: "",
      source: "",
      source_other: "",
    },
  ]);
  const [isIRAdmin, setIsIRAdmin] = useState(false);
  const [ThreatIntelSources, setThreatIntelSources] = useState([]);
  const [sourceOther, setSourceOther] = useState({});

  const resetState = () => {
    setIsIRAdmin(user?.role === 'IR_ADMIN');
    setCurrentStep(0);
    setIncidentData(null);
    setIocs([
      {
        ioc_type: "",
        fileList: [],
        count: "",
        percentage: "",
        ioc_value: "",
        source: "",
        source_other: "",
      },
    ]);
    setThreatIntelSources([]);
    setSourceOther({});
  };

  useEffect(() => {
    setIsIRAdmin(user?.role === 'IR_ADMIN');
    // Check if user can create defacement cases
    if (user && !['SOC_ANALYST', 'IR_ADMIN'].includes(user.role)) {
      onCancel(); // Close the form if user doesn't have permission
    }
  }, [user, onCancel]);

  useEffect(() => {
    if (!incidentData) {
      resetState();
    }
  }, []);

  const handleSubmit = () => {
    const payload = {
      ...incidentData,
      iocs: isIRAdmin ? [] : iocs,
    };
    onSubmit(payload);
    resetState();
  };

  return (
    <div className={isDarkMode ? "dark-mode" : ""}>
      <div
        className={`incident-steps-container ${isDarkMode ? "dark-mode" : ""}`}
      >
        <Steps
          current={currentStep}
          className="incident-steps"
          style={{ backgroundColor: isDarkMode ? "#1a1a1a" : "white" }}
        >
          <Step title="Defacement Details" />
          {!isIRAdmin && <Step title="Add IOCs" />}
          <Step title="Review" />
        </Steps>
      </div>

      {currentStep === 0 && (
        <DefacementIncidentForm
          setCurrentStep={setCurrentStep}
          setIncidentData={setIncidentData}
          setThreatIntelSources={setThreatIntelSources}
          onCancel={onCancel}
          isIRAdmin={isIRAdmin}
          initialValues={incidentData}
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
          isDefacement={true}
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
          isIRAdmin={isIRAdmin}
        />
      )}
    </div>
  );
};

export default DefacementAddIncidentForm;