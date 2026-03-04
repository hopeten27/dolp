import React, { useState, useEffect } from "react";
import { Steps, ConfigProvider, theme } from "antd";
import { useTheme } from "../../context/ThemeContext";
import IncidentForm from "./IncidentForm";
import IocForm from "./IocForm";
import ReviewForm from "./ReviewForm";
import "../../styles/AddIncidentForm.css";
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';

const { Step } = Steps;

const AddIncidentForm = ({ onSubmit, onCancel, defacementMode = false }) => {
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
  const [countries, setCountries] = useState([]);
  const [commonAssetNames, setCommonAssetNames] = useState([]);
  const [attackTypes, setAttackTypes] = useState([]);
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
    setCountries([]);
    setCommonAssetNames([]);
    setAttackTypes([]);
    setThreatIntelSources([]);
    setSourceOther({});
  };

  useEffect(() => {
    setIsIRAdmin(user?.role === 'IR_ADMIN');
  }, [user]);

  // Only reset state on initial mount if no data is present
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

  useEffect(() => {
    console.log("AddIncidentForm: Current iocs state:", iocs);
  }, [iocs]);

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
          <Step title="Incident Details" />
          {!isIRAdmin && <Step title="Add IOCs" />}
          <Step title="Review" />
        </Steps>
      </div>

      {currentStep === 0 && (
        <IncidentForm
          setCurrentStep={setCurrentStep}
          setIncidentData={setIncidentData}
          setCountries={setCountries}
          setCommonAssetNames={setCommonAssetNames}
          setAttackTypes={setAttackTypes}
          setThreatIntelSources={setThreatIntelSources}
          onCancel={onCancel}
          isIRAdmin={isIRAdmin}
          initialValues={incidentData}
          defacementMode={defacementMode}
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
          incidentId={null}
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
          isIRAdmin={isIRAdmin}
        />
      )}
    </div>
  );
};

export default AddIncidentForm;