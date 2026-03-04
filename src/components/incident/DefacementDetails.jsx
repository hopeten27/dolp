import React from 'react';
import { Card, Descriptions, Tag } from 'antd';
import { GlobalOutlined, EnvironmentOutlined, DesktopOutlined } from '@ant-design/icons';
import { useTheme } from '../../context/ThemeContext';
import dayjs from 'dayjs';

const DefacementDetails = ({ defacementDetails }) => {
  const { isDarkMode } = useTheme();
  
  if (!defacementDetails) return null;

  return (
    <Card
      title="Defacement Details"
      size="small"
      className="mb-3"
      headStyle={{
        backgroundColor: isDarkMode ? "#252525" : "#f0f2f5",
      }}
      style={{
        marginBottom: "20px",
      }}
    >
      <Descriptions bordered size="small" column={2}>
        {defacementDetails.mirror_saved_on && (
          <Descriptions.Item label="Mirror Saved On">
            {dayjs(defacementDetails.mirror_saved_on).format('YYYY-MM-DD HH:mm:ss')}
          </Descriptions.Item>
        )}
        {defacementDetails.notified_by && (
          <Descriptions.Item label="Notified By">
            <Tag color="blue">{defacementDetails.notified_by}</Tag>
          </Descriptions.Item>
        )}
        {defacementDetails.domain && (
          <Descriptions.Item label="Domain" span={2}>
            <a href={defacementDetails.domain} target="_blank" rel="noopener noreferrer">
              {defacementDetails.domain}
            </a>
          </Descriptions.Item>
        )}
        {defacementDetails.ip_address && (
          <Descriptions.Item label="IP Address">
            <Tag color="orange">{defacementDetails.ip_address}</Tag>
          </Descriptions.Item>
        )}
        {defacementDetails.country && (
          <Descriptions.Item label="Country">
            {defacementDetails.country}
          </Descriptions.Item>
        )}
        {defacementDetails.system && (
          <Descriptions.Item label="System">
            {defacementDetails.system}
          </Descriptions.Item>
        )}
        {defacementDetails.web_server && (
          <Descriptions.Item label="Web Server">
            {defacementDetails.web_server}
          </Descriptions.Item>
        )}
      </Descriptions>
    </Card>
  );
};

export default DefacementDetails;