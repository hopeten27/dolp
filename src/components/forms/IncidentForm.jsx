import React, { useState, useEffect, useCallback } from "react";
import { Form, Input, Button, Select, DatePicker, message, Space, Upload, Popconfirm } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";

import dayjs from "dayjs";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";

dayjs.extend(isSameOrBefore);

const { TextArea } = Input;
const { Option } = Select;

// IP validation function for both IPv4 and IPv6
const validateIPAddress = (ip) => {
  const ipv4Pattern = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  const ipv6Pattern = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$|^(?:[0-9a-fA-F]{1,4}:){1,7}:$|^:(?::[0-9a-fA-F]{1,4}){1,7}$|^[0-9a-fA-F]{1,4}:(?::[0-9a-fA-F]{1,4}){1,6}$|^(?:(?:[0-9a-fA-F]{1,4}:){1,6})[0-9a-fA-F]{1,4}$/;

  return ipv4Pattern.test(ip.trim()) || ipv6Pattern.test(ip.trim());
};

const httpStatusCodes = [
  { code: "NONE", name: "None" },
  { code: "200", name: "OK" },
  { code: "300", name: "Multiple Choices" },
  { code: "400", name: "Bad Request" },
  { code: "401", name: "Unauthorized" },
  { code: "403", name: "Forbidden" },
  { code: "404", name: "Not Found" },
  { code: "500", name: "Internal Server Error" },
  { code: "502", name: "Bad Gateway" },
  { code: "503", name: "Service Unavailable" },
  { code: "OTHER", name: "Other" },
];

const IncidentForm = ({
  setCurrentStep,
  setIncidentData,
  setThreatIntelSources,
  onCancel,
  initialValues,
  isIRAdmin,
  defacementMode = false,
  incidentId = null, // Add incidentId for localStorage key
}) => {
  const { isDarkMode } = useTheme();
  const [form] = Form.useForm();
  const [assetNameOther, setAssetNameOther] = useState(false);
  const [attackTypeOther, setAttackTypeOther] = useState(false);
  const [httpStatusOther, setHttpStatusOther] = useState(false);
  const [countries, setLocalCountries] = useState([]);
  const [commonAssetNames, setLocalCommonAssetNames] = useState([]);
  const [attackTypes, setLocalAttackTypes] = useState([]);
  const [dateValue, setDateValue] = useState(null); // Local state for DatePicker
  const [fileList, setFileList] = useState([]);
  const [showDefacementFields, setShowDefacementFields] = useState(false);

  // Initialize form and date value
  useEffect(() => {
    console.log("IncidentForm: Initial Values Received:", initialValues);
    
    let formData = initialValues;
    
    let normalizedDate = null;
    if (formData?.date) {
      if (formData.date instanceof Date && !isNaN(formData.date.getTime())) {
        normalizedDate = dayjs(formData.date);
      } else if (typeof formData.date === "string") {
        const parsedDate = dayjs(formData.date);
        if (parsedDate.isValid()) {
          normalizedDate = parsedDate;
        } else {
          console.warn("IncidentForm: Invalid date string:", formData.date);
        }
      } else {
        console.warn("IncidentForm: Invalid date format:", formData.date);
      }
    }

    // Parse IP addresses from space-separated strings to arrays
    const parseIPAddresses = (ipData) => {
      console.log("IncidentForm: parseIPAddresses input:", ipData, "type:", typeof ipData);
      if (!ipData) return [];

      // If it's already an array, return it
      if (Array.isArray(ipData)) {
        console.log("IncidentForm: IP data is already an array:", ipData);
        return ipData;
      }

      // If it's a string, split by both space and comma for backward compatibility
      if (typeof ipData === 'string') {
        const result = ipData.split(/[,\s]+/).map(ip => ip.trim()).filter(ip => ip.length > 0);
        console.log("IncidentForm: Parsed IP string to array:", result);
        return result;
      }

      console.log("IncidentForm: Invalid IP data format:", ipData);
      return [];
    };

    // Parse HTTP status codes from space-separated strings to arrays
    const parseHttpStatus = (statusData) => {
      console.log("IncidentForm: parseHttpStatus input:", statusData, "type:", typeof statusData);
      if (!statusData || statusData === "NONE") return [];

      // If it's already an array, return it
      if (Array.isArray(statusData)) {
        console.log("IncidentForm: HTTP status data is already an array:", statusData);
        return statusData;
      }

      // If it's a string, split by both space and comma for backward compatibility
      if (typeof statusData === 'string') {
        const result = statusData.split(/[,\s]+/).map(status => status.trim()).filter(status => status.length > 0 && status !== "NONE");
        console.log("IncidentForm: Parsed HTTP status string to array:", result);
        return result;
      }

      console.log("IncidentForm: Invalid HTTP status data format:", statusData);
      return [];
    };

    const formattedInitialValues = {
      ...formData,
      date: normalizedDate,
      source_ip: parseIPAddresses(formData?.source_ip),
      destination_ip: parseIPAddresses(formData?.destination_ip),
      http_status: parseHttpStatus(formData?.http_status),
      asset_name_other:
        formData?.asset_name === "Other"
          ? formData.asset_name_other || formData.asset_name
          : undefined,
      attack_type_other:
        formData?.attack_type === "Other"
          ? formData.attack_type_other || formData.attack_type
          : undefined,
    };
    console.log("IncidentForm: Formatted Initial Values:", formattedInitialValues);

    // Reset form and set values
    form.resetFields();
    form.setFieldsValue(formattedInitialValues);
    setDateValue(normalizedDate);

    setAssetNameOther(formData?.asset_name === "Other");
    setAttackTypeOther(formData?.attack_type === "Other");
    setShowDefacementFields(defacementMode || formData?.attack_type === "Defacement" || formData?.attack_type === "Website Defacement");
    
    const httpStatusArray = parseHttpStatus(formData?.http_status);
    setHttpStatusOther(httpStatusArray.includes("OTHER"));
    
    // Pre-fill attack type if in defacement mode
    if (defacementMode && !formData?.attack_type) {
      form.setFieldsValue({ attack_type: "Defacement" });
    }

    // Initialize file list for editing - only set if not already set
    if (formData?.attachments && fileList.length === 0) {
      setFileList(formData.attachments);
    } else if (formData?.incident_attachments && fileList.length === 0) {
      const formattedFiles = formData.incident_attachments.map((file, index) => ({
        uid: `-${index}`,
        name: file.file_name || file.file.split('/').pop(),
        status: 'done',
        url: file.file.startsWith('http') ? file.file : `/api${file.file}`,
        response: { url: file.file },
        id: file.id
      }));
      setFileList(formattedFiles);
    }
  }, [initialValues, form, incidentId, fileList.length]);

  // Fetch data
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await api.get("/countries/");
        // Convert dictionary { name: code } to array [{ code, name }]
        const countriesData = Object.entries(response.data).map(([name, code]) => ({
          code,
          name,
        }));
        setLocalCountries(countriesData);
      } catch (error) {
        console.error("Failed to fetch countries:", error);
        message.error("Failed to load country list. Using default options.");
        const defaultCountries = [
          { code: "USA", name: "United States" },
          { code: "JPN", name: "Japan" },
        ];
        setLocalCountries(defaultCountries);
      }
    };
    fetchCountries();

    const fetchAttackTypes = async () => {
      try {
        const response = await api.get("/attack-types/");
        let attackTypesData = response.data || [];
        if (
          attackTypesData.length > 0 &&
          !attackTypesData.some((type) => type.name === "Other")
        ) {
          attackTypesData = [...attackTypesData, { id: "OTHER", name: "Other" }];
        }
        setLocalAttackTypes(attackTypesData);
      } catch (error) {
        console.error("Failed to fetch attack types:", error);
        message.error("Failed to load attack types. Using default options.");
      }
    };
    fetchAttackTypes();

    const fetchAssetNames = async () => {
      try {
        const response = await api.get("/asset-names/");
        let assetNamesData = response.data || [];
        console.log("Asset names data:", assetNamesData);

        // Ensure we have a properly formatted array of asset names
        let formattedAssetNames = [];

        if (Array.isArray(assetNamesData)) {
          formattedAssetNames = assetNamesData.map(asset => {
            if (typeof asset === 'string') {
              return asset;
            } else if (asset && typeof asset === 'object') {
              return asset.name || asset.id || JSON.stringify(asset);
            }
            return String(asset);
          });
        }

        // Add "Other" option if not already present
        if (!formattedAssetNames.includes("Other")) {
          formattedAssetNames.push("Other");
        }

        console.log("Formatted asset names:", formattedAssetNames);
        setLocalCommonAssetNames(formattedAssetNames);
      } catch (error) {
        console.error("Failed to fetch asset names:", error);
        message.error("Failed to load asset names. Using default options.");
        // Set a default list with at least the "Other" option
        setLocalCommonAssetNames(["Other"]);
      }
    };
    fetchAssetNames();

    const fetchThreatIntelSources = async () => {
      try {
        const response = await api.get("/threat-intelligence-sources/");
        setThreatIntelSources(response.data || []);
      } catch (error) {
        console.error("Failed to fetch threat intelligence sources:", error);
        message.error("Failed to load threat intelligence sources.");
      }
    };
    fetchThreatIntelSources();
  }, [
    setThreatIntelSources,
  ]);

  const handleAssetNameChange = useCallback((value) => {
    setAssetNameOther(value === "Other");
    if (value !== "Other") {
      form.setFieldsValue({ asset_name_other: undefined });
    }
  }, [form]);

  const handleAttackTypeChange = useCallback((value) => {
    setAttackTypeOther(value === "Other");
    setShowDefacementFields(value === "Defacement" || value === "Website Defacement");
    if (value !== "Other") {
      form.setFieldsValue({ attack_type_other: undefined });
    }
    if (value !== "Defacement" && value !== "Website Defacement") {
      form.setFieldsValue({ defacement_details: undefined });
    }
  }, [form]);

  const handleHttpStatusChange = useCallback((value) => {
    setHttpStatusOther(value.includes("OTHER"));
    if (!value.includes("OTHER")) {
      form.setFieldsValue({ http_status_other: undefined });
    }
  }, [form]);

  const handleDateChange = useCallback((date) => {
    console.log("IncidentForm: DatePicker Changed:", date);
    setDateValue(date);
    form.setFieldsValue({ date: date });
  }, [form]);

  const handleDatePaste = useCallback((e) => {
    const pastedText = e.clipboardData.getData('text').trim();
    let parsedDate = dayjs(pastedText);
    
    if (parsedDate.isValid()) {
      e.preventDefault();
      setDateValue(parsedDate);
      form.setFieldsValue({ date: parsedDate });
    }
  }, [form]);



  const handleIncidentSubmit = async () => {
    try {
      const values = await form.validateFields();
      console.log("IncidentForm: Form Values:", values);

      // Handle IP addresses - convert arrays to space-separated strings for backend
      const formatIPAddresses = (ipArray) => {
        if (!ipArray || ipArray.length === 0) return "";
        return Array.isArray(ipArray) ? ipArray.join(" ") : ipArray;
      };

      // Handle HTTP status codes - convert arrays to space-separated strings for backend
      const formatHttpStatus = (statusArray) => {
        if (!statusArray || statusArray.length === 0) {
          return isIRAdmin ? "" : "NONE";
        }
        let statuses = Array.isArray(statusArray) ? [...statusArray] : [statusArray];
        if (statuses.includes("OTHER") && values.http_status_other && values.http_status_other.length > 0) {
          statuses = statuses.filter(s => s !== "OTHER");
          const otherCodes = Array.isArray(values.http_status_other) ? values.http_status_other : [values.http_status_other];
          statuses.push(...otherCodes.map(code => code.trim()));
        } else if (statuses.includes("OTHER")) {
          statuses = statuses.filter(s => s !== "OTHER");
        }
        return statuses.join(" ");
      };

      const formattedValues = {
        alert_name: values.alert_name?.trim() || "",
        source_ip: formatIPAddresses(values.source_ip),
        destination_ip: formatIPAddresses(values.destination_ip),
        http_status: formatHttpStatus(values.http_status),
        date: values.date && dayjs.isDayjs(values.date) && values.date.isValid()
          ? values.date.toDate()
          : null,
        attack_origin: values.attack_origin || "",
        attack_type:
          values.attack_type === "Other"
            ? values.attack_type_other?.trim() || ""
            : values.attack_type || "",
        asset_name:
          values.asset_name === "Other"
            ? values.asset_name_other?.trim() || ""
            : values.asset_name || "",
        severity: values.severity || "",
        shift: values.shift || "",
        summary: values.summary?.trim() || "",
        impact: values.impact?.trim() || "",
        recommendation: values.recommendation?.trim() || "",
        // Check if user is IR Admin and set appropriate status
        status: isIRAdmin ? "ADMIN_APPROVED" : "PENDING_SOC_REVIEW",
        attachments: fileList,
        defacement_details: showDefacementFields ? values.defacement_details : null,
      };

      // Skip required field validation for IR Admin
      if (!isIRAdmin) {
        const requiredFields = [
          "alert_name",
          "source_ip",
          "destination_ip",
          "date",
          "attack_origin",
          "attack_type",
          "asset_name",
          "severity",
          "shift",
          "summary",
          "impact",
          "recommendation",
          "http_status",
        ];

        const missingFields = requiredFields.filter(
          (field) => !formattedValues[field] || formattedValues[field] === ""
        );
        if (missingFields.length > 0) {
          console.log("IncidentForm: Missing fields:", missingFields);
          message.error(`Missing required fields: ${missingFields.join(", ")}`);
          return;
        }
      }

      if (
        (isIRAdmin ? formattedValues.severity && formattedValues.severity !== "N/A" : true) &&
        !["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(
          formattedValues.severity
        )
      ) {
        message.error("Invalid severity value");
        return;
      }

      if ((isIRAdmin ? formattedValues.shift : true) && !["DAY", "NIGHT"].includes(formattedValues.shift)) {
        message.error("Invalid shift value");
        return;
      }

      if (
        (isIRAdmin ? formattedValues.attack_origin : true) &&
        formattedValues.attack_origin !== "Unknown" &&
        !countries.some(
          (country) => country.name === formattedValues.attack_origin
        )
      ) {
        message.error("Invalid attack origin country");
        return;
      }

      if (
        (isIRAdmin ? formattedValues.http_status && formattedValues.http_status !== "N/A" : true) &&
        formattedValues.http_status &&
        formattedValues.http_status !== "NONE"
      ) {
        // Parse HTTP status codes for validation
        let statusCodes = [];

        if (typeof formattedValues.http_status === 'string') {
          statusCodes = formattedValues.http_status.split(/[,\s]+/).map(code => code.trim()).filter(code => code.length > 0);
        } else if (Array.isArray(formattedValues.http_status)) {
          statusCodes = formattedValues.http_status.filter(code => code && code.length > 0);
        }

        if (statusCodes.length > 0) {
          const validCodes = httpStatusCodes.map(status => status.code);
          const invalidCodes = statusCodes.filter(code => 
            !validCodes.includes(code) && !/^\d{3}$/.test(code)
          );

          if (invalidCodes.length > 0) {
            message.error(`Invalid HTTP status code(s): ${invalidCodes.join(', ')}. Must be 3-digit numbers.`);
            return;
          }
        }
      }

      console.log("IncidentForm: Setting incidentData:", formattedValues);
      setIncidentData(formattedValues);

      // Skip IOC step for IR Admin users
      setCurrentStep(isIRAdmin ? 1 : 1);
    } catch (error) {
      console.error("IncidentForm: Validation failed:", error);
      const errorFields =
        error.errorFields?.map((field) => field.name[0]) || [];
      console.log("IncidentForm: Error fields:", errorFields);
      message.error(
        `Please fill in all required fields: ${errorFields.join(", ")}`
      );
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      className={`add-incident-form ${isDarkMode ? "dark-mode" : ""}`}
    >
      <Form.Item
        name="alert_name"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            {isIRAdmin ? "Incident Name" : "Alert Name"}
          </span>
        }
        rules={isIRAdmin ? [] : [{ required: true, message: "Please enter alert name" }]}
      >
        <Input placeholder={isIRAdmin ? "Enter incident name here" : "Enter alert name here"} />
      </Form.Item>

      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="source_ip"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Source IP
            </span>
          }
          tooltip={{ title: "Type IP address and press Space to add multiple IPs", overlayStyle: { whiteSpace: 'nowrap' } }}
          rules={isIRAdmin ? [
            {
              validator: (_, value) => {
                if (!value || value.length === 0) {
                  return Promise.resolve();
                }
                const invalidIPs = value.filter(ip => !validateIPAddress(ip));
                if (invalidIPs.length > 0) {
                  return Promise.reject(new Error(`Invalid IP address: ${invalidIPs.join(', ')}`));
                }
                return Promise.resolve();
              },
            },
          ] : [
            { required: true, message: "Please enter source IP" },
            {
              validator: (_, value) => {
                if (!value || value.length === 0) {
                  return Promise.reject(new Error("Please enter source IP"));
                }
                const invalidIPs = value.filter(ip => !validateIPAddress(ip));
                if (invalidIPs.length > 0) {
                  return Promise.reject(new Error(`Invalid IP address: ${invalidIPs.join(', ')}`));
                }
                return Promise.resolve();
              },
            },
          ]}
          style={{ width: "100%" }}
        >
          <Select
            mode="tags"
            style={{ width: '100%' }}
            placeholder="Enter source IP addresses (e.g., 192.168.1.1  2001:db8::1)"
            tokenSeparators={[" "]}
            open={false} // Prevent opening the dropdown
          />
        </Form.Item>

        <Form.Item
          name="destination_ip"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Destination IP
            </span>
          }
          tooltip={{ title: "Type IP address and press Space to add multiple IPs", overlayStyle: { whiteSpace: 'nowrap' } }}
          rules={isIRAdmin ? [
            {
              validator: (_, value) => {
                if (!value || value.length === 0) {
                  return Promise.resolve();
                }
                const invalidIPs = value.filter(ip => !validateIPAddress(ip));
                if (invalidIPs.length > 0) {
                  return Promise.reject(new Error(`Invalid IP address: ${invalidIPs.join(', ')}`));
                }
                return Promise.resolve();
              },
            },
          ] : [
            { required: true, message: "Please enter destination IP" },
            {
              validator: (_, value) => {
                if (!value || value.length === 0) {
                  return Promise.reject(new Error("Please enter destination IP"));
                }
                const invalidIPs = value.filter(ip => !validateIPAddress(ip));
                if (invalidIPs.length > 0) {
                  return Promise.reject(new Error(`Invalid IP address: ${invalidIPs.join(', ')}`));
                }
                return Promise.resolve();
              },
            },
          ]}
          style={{ width: "100%" }}
        >
          <Select
            mode="tags"
            style={{ width: '100%' }}
            placeholder="Enter destination IP addresses (e.g., 192.168.1.1 2001:db8::1)"
            tokenSeparators={[" "]}
            open={false} // Prevent opening the dropdown
          />
        </Form.Item>
      </Space>

      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="date"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Date and Time
            </span>
          }
          rules={isIRAdmin ? [
            {
              validator: (_, value) => {
                if (!value) return Promise.resolve();
                if (!dayjs.isDayjs(value) || !value.isValid()) {
                  return Promise.reject(new Error("Please select a valid date"));
                }
                if (value.isAfter(dayjs())) {
                  return Promise.reject(new Error("Date cannot be in the future"));
                }
                return Promise.resolve();
              },
            },
          ] : [
            { required: true, message: "Please select date and time" },
            {
              validator: (_, value) => {
                if (!value) return Promise.reject(new Error("Please select date and time"));
                if (!dayjs.isDayjs(value) || !value.isValid()) {
                  return Promise.reject(new Error("Please select a valid date"));
                }
                if (value.isAfter(dayjs())) {
                  return Promise.reject(new Error("Date cannot be in the future"));
                }
                return Promise.resolve();
              },
            },
          ]}
          style={{ width: "100%" }}
        >
          <div onPaste={handleDatePaste}>
            <DatePicker
              style={{ width: "100%" }}
              placeholder="Select or paste date and time"
              format="YYYY-MM-DD hh:mm:ss A"
              value={dateValue}
              onChange={handleDateChange}
              disabledDate={(current) => current && current.isAfter(dayjs().endOf('day'))}
              showTime={{
                format: 'hh:mm:ss A',
                use12Hours: true,
              }}
            />
          </div>
        </Form.Item>

        <div style={{ width: "100%" }}>
          <Form.Item
            name="asset_name"
            label={
              <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                Asset Name
              </span>
            }
            rules={isIRAdmin ? [] : [
              { required: true, message: "Please select or enter asset name" },
            ]}
            style={{ width: "100%", marginBottom: assetNameOther ? 0 : 24 }}
          >
            <Select
              placeholder="Select asset name here"
              onChange={handleAssetNameChange}
              showSearch
              filterOption={(input, option) =>
                (option?.children ?? "")
                  .toLowerCase()
                  .startsWith(input.toLowerCase())
              }
            >
              {commonAssetNames.map((asset) => (
                <Option key={asset} value={asset}>
                  {asset}
                </Option>
              ))}
            </Select>
          </Form.Item>

          {assetNameOther && (
            <Form.Item
              name="asset_name_other"
              noStyle
              rules={[{ required: true, message: "Please enter asset name" }]}
            >
              <Input placeholder="Enter asset name here" style={{ marginTop: 4 }} />
            </Form.Item>
          )}
        </div>
      </Space>

      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="attack_origin"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Attack Origin Country
            </span>
          }
          rules={isIRAdmin ? [] : [
            { required: true, message: "Please select attack origin country" },
          ]}
          style={{ width: "100%" }}
        >
          <Select
            placeholder="Select attack origin country here"
            loading={!countries.length}
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "")
                .toLowerCase()
                .includes(input.toLowerCase())
            }
          >
            <Option key="unknown" value="Unknown">
              Unknown
            </Option>
            {countries.map((country) => (
              <Option key={country.code} value={country.name}>
                {country.name}
              </Option>
            ))}
          </Select>
        </Form.Item>

        <div style={{ width: "100%" }}>
          <Form.Item
            name="attack_type"
            label={
              <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                Attack Type
              </span>
            }
            rules={isIRAdmin ? [] : [{ required: true, message: "Please select attack type" }]}
            style={{ width: "100%", marginBottom: attackTypeOther ? 0 : 24 }}
          >
            <Select
              placeholder="Select attack type here"
              showSearch
              onChange={handleAttackTypeChange}
              filterOption={(input, option) =>
                (option?.children ?? "")
                  .toLowerCase()
                  .startsWith(input.toLowerCase())
              }
            >
              {attackTypes.map((type) => (
                <Option key={type.id || type.name} value={type.name}>
                  {type.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          {attackTypeOther && (
            <Form.Item
              name="attack_type_other"
              noStyle
              rules={[{ required: true, message: "Please enter attack type" }]}
            >
              <Input placeholder="Enter attack type here" style={{ marginTop: 4 }} />
            </Form.Item>
          )}
        </div>
      </Space>

      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="severity"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Severity
            </span>
          }
          rules={isIRAdmin ? [] : [{ required: true, message: "Please select severity" }]}
          style={{ width: "100%" }}
        >
          <Select
            placeholder="Select severity level here"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "")
                .toLowerCase()
                .startsWith(input.toLowerCase())
            }
          >
            <Option value="LOW">Low</Option>
            <Option value="MEDIUM">Medium</Option>
            <Option value="HIGH">High</Option>
            <Option value="CRITICAL">Critical</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="shift"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Shift
            </span>
          }
          rules={isIRAdmin ? [] : [{ required: true, message: "Please select shift" }]}
          style={{ width: "100%" }}
        >
          <Select
            placeholder="Select shift here"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "")
                .toLowerCase()
                .startsWith(input.toLowerCase())
            }
          >
            <Option value="DAY">Day</Option>
            <Option value="NIGHT">Night</Option>
          </Select>
        </Form.Item>
      </Space>

      <Space style={{ width: "100%", gap: "16px" }}>
        <div style={{ width: "100%" }}>
          <Form.Item
            name="http_status"
            label={
              <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                HTTP Status
              </span>
            }
            tooltip={{ title: "Select multiple HTTP status codes or choose 'Other' to add custom codes", overlayStyle: { whiteSpace: 'nowrap' } }}
            rules={isIRAdmin ? [] : [{ required: true, message: "Please select HTTP status code" }]}
            style={{ width: "100%", marginBottom: httpStatusOther ? 0 : 24 }}
          >
            <Select
              mode="multiple"
              placeholder="Select HTTP status codes"
              showSearch
              onChange={handleHttpStatusChange}
              filterOption={(input, option) => {
                const children = option?.children;
                const searchText = typeof children === 'string' ? children : (children?.toString() || '');
                return searchText.toLowerCase().includes(input.toLowerCase());
              }}
            >
              {httpStatusCodes.map((status) => (
                <Option key={status.code} value={status.code}>
                  {status.code === "OTHER" ? "Other" : `${status.code} - ${status.name}`}
                </Option>
              ))}
            </Select>
          </Form.Item>

          {httpStatusOther && (
            <Form.Item
              name="http_status_other"
              noStyle
              rules={[{ required: true, message: "Please enter custom HTTP status codes" }]}
            >
              <Select
                mode="tags"
                placeholder="Type custom HTTP status codes and press Space (e.g., 418 429)"
                tokenSeparators={[" "]}
                open={false}
                style={{ marginTop: 4 }}
              />
            </Form.Item>
          )}
        </div>
      </Space>

      <Form.Item
        name="summary"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            Summary
          </span>
        }
        rules={isIRAdmin ? [] : [{ required: true, message: "Please enter incident summary" }]}
      >
        <TextArea
          rows={4}
          placeholder="Enter a brief summary of the incident here"
        />
      </Form.Item>

      <Form.Item
        name="impact"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            Impact
          </span>
        }
        rules={isIRAdmin ? [] : [{ required: true, message: "Please enter incident impact" }]}
      >
        <TextArea
          rows={3}
          placeholder="Describe the impact of the incident here"
        />
      </Form.Item>

      <Form.Item
        name="recommendation"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            Initial Recommendations
          </span>
        }
        rules={isIRAdmin ? [] : [{ required: true, message: "Please enter initial recommendations" }]}
      >
        <TextArea rows={3} placeholder="Enter initial recommendations here" />
      </Form.Item>

      {isIRAdmin && (
        <Form.Item
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Attachments
            </span>
          }
        >
          <Upload
            fileList={fileList}
            multiple={true}
            beforeUpload={(file) => {
              const isLt10M = file.size / 1024 / 1024 < 10;
              if (!isLt10M) {
                message.error('File must be smaller than 10MB!');
                return Upload.LIST_IGNORE;
              }
              return false;
            }}
            onChange={({ fileList: newFileList }) => {
              setFileList(newFileList);
            }}
          >
            <Button icon={<UploadOutlined />}>
              Upload Files
            </Button>
          </Upload>
          <div style={{ fontSize: '12px', color: isDarkMode ? '#b0b0b0' : '#666', marginTop: '4px' }}>
            Upload related documents (max 10MB each)
          </div>
        </Form.Item>
      )}



      <Form.Item className="form-actions">
        <Space>
          <Popconfirm
            title="Are you sure you want to close this form?"
            onOpenChange={(open) => { if (open) { document.querySelectorAll('.ant-tooltip').forEach(el => el.style.display = 'none'); } }}
            onConfirm={onCancel}
            okText="Yes"
            cancelText="No"
            centered
          >
            <Button
              style={{
                backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f0f0",
                color: isDarkMode ? "#e0e0e0" : "#333333",
                border: isDarkMode ? "1px solid #444" : "1px solid #d9d9d9",
              }}
            >
              Back
            </Button>
          </Popconfirm>
          <Button
            type="primary"
            onClick={handleIncidentSubmit}
            style={{
              backgroundColor: isDarkMode ? "#177ddc" : "#1890ff",
              borderColor: isDarkMode ? "#177ddc" : "#1890ff",
            }}
          >
            Next
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default IncidentForm;