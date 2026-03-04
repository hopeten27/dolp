import React, { useState, useEffect, useCallback } from 'react';
import { Form, Input, Button, DatePicker, Space, message, Select, Popconfirm } from 'antd';
import { useTheme } from '../../context/ThemeContext';
import dayjs from 'dayjs';
import api from '../../api';

const { TextArea } = Input;

const DefacementIncidentForm = ({
  setCurrentStep,
  setIncidentData,
  setThreatIntelSources,
  onCancel,
  isIRAdmin,
  initialValues
}) => {
  const { isDarkMode } = useTheme();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [dateValue, setDateValue] = useState(null);

  useEffect(() => {
    if (initialValues) {
      const defacementData = initialValues.defacement_details || {};
      const normalizedDate = defacementData.mirror_saved_on ? dayjs(defacementData.mirror_saved_on) : null;
      setDateValue(normalizedDate);

      const formData = {
        mirror_saved_on: normalizedDate,
        notified_by: defacementData.notified_by || '',
        domain: defacementData.domain || '',
        ip_address: defacementData.ip_address || '',
        country: defacementData.country || '',
        system: defacementData.system || '',
        web_server: defacementData.web_server || '',
        severity: initialValues.severity || '',
        shift: initialValues.shift || '',
        summary: initialValues.summary || '',
        impact: initialValues.impact || '',
        recommendation: initialValues.recommendation || ''
      };
      form.setFieldsValue(formData);
    }
  }, [initialValues, form]);

  useEffect(() => {
    const fetchThreatIntelSources = async () => {
      try {
        const response = await api.get('/threat-intelligence-sources/');
        setThreatIntelSources(response.data || []);
      } catch (error) {
        console.error('Failed to fetch threat intelligence sources:', error);
      }
    };
    fetchThreatIntelSources();
  }, [setThreatIntelSources]);

  const handleDateChange = useCallback((date) => {
    setDateValue(date);
    form.setFieldsValue({ mirror_saved_on: date });
  }, [form]);

  const handleDatePaste = useCallback((e) => {
    const pastedText = e.clipboardData.getData('text').trim();
    let parsedDate = dayjs(pastedText);

    if (parsedDate.isValid()) {
      e.preventDefault();
      setDateValue(parsedDate);
      form.setFieldsValue({ mirror_saved_on: parsedDate });
    }
  }, [form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      let domainUrl = null;
      let hostname = 'Unknown';

      // Validate URL format if domain is provided
      if (values.domain) {
        try {
          const urlString = values.domain.startsWith('http')
            ? values.domain
            : `https://${values.domain}`;
          domainUrl = new URL(urlString);
          hostname = domainUrl.hostname;
        } catch (urlError) {
          message.error('Please enter a valid domain (e.g., example.com or https://example.com)');
          return;
        }
      }

      const formattedValues = {
        alert_name: hostname !== 'Unknown' ? `Website Defacement - ${hostname}` : 'Website Defacement',
        attack_type: 'Defacement',
        severity: values.severity || 'MEDIUM',
        status: isIRAdmin ? 'ADMIN_APPROVED' : 'PENDING_SOC_REVIEW',
        source_ip: '',
        destination_ip: values.ip_address || '',
        date: values.mirror_saved_on ? values.mirror_saved_on.toDate() : null,
        attack_origin: '',
        asset_name: hostname,
        shift: values.shift,
        http_status: '',
        summary: values.summary || '',
        impact: values.impact || '',
        recommendation: values.recommendation || '',
        defacement_details: {
          mirror_saved_on: values.mirror_saved_on ? values.mirror_saved_on.toISOString() : null,
          notified_by: values.notified_by || '',
          domain: values.domain || '',
          ip_address: values.ip_address || '',
          country: values.country || '',
          system: values.system || '',
          web_server: values.web_server || ''
        },
        attachments: []
      };

      setIncidentData(formattedValues);
      setCurrentStep(isIRAdmin ? 1 : 1);
    } catch (error) {
      console.error('Validation failed:', error);
      message.error('Please fill in all required fields');
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      className={`add-incident-form ${isDarkMode ? "dark-mode" : ""}`}
    >
      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="mirror_saved_on"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Mirror Saved On
            </span>
          }

          style={{ width: "100%" }}
        >
          <div onPaste={handleDatePaste}>
            <DatePicker
              format="YYYY-MM-DD hh:mm:ss A"
              style={{ width: '100%' }}
              placeholder="Select or paste date and time"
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

        <Form.Item
          name="notified_by"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Notified By
            </span>
          }

          style={{ width: "100%" }}
        >
          <Input placeholder="Enter notifier" />
        </Form.Item>
      </Space>

      <Form.Item
        name="domain"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            Domain
          </span>
        }

      >
        <Input placeholder="Enter domain URL" />
      </Form.Item>

      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="ip_address"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              IP Address
            </span>
          }

          style={{ width: "100%" }}
        >
          <Input placeholder="Enter IP address" />
        </Form.Item>

        <Form.Item
          name="country"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Country
            </span>
          }
          style={{ width: "100%" }}
        >
          <Input placeholder="Enter country" />
        </Form.Item>
      </Space>

      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="system"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              System
            </span>
          }
          style={{ width: "100%" }}
        >
          <Input placeholder="Enter system" />
        </Form.Item>

        <Form.Item
          name="web_server"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Web Server
            </span>
          }
          style={{ width: "100%" }}
        >
          <Input placeholder="Enter web server" />
        </Form.Item>
      </Space>

      <Space style={{ width: "100%", gap: "16px" }}>
        <Form.Item
          name="severity"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Severity
            </span>
          }
          style={{ width: "100%" }}
        >
          <Select
            placeholder="Select severity level"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "")
                .toLowerCase()
                .startsWith(input.toLowerCase())
            }
          >
            <Select.Option value="LOW">Low</Select.Option>
            <Select.Option value="MEDIUM">Medium</Select.Option>
            <Select.Option value="HIGH">High</Select.Option>
            <Select.Option value="CRITICAL">Critical</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="shift"
          label={
            <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
              Shift
            </span>
          }
          style={{ width: "100%" }}
        >
          <Select
            placeholder="Select shift"
            showSearch
            filterOption={(input, option) =>
              (option?.children ?? "")
                .toLowerCase()
                .startsWith(input.toLowerCase())
            }
          >
            <Select.Option value="DAY">Day</Select.Option>
            <Select.Option value="NIGHT">Night</Select.Option>
          </Select>
        </Form.Item>
      </Space>

      <Form.Item
        name="summary"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            Summary
          </span>
        }
      >
        <TextArea
          rows={4}
          placeholder="Enter a brief summary of the defacement incident here"
        />
      </Form.Item>

      <Form.Item
        name="impact"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            Impact
          </span>
        }
      >
        <TextArea
          rows={3}
          placeholder="Describe the impact of the defacement here"
        />
      </Form.Item>

      <Form.Item
        name="recommendation"
        label={
          <span style={{ color: isDarkMode ? "#e0e0e0" : "#1a237e" }}>
            Initial Recommendations
          </span>
        }
      >
        <TextArea rows={3} placeholder="Enter initial recommendations here" />
      </Form.Item>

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
            onClick={handleSubmit}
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

export default DefacementIncidentForm;