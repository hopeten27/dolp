import React, { useState, useCallback, useEffect } from "react";
import { Form, Input, Button, Select, Upload, Space, message, Modal, Image } from "antd";
import { UploadOutlined, EyeOutlined, DeleteOutlined, FileOutlined } from "@ant-design/icons";
import { useTheme } from "../../context/ThemeContext";

const { Option } = Select;

const IocForm = ({
  iocs,
  setIocs,
  setCurrentStep,
  ThreatIntelSources,
  sourceOther = {},
  setSourceOther,
  incidentId = null, // Add incidentId for localStorage key
  isDefacement = false,
}) => {
  const { isDarkMode } = useTheme();
  const [form] = Form.useForm();
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const [previewTitle, setPreviewTitle] = useState('');

  console.log("IocForm: Received iocs:", iocs);
  console.log("IocForm: Received sourceOther:", sourceOther);

  // Helpers to (de)serialize Upload lists for localStorage persistence
  const serializeUploadList = (files = []) => {
    try {
      return files.map((f) => ({
        uid: f.uid || f.id || f.name,
        id: f.id,
        name: f.name,
        type: f.type,
        size: f.size,
        url: f.url || (f.response && f.response.url) || f.thumbUrl || (f.image) || null,
        dataUrl: (typeof f.url === 'string' && f.url.startsWith('data:'))
          ? f.url
          : (typeof f.thumbUrl === 'string' && f.thumbUrl.startsWith('data:'))
            ? f.thumbUrl
            : null,
        status: f.status || 'done',
      }));
    } catch (e) {
      return [];
    }
  };

  const deserializeUploadList = (files = []) => {
    try {
      return files.map((f) => ({
        uid: f.uid || f.id || f.name,
        id: f.id,
        name: f.name,
        type: f.type,
        size: f.size,
        url: f.dataUrl || f.url || null,
        thumbUrl: f.dataUrl || f.url || null,
        status: f.status || 'done',
      }));
    } catch (e) {
      return [];
    }
  };





  // Ensure form fields reflect current IOCs (e.g., after setIocs)
  useEffect(() => {
    if (Array.isArray(iocs) && iocs.length > 0) {
      const newValues = {};
      const existingValues = form.getFieldsValue();
      iocs.forEach((ioc, index) => {
        const keys = [
          [`ioc_type_${index}`, ioc.ioc_type],
          [`ioc_value_${index}`, ioc.ioc_value],
          [`source_${index}`, ioc.source],
          [`source_other_${index}`, ioc.source_other],
          [`count_${index}`, ioc.count],
          [`percentage_${index}`, ioc.percentage],
        ];
        keys.forEach(([k, v]) => {
          const current = existingValues[k];
          if (current === undefined || current === null || current === '') {
            newValues[k] = v || undefined;
          }
        });
      });
      if (Object.keys(newValues).length > 0) {
        form.setFieldsValue(newValues);
      }

      // Keep sourceOther visibility in sync if it's empty
      if (!sourceOther || Object.keys(sourceOther).length === 0) {
        const derived = {};
        iocs.forEach((ioc, index) => {
          derived[index] = ioc.source === 'Other';
        });
        setSourceOther(derived);
      }
    }
  }, [iocs, form, sourceOther, setSourceOther]);

  const handleIocChange = (index, field, value) => {
    const newIocs = [...iocs];
    newIocs[index] = { ...newIocs[index], [field]: value };
    console.log(`IocForm: Updating IOC ${index}, ${field}:`, value);
    
    // If we're updating fileList, also update the images array to keep them in sync
    if (field === "fileList" && newIocs[index].images && Array.isArray(newIocs[index].images)) {
      const fileListIds = value
        .filter(file => file.id || (file.response && file.response.id))
        .map(file => file.id || (file.response && file.response.id));
      
      // Only update if there are actual IDs to filter by
      if (fileListIds.length > 0) {
        newIocs[index].images = newIocs[index].images.filter(img => 
          img.id && fileListIds.includes(img.id)
        );
        console.log(`IocForm: Synced images array with fileList for IOC ${index}`);
      }
    }
    
    setIocs(newIocs);
  };

  const handleAddIoc = () => {
    const newIoc = {
      ioc_type: "",
      fileList: [],
      documentList: [],
      count: "",
      percentage: "",
      ioc_value: "",
      source: "",
      source_other: "",
    };
    const newIocs = [...iocs, newIoc];
    setIocs(newIocs);
    setSourceOther((prev) => ({
      ...prev,
      [iocs.length]: false,
    }));
    console.log("IocForm: Added new IOC:", newIoc);
  };

  const handleSourceChange = (index, value) => {
    const isOther = value === "Other";
    // Update IOC array directly and persist
    const newIocs = [...iocs];
    newIocs[index] = {
      ...newIocs[index],
      source: value,
      source_other: isOther ? newIocs[index]?.source_other || "" : "",
    };
    setIocs(newIocs);

    const updatedSourceOther = { ...sourceOther, [index]: isOther };
    setSourceOther(updatedSourceOther);



    console.log("IocForm: Updated source and sourceOther at index", index, value, updatedSourceOther[index]);
  };

  const handleRemoveIoc = (index) => {
    const newIocs = iocs.filter((_, i) => i !== index);
    setIocs(newIocs);
    setSourceOther((prev) => {
      const newSourceOther = { ...prev };
      delete newSourceOther[index];
      const reindexedSourceOther = Object.keys(newSourceOther).reduce(
        (acc, key) => {
          const newKey = parseInt(key) > index ? parseInt(key) - 1 : key;
          acc[newKey] = newSourceOther[key];
          return acc;
        },
        {}
      );
      console.log(
        "IocForm: Removed IOC at index",
        index,
        "New sourceOther:",
        reindexedSourceOther
      );

      return reindexedSourceOther;
    });
  };

  const handleNextClick = async () => {
    try {
      // For defacement, skip validation and just get values
      const values = isDefacement ? form.getFieldsValue() : await form.validateFields();
      console.log("IocForm: Form values:", values);

      const updatedIocs = iocs.map((ioc, index) => ({
        ...ioc,
        ioc_type: values[`ioc_type_${index}`] || "",
        ioc_value: values[`ioc_value_${index}`] || "",
        source: values[`source_${index}`] || "",
        source_other: values[`source_other_${index}`] || "",
        count: values[`count_${index}`] || "",
        percentage: values[`percentage_${index}`] || "",
      }));
      setIocs(updatedIocs);
      console.log("IocForm: Updated iocs from form:", updatedIocs);

      if (isDefacement) {
        // For defacement incidents, keep IOCs that have ANY data (including files)
        const nonEmptyIocs = updatedIocs.filter(ioc => 
          ioc.ioc_type || ioc.ioc_value || ioc.source || ioc.count || ioc.percentage ||
          (ioc.fileList && ioc.fileList.length > 0) ||
          (ioc.documentList && ioc.documentList.length > 0)
        );
        setIocs(nonEmptyIocs);
        setCurrentStep(2);
        return;
      }

      const validIocs = updatedIocs.filter((ioc, idx) => {
        if (!ioc.ioc_type) {
          message.error(`IOC ${idx + 1} is missing Type or Description.`);
          return false;
        }
        if (!ioc.source) {
          message.error(`Please select a Threat Intelligence Source for IOC ${idx + 1}.`);
          return false;
        }
        if (ioc.source === "Other" && !ioc.source_other) {
          message.error(`Please specify a source for IOC ${idx + 1} when selecting 'Other'.`);
          return false;
        }
        return true;
      });

      if (validIocs.length === 0) {
        message.error("Please add at least one valid IOC with Type, Description, and Threat Intelligence Source.");
        return;
      }

      console.log("IocForm: Navigating to Review step with valid iocs:", validIocs);
      setCurrentStep(2);
    } catch (error) {
      console.error("IocForm: Validation failed:", error);
      message.error("Please fill in all required fields for IOCs.");
    }
  };

  return (
    <div className={`add-incident-form ${isDarkMode ? "dark-mode" : ""}`}>
      <Modal
        visible={previewVisible}
        title={previewTitle}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
      >
        <Image
          alt={previewTitle}
          style={{ width: '100%' }}
          src={previewImage}
          fallback="data:image/png;base64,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"
        />
      </Modal>
      <Form
        form={form}
        layout="vertical"
      >
        {iocs.map((ioc, index) => (
          <div key={`ioc-${index}`} className="ioc-section">
            <Space style={{ width: "100%", gap: "16px" }}>
              <Form.Item
                label={
                  <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                    IOC Type
                  </span>
                }
                name={`ioc_type_${index}`}
                rules={isDefacement ? [] : [{ required: true, message: "Please select IOC type" }]}
                style={{ width: "100%" }}
                initialValue={ioc.ioc_type || undefined}
              >
                <Select
                  placeholder="Select IOC type here"
                  showSearch
                  onChange={(value) => handleIocChange(index, "ioc_type", value)}
                  allowClear
                  onClear={() => {
                    form.setFieldsValue({ [`ioc_type_${index}`]: undefined });
                    handleIocChange(index, "ioc_type", "");
                  }}
                  filterOption={(input, option) =>
                    (option?.children ?? "")
                      .toLowerCase()
                      .startsWith(input.toLowerCase())
                  }
                >
                  <Option value="IP">IP Address</Option>
                  <Option value="URL">URL</Option>
                  <Option value="HASH">Hash</Option>
                  <Option value="FILES">Files</Option>
                </Select>
              </Form.Item>

              <div style={{ width: "100%" }}>
                <Form.Item
                  label={
                    <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                      Threat Intelligence
                    </span>
                  }
                  name={`source_${index}`}
                  rules={isDefacement ? [] : [{ required: true, message: "Please select threat intelligence source" }]}
                  style={{ width: "100%", marginBottom: sourceOther[index] ? 0 : 24 }}
                  initialValue={ioc.source || undefined}
                >
                  <Select
                    placeholder="Select source here"
                    showSearch
                    value={form.getFieldValue(`source_${index}`) ?? (ioc.source || undefined)}
                    onChange={(value) => {
                      // Set both form and state coherently to prevent flicker/reset
                      form.setFieldsValue({ [`source_${index}`]: value });
                      handleSourceChange(index, value);
                    }}
                    allowClear
                    onClear={() => {
                      // Clear form and state; also hide Other field
                      form.setFieldsValue({ [`source_${index}`]: undefined, [`source_other_${index}`]: undefined });
                      const newIocs = [...iocs];
                      newIocs[index] = { ...newIocs[index], source: "", source_other: "" };
                      setIocs(newIocs);
                      const updatedSourceOther = { ...sourceOther, [index]: false };
                      setSourceOther(updatedSourceOther);
                    }}
                    dropdownMatchSelectWidth={false}
                    getPopupContainer={(trigger) => trigger.parentNode}
                    filterOption={(input, option) => {
                      const label = typeof option?.children === 'string' ? option.children : (option?.children?.toString?.() || '');
                      return label.toLowerCase().includes(input.toLowerCase());
                    }}
                  >
                    {(Array.isArray(ThreatIntelSources) ? ThreatIntelSources : []).map((source) => {
                      const name = source?.name || source?.label || source;
                      return (
                        <Option key={source?.id || name} value={name}>
                          {name}
                        </Option>
                      );
                    })}
                    <Option value="Other">Other</Option>
                  </Select>
                </Form.Item>

                {sourceOther[index] && (
                  <Form.Item
                    name={`source_other_${index}`}
                    noStyle
                    rules={isDefacement ? [] : [{ required: true, message: "Please specify the source" }]}
                    initialValue={ioc.source_other || undefined}
                  >
                    <Input
                      onChange={(e) =>
                        handleIocChange(index, "source_other", e.target.value)
                      }
                      placeholder="Enter source name here"
                      style={{ marginTop: 4 }}
                    />
                  </Form.Item>
                )}
              </div>
            </Space>

            <Space style={{ width: "100%", gap: "16px" }}>
              <Form.Item
                label={
                  <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                    Count
                  </span>
                }
                name={`count_${index}`}
                style={{ width: "100%" }}
                initialValue={ioc.count || undefined}
              >
                <Input
                  type="number"
                  min="1"
                  placeholder="Enter count"
                  onChange={(e) =>
                    handleIocChange(index, "count", e.target.value)
                  }
                />
              </Form.Item>

              <Form.Item
                label={
                  <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                    IOC Images
                  </span>
                }
                style={{ width: "100%" }}
              >
                <Upload
                  multiple={true}
                  listType="picture-card"
                  fileList={ioc.fileList || []}
                  beforeUpload={(file) => {
                    const isImage = file.type.startsWith('image/');
                    if (!isImage) {
                      message.error('You can only upload image files!');
                      return Upload.LIST_IGNORE;
                    }
                    const isLt10M = file.size / 1024 / 1024 < 10;
                    if (!isLt10M) {
                      message.error('Image must be smaller than 10MB!');
                      return Upload.LIST_IGNORE;
                    }
                    return false;
                  }}
                  onPreview={async (file) => {
                    if (!file.url && !file.preview) {
                      file.preview = await new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.readAsDataURL(file.originFileObj);
                        reader.onload = () => resolve(reader.result);
                      });
                    }
                    setPreviewImage(file.url || file.preview);
                    setPreviewVisible(true);
                    setPreviewTitle(file.name || file.url.substring(file.url.lastIndexOf('/') + 1));
                  }}
                  onChange={({ fileList }) => {
                    const validFileList = fileList.filter(file => {
                      if (file.type && !file.type.startsWith('image/')) {
                        message.error(`${file.name} is not an image file`);
                        return false;
                      }
                      return true;
                    });
                    // Generate base64 previews for new local files so we can persist thumbnails
                    (async () => {
                      const toProcess = validFileList.filter(f => f.originFileObj && !f.url && !f.thumbUrl);
                      await Promise.all(toProcess.map(f => new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.readAsDataURL(f.originFileObj);
                        reader.onload = () => {
                          f.thumbUrl = reader.result;
                          f.url = reader.result;
                          resolve();
                        };
                        reader.onerror = () => resolve();
                      })));
                      handleIocChange(index, "fileList", validFileList);
                      console.log(`IocForm: Updated fileList for IOC ${index}:`, validFileList);
                    })();
                  }}
                >
                  {(!ioc.fileList || ioc.fileList.length < 5) && (
                    <div>
                      <UploadOutlined />
                      <div style={{ marginTop: 8 }}>Upload</div>
                    </div>
                  )}
                </Upload>
                <div style={{ fontSize: '12px', color: isDarkMode ? '#b0b0b0' : '#666', marginTop: '4px' }}>
                  Upload up to 5 images (max 10MB each)
                </div>
              </Form.Item>


            </Space>

            <Space style={{ width: "100%", gap: "16px" }}>
              <Form.Item
                label={
                  <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                    Percentage
                  </span>
                }
                name={`percentage_${index}`}
                style={{ width: "100%" }}
                initialValue={ioc.percentage || undefined}
                rules={[
                  {
                    validator: (_, value) =>
                      !value || (Number(value) >= 0 && Number(value) <= 100)
                        ? Promise.resolve()
                        : Promise.reject(new Error("Percentage must be between 0 and 100")),
                  },
                ]}
              >
                <Input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="Enter percentage"
                  onChange={(e) => handleIocChange(index, "percentage", e.target.value)}
                />
              </Form.Item>
              
              {/* Moved Document Upload Component */}
              <Form.Item
                label={
                  <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                    Related Documents
                  </span>
                }
                name={`documents_${index}`}
                style={{ width: "100%" }}
              >
                <Upload
                  fileList={ioc.documentList || []}
                  multiple={true}
                  beforeUpload={(file) => {
                    const isLt10M = file.size / 1024 / 1024 < 10;
                    if (!isLt10M) {
                      message.error('File must be smaller than 10MB!');
                      return Upload.LIST_IGNORE;
                    }
                    return false;
                  }}
                  onChange={({ fileList }) => {
                    handleIocChange(index, "documentList", fileList);
                    console.log(`IocForm: Updated documentList for IOC ${index}:`, fileList);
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
            </Space>

            <Form.Item
              label={
                <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
                  Description
                </span>
              }
              name={`ioc_value_${index}`}
              initialValue={ioc.ioc_value || undefined}
            >
              <Input.TextArea
                rows={4}
                placeholder="Enter IOC description here"
                onChange={(e) =>
                  handleIocChange(index, "ioc_value", e.target.value)
                }
              />
            </Form.Item>

            <Button
              danger
              onClick={() => handleRemoveIoc(index)}
              style={{ 
                marginBottom: "24px",
                backgroundColor: isDarkMode ? "#2a2a2a" : "#fff",
                borderColor: isDarkMode ? "#444" : "#d9d9d9",
                color: isDarkMode ? "#ff4d4f" : "#ff4d4f"
              }}
            >
              Remove
            </Button>
          </div>
        ))}

        <div style={{ display: "flex", justifyContent: "space-between", width: "100%", marginTop: "32px" }}>
          <Button 
            onClick={() => setCurrentStep(0)}
            style={{
              backgroundColor: isDarkMode ? "#2a2a2a" : "#f0f0f0",
              color: isDarkMode ? "#e0e0e0" : "#333333",
              border: isDarkMode ? "1px solid #444" : "1px solid #d9d9d9",
            }}
          >
            Back
          </Button>
          <div className="flex">
            <Button 
              type="primary" 
              onClick={handleAddIoc}
              style={{
                backgroundColor: isDarkMode ? "#177ddc" : "#1890ff",
                borderColor: isDarkMode ? "#177ddc" : "#1890ff",
                marginRight: "10px"
              }}
            >
              Add IOC
            </Button>
            <Button 
              type="primary" 
              onClick={handleNextClick}
              style={{
                backgroundColor: isDarkMode ? "#177ddc" : "#1890ff",
                borderColor: isDarkMode ? "#177ddc" : "#1890ff",
              }}
            >
              Next
            </Button>
          </div>
        </div>
      </Form>
    </div>
  );
};

export default IocForm;