import React from 'react';
import { Card, Descriptions, Tag, Typography } from 'antd';
import { FileOutlined } from '@ant-design/icons';
import moment from 'moment';

const { Text } = Typography;

const ExternalReportDetails = ({ externalReportDetails, isDarkMode }) => {
  if (!externalReportDetails) return null;

  const renderField = (value) => {
    if (value === null || value === undefined) return 'N/A';
    if (typeof value === 'object') {
      // Handle arrays of objects with name property
      if (Array.isArray(value)) {
        return value.map(item => 
          typeof item === 'object' && item.name ? item.name : item
        ).join(', ');
      }
      // Handle single objects with name property
      if (value.name) return value.name;
      return JSON.stringify(value);
    }
    return String(value);
  };

  const renderFiles = (files) => {
    if (!files || files.length === 0) return null;
    
    return (
      <div style={{ marginTop: "8px" }}>
        {files.map((file, index) => (
          <Tag key={index} style={{ marginBottom: "4px", marginRight: "4px" }}>
            <FileOutlined style={{ marginRight: "4px" }} />
            {typeof file === 'string' ? file : file.original_filename || file.file_name || `File ${index + 1}`}
          </Tag>
        ))}
      </div>
    );
  };

  // Get report type label for title
  const getReportTypeLabel = (reportType) => {
    const labels = {
      'PERSONAL': 'Personal Report Details',
      'ORGANIZATIONAL': 'Organizational Report Details',
      'VULNERABILITY': 'Vulnerability Report Details',
      'COP': 'Child Online Protection (COP) Report Details',
      'MALWARE': 'Malware Report Details',
      'ABUSE': 'Abuse Report Details'
    };
    return labels[reportType] || 'External Report Details';
  };

  const cardTitle = externalReportDetails.report_type 
    ? getReportTypeLabel(externalReportDetails.report_type)
    : 'External Report Details';

  return (
    <Card
      title={cardTitle}
      size="small"
      className="mb-3"
      headStyle={{
        backgroundColor: isDarkMode ? "#252525" : "#f0f2f5",
      }}
      style={{
        backgroundColor: isDarkMode ? "#1a1a1a" : "#ffffff",
        marginBottom: "20px",
      }}
    >
      <Descriptions bordered size="small" column={2}>
        <Descriptions.Item label="Report ID" span={2}>
          <Text strong>{renderField(externalReportDetails.report_id)}</Text>
        </Descriptions.Item>
        
        <Descriptions.Item label="Report Type">
          <Tag color="blue">{renderField(externalReportDetails.report_type)}</Tag>
        </Descriptions.Item>
        
        <Descriptions.Item label="Imported At">
          {externalReportDetails.imported_at ? moment(externalReportDetails.imported_at).format("LLL") : 'N/A'}
        </Descriptions.Item>

        {externalReportDetails.imported_by && (
          <Descriptions.Item label="Imported By">
            <Text>{renderField(externalReportDetails.imported_by)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.reporter_name && (
          <Descriptions.Item label="Reporter Name">
            <Text>{renderField(externalReportDetails.reporter_name)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.email && (
          <Descriptions.Item label="Email">
            <Text>{renderField(externalReportDetails.email)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.phone && (
          <Descriptions.Item label="Phone">
            <Text>{renderField(externalReportDetails.phone)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.address && (
          <Descriptions.Item label="Address" span={2}>
            <Text>{renderField(externalReportDetails.address)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.attack_type && (
          <Descriptions.Item label="Attack Type">
            <Text>{renderField(externalReportDetails.attack_type)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.other_attack_type && (
          <Descriptions.Item label="Other Attack Type">
            <Text>{renderField(externalReportDetails.other_attack_type)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.organization_name && (
          <Descriptions.Item label="Organization">
            <Text>{renderField(externalReportDetails.organization_name)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.job_title && (
          <Descriptions.Item label="Job Title">
            <Text>{renderField(externalReportDetails.job_title)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.organization_type && (
          <Descriptions.Item label="Organization Type">
            <Text>{renderField(externalReportDetails.organization_type)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.system_functions && (
          <Descriptions.Item label="Affected Systems" span={2}>
            <Text>{renderField(externalReportDetails.system_functions)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.affected_systems && (
          <Descriptions.Item label="System Details" span={2}>
            <Text>{renderField(externalReportDetails.affected_systems)}</Text>
          </Descriptions.Item>
        )}

        {/* Vulnerability Report Fields */}
        {externalReportDetails.organization && (
          <Descriptions.Item label="Organization">
            <Text>{renderField(externalReportDetails.organization)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.reporter_type && (
          <Descriptions.Item label="Reporter Type">
            <Tag color="blue">{renderField(externalReportDetails.reporter_type)}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.vulnerability_type && (
          <Descriptions.Item label="Vulnerability Type">
            <Tag color="red">{renderField(externalReportDetails.vulnerability_type)}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.affected_system && (
          <Descriptions.Item label="Affected System">
            <Text>{renderField(externalReportDetails.affected_system)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.affected_system_entity && (
          <Descriptions.Item label="System Entity">
            <Text>{renderField(externalReportDetails.affected_system_entity)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.version_info && (
          <Descriptions.Item label="Version Info">
            <Text>{renderField(externalReportDetails.version_info)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.severity && (
          <Descriptions.Item label="Severity">
            <Tag color={externalReportDetails.severity === 'critical' ? 'red' : externalReportDetails.severity === 'high' ? 'orange' : externalReportDetails.severity === 'medium' ? 'yellow' : 'green'}>
              {renderField(externalReportDetails.severity)?.toUpperCase()}
            </Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.discovery_method && (
          <Descriptions.Item label="Discovery Method">
            <Tag color="cyan">{renderField(externalReportDetails.discovery_method)}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.affected_components && (
          <Descriptions.Item label="Affected Components" span={2}>
            <Text>{renderField(externalReportDetails.affected_components)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.steps_to_reproduce && (
          <Descriptions.Item label="Steps to Reproduce" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.steps_to_reproduce)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.impact_assessment && (
          <Descriptions.Item label="Impact Assessment" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.impact_assessment)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.suggested_remediation && (
          <Descriptions.Item label="Suggested Remediation" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.suggested_remediation)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.proof_of_concept && (
          <Descriptions.Item label="Proof of Concept" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px", fontFamily: "monospace", backgroundColor: isDarkMode ? "#1f1f1f" : "#f5f5f5", padding: "8px", borderRadius: "4px" }}>
              {renderField(externalReportDetails.proof_of_concept)}
            </div>
          </Descriptions.Item>
        )}

        {/* COP Report Fields */}
        {externalReportDetails.incident_type && (
          <Descriptions.Item label="Incident Type">
            <Tag color="purple">{renderField(externalReportDetails.incident_type)?.replace(/_/g, ' ').toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.platform && (
          <Descriptions.Item label="Platform">
            <Tag color="blue">{renderField(externalReportDetails.platform)}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.url && (
          <Descriptions.Item label="URL" span={2}>
            <a href={externalReportDetails.url} target="_blank" rel="noopener noreferrer" style={{ color: isDarkMode ? '#1890ff' : '#1890ff' }}>
              {renderField(externalReportDetails.url)}
            </a>
          </Descriptions.Item>
        )}

        {externalReportDetails.username && (
          <Descriptions.Item label="Username">
            <Text>{renderField(externalReportDetails.username)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.suspect_username && (
          <Descriptions.Item label="Suspect Username">
            <Text>{renderField(externalReportDetails.suspect_username)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.victim_age_range && (
          <Descriptions.Item label="Victim Age Range">
            <Tag color="orange">{renderField(externalReportDetails.victim_age_range)?.replace(/_/g, '-')}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.relationship_to_reporter && (
          <Descriptions.Item label="Relationship to Reporter">
            <Text>{renderField(externalReportDetails.relationship_to_reporter || externalReportDetails.other_relationship)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.victim_location && (
          <Descriptions.Item label="Victim Location" span={2}>
            <Text>{renderField(externalReportDetails.victim_location)}</Text>
          </Descriptions.Item>
        )}

        {/* MALWARE Report Fields */}
        {externalReportDetails.malware_type && (
          <Descriptions.Item label="Malware Type">
            <Tag color="volcano">{renderField(externalReportDetails.malware_type)?.replace(/_/g, ' ').toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.other_malware_type && (
          <Descriptions.Item label="Other Malware Type">
            <Text>{renderField(externalReportDetails.other_malware_type)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.detection_method && (
          <Descriptions.Item label="Detection Method">
            <Tag color="cyan">{renderField(externalReportDetails.detection_method)?.replace(/_/g, ' ').toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.other_detection_method && (
          <Descriptions.Item label="Other Detection Method">
            <Text>{renderField(externalReportDetails.other_detection_method)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.affected_platform && (
          <Descriptions.Item label="Affected Platform">
            <Tag color="blue">{renderField(externalReportDetails.affected_platform)?.toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.other_platform && (
          <Descriptions.Item label="Other Platform">
            <Text>{renderField(externalReportDetails.other_platform)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.first_detection_date && (
          <Descriptions.Item label="First Detection Date">
            {moment(externalReportDetails.first_detection_date).format("LLL")}
          </Descriptions.Item>
        )}

        {externalReportDetails.infection_vector && (
          <Descriptions.Item label="Infection Vector">
            <Tag color="orange">{renderField(externalReportDetails.infection_vector)?.replace(/_/g, ' ').toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.other_infection_vector && (
          <Descriptions.Item label="Other Infection Vector">
            <Text>{renderField(externalReportDetails.other_infection_vector)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.observed_behavior && (
          <Descriptions.Item label="Observed Behavior" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.observed_behavior)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.archive_password && (
          <Descriptions.Item label="Archive Password" span={2}>
            <Text code copyable style={{ backgroundColor: isDarkMode ? "#1f1f1f" : "#f5f5f5", padding: "4px 8px", borderRadius: "4px" }}>
              {renderField(externalReportDetails.archive_password)}
            </Text>
          </Descriptions.Item>
        )}

        {/* ABUSE Report Fields */}
        {externalReportDetails.abuse_type && (
          <Descriptions.Item label="Abuse Type">
            <Tag color="magenta">{renderField(externalReportDetails.abuse_type)?.replace(/_/g, ' ').toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.other_abuse_type && (
          <Descriptions.Item label="Other Abuse Type">
            <Text>{renderField(externalReportDetails.other_abuse_type)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.relationship_to_victim && (
          <Descriptions.Item label="Relationship to Victim">
            <Tag color="purple">{renderField(externalReportDetails.relationship_to_victim)?.replace(/_/g, ' ').toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.platform_type && (
          <Descriptions.Item label="Platform Type">
            <Tag color="blue">{renderField(externalReportDetails.platform_type)?.replace(/_/g, ' ').toUpperCase()}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.platform_name && (
          <Descriptions.Item label="Platform Name">
            <Tag color="blue">{renderField(externalReportDetails.platform_name)}</Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.incident_url && (
          <Descriptions.Item label="Incident URL" span={2}>
            <a href={externalReportDetails.incident_url} target="_blank" rel="noopener noreferrer" style={{ color: isDarkMode ? '#1890ff' : '#1890ff' }}>
              {renderField(externalReportDetails.incident_url)}
            </a>
          </Descriptions.Item>
        )}

        {externalReportDetails.perpetrator_username && (
          <Descriptions.Item label="Perpetrator Username">
            <Text>{renderField(externalReportDetails.perpetrator_username)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.victim_username && (
          <Descriptions.Item label="Victim Username">
            <Text>{renderField(externalReportDetails.victim_username)}</Text>
          </Descriptions.Item>
        )}

        {externalReportDetails.incident_date && (
          <Descriptions.Item label="Incident Date">
            {moment(externalReportDetails.incident_date).format("LLL")}
          </Descriptions.Item>
        )}

        {externalReportDetails.is_ongoing !== undefined && externalReportDetails.is_ongoing !== null && (
          <Descriptions.Item label="Is Ongoing">
            <Tag color={externalReportDetails.is_ongoing ? 'red' : 'green'}>
              {externalReportDetails.is_ongoing ? 'YES' : 'NO'}
            </Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.urgency_level && (
          <Descriptions.Item label="Urgency Level">
            <Tag color={externalReportDetails.urgency_level === 'high' ? 'red' : externalReportDetails.urgency_level === 'medium' ? 'orange' : 'green'}>
              {renderField(externalReportDetails.urgency_level)?.toUpperCase()}
            </Tag>
          </Descriptions.Item>
        )}

        {externalReportDetails.abuse_description && (
          <Descriptions.Item label="Abuse Description" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.abuse_description)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.evidence_description && (
          <Descriptions.Item label="Evidence Description" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.evidence_description)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.impact_on_victim && (
          <Descriptions.Item label="Impact on Victim" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.impact_on_victim)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.additional_notes && (
          <Descriptions.Item label="Additional Notes" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.additional_notes)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.incident_time && (
          <Descriptions.Item label="Incident Time">
            {moment(externalReportDetails.incident_time).format("LLL")}
          </Descriptions.Item>
        )}

        {externalReportDetails.description && (
          <Descriptions.Item label="Description" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.description)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.reviewer_notes && (
          <Descriptions.Item label="Reviewer Notes" span={2}>
            <div style={{ whiteSpace: "pre-wrap", marginTop: "4px" }}>
              {renderField(externalReportDetails.reviewer_notes)}
            </div>
          </Descriptions.Item>
        )}

        {externalReportDetails.files && externalReportDetails.files.length > 0 && (
          <Descriptions.Item label="Attached Files" span={2}>
            {renderFiles(externalReportDetails.files)}
          </Descriptions.Item>
        )}
      </Descriptions>
    </Card>
  );
};

export default ExternalReportDetails;