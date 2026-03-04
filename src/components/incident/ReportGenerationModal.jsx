import React, { useState, useEffect } from "react";
import { Modal, Form, Input, Select, Upload, Button, message } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import api from "../../api";

const ReportGenerationModal = ({ open, onCancel, filters }) => {
    const [loading, setLoading] = useState(false);
    const [form] = Form.useForm();

    // Auto-populate form when modal opens
    useEffect(() => {
        if (open) {
            const { dateRange, assetNameFilter } = filters;

            // Auto-populate coverage with filter date range
            let coverageText = "All dates";
            if (dateRange && dateRange[0] && dateRange[1]) {
                const startDate = dateRange[0].format("MMM DD, YYYY");
                const endDate = dateRange[1].format("MMM DD, YYYY");
                coverageText = `${startDate} - ${endDate}`;
            }

            // Auto-populate client name with asset name
            const clientName = assetNameFilter || "Organization";

            form.setFieldsValue({
                coverage: coverageText,
                client_name: clientName,
                prepared_by: "ETHIO-CERRT",
                standards: ["NIST SP 800-61", "ISO/IEC 27001 A.12.4", "CIS Control 6", "MITRE ATT&CK"],
                cover_image: null,
            });
        }
    }, [open, form, filters]);

    const handleReportSubmit = async (values) => {
        try {
            setLoading(true);
            const formData = new FormData();

            // Add Filters
            const {
                dateRange,
                severityFilter,
                incidentType,
                statusFilter,
                createdByFilter,
                assignedToFilter,
                assetNameFilter,
                attackOriginFilter,
                httpStatusFilter,
                attemptWithReportFilter,
                searchQuery,
            } = filters;

            if (dateRange && dateRange[0] && dateRange[1]) {
                formData.append("start_date", dateRange[0].format("YYYY-MM-DD"));
                formData.append(
                    "end_date",
                    dateRange[1].add(1, "day").format("YYYY-MM-DD")
                );
            }
            if (severityFilter) formData.append("severity", severityFilter);
            if (incidentType) formData.append("attack_type", incidentType);
            if (statusFilter) formData.append("status", statusFilter);
            if (createdByFilter) formData.append("created_by", createdByFilter);
            if (assignedToFilter) formData.append("assigned_to", assignedToFilter);
            if (assetNameFilter) formData.append("asset_name", assetNameFilter);
            if (attackOriginFilter)
                formData.append("attack_origin", attackOriginFilter);
            if (httpStatusFilter) formData.append("http_status", httpStatusFilter);
            if (attemptWithReportFilter)
                formData.append("attempt_with_report", attemptWithReportFilter);
            if (searchQuery) formData.append("q", searchQuery);

            // Add Modal Values
            formData.append("coverage", values.coverage);
            formData.append("client_name", values.client_name);
            formData.append("prepared_by", values.prepared_by);
            if (values.standards) {
                formData.append("standards", values.standards.join(","));
            }
            if (
                values.cover_image &&
                values.cover_image.fileList &&
                values.cover_image.fileList.length > 0
            ) {
                formData.append(
                    "cover_image",
                    values.cover_image.fileList[0].originFileObj
                );
            }

            // API Call
            const response = await api.post(`/incidents/generate_report/`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
                responseType: "blob",
            });

            // Download
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute(
                "download",
                `incident_report_${new Date().toISOString().slice(0, 10)}.docx`
            );
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            message.success("Report generated successfully");
            onCancel(); // Close modal on success
        } catch (error) {
            if (error.response?.status === 404) {
                message.warning("No incidents found matching the current filters.");
            } else {
                message.error("Report generation failed");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            title="Report Configuration"
            open={open}
            onCancel={onCancel}
            onOk={() => form.submit()}
            okText="Generate"
            confirmLoading={loading}
        >
            <Form
                form={form}
                layout="vertical"
                onFinish={handleReportSubmit}
                initialValues={{
                    coverage: "All dates",
                    client_name: "Organization",
                    prepared_by: "ETHIO-CERRT",
                    standards: ["NIST SP 800-61", "ISO/IEC 27001 A.12.4", "CIS Control 6", "MITRE ATT&CK"],
                }}
            >
                <Form.Item
                    name="client_name"
                    label="Client Name"
                >
                    <Input />
                </Form.Item>
                <Form.Item
                    name="prepared_by"
                    label="Prepared By"
                >
                    <Input />
                </Form.Item>
                <Form.Item
                    name="coverage"
                    label="Coverage"
                >
                    <Input />
                </Form.Item>
                <Form.Item name="standards" label="Standards">
                    <Select
                        mode="tags"
                        style={{ width: "100%" }}
                        tokenSeparators={[","]}
                    />
                </Form.Item>
                <Form.Item name="cover_image" label="Cover Image">
                    <Upload accept="image/*" maxCount={1} beforeUpload={() => false}>
                        <Button icon={<UploadOutlined />}>Click to Upload</Button>
                    </Upload>
                </Form.Item>
            </Form>
        </Modal>
    );
};

export default ReportGenerationModal;
