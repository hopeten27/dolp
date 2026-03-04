import React, { useState, useEffect, useContext } from 'react';
import { 
  Card, Typography, Button, Space, Avatar, 
  List, Tag, Tooltip, Modal, Select, message, Spin
} from 'antd';
import { 
  UserOutlined, CrownOutlined, 
  SwapOutlined, ExclamationCircleOutlined
} from '@ant-design/icons';
import moment from 'moment';
import api from '../../api';
import { useTheme } from '../../context/ThemeContext';
import { AuthContext } from '../../context/AuthContext';

const { Title, Text } = Typography;
const { Option } = Select;
const { confirm } = Modal;

const LeadAnalystPanel = ({ incidentId, onLeadChange, hideChangeLeadButton = false, incidentStatus = null }) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [analysts, setAnalysts] = useState([]);
  const [leadAnalyst, setLeadAnalyst] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedAnalyst, setSelectedAnalyst] = useState(null);
  const isAdmin = ['IR_ADMIN', 'SUPER_USER'].includes(user?.role);

  useEffect(() => {
    if (incidentId) {
      fetchAssignedAnalysts();
    }
  }, [incidentId]);

  const fetchAssignedAnalysts = async () => {
    setLoading(true);
    try {
      const response = await api.get('/incident-assignments/', {
        params: { incident: incidentId }
      });
      console.log('Raw assignments response:', response.data);
      const assignments = response.data.results || response.data;
      
      if (assignments.length === 0) {
        console.log('No assignments found for incident:', incidentId);
        setAnalysts([]);
        setLeadAnalyst(null);
        setLoading(false);
        return;
      }

      // Filter out removed assignments and use the nested assigned_to data directly
      const activeAssignments = assignments.filter(assignment => assignment.status !== 'REMOVED');
      const analystData = activeAssignments.map(assignment => ({
        ...assignment.assigned_to, // Contains username, email, photo, etc.
        assignmentId: assignment.id,
        isLead: assignment.is_lead,
        assignedDate: assignment.created_at
      }));
      console.log('Processed analyst data:', analystData);
      setAnalysts(analystData);
      
      const lead = analystData.find(analyst => analyst.isLead);
      setLeadAnalyst(lead || null);
    } catch (error) {
      console.error('Error fetching assigned analysts:', error);
      message.error('Failed to load assigned analysts');
    } finally {
      setLoading(false);
    }
  };

  const handleSetAsLead = (analyst) => {
    if (analyst.id === leadAnalyst?.id) {
      return;
    }

    confirm({
      title: 'Change Lead Analyst',
      icon: <ExclamationCircleOutlined />,
      content: `Are you sure you want to set ${analyst.username} as the lead analyst?`,
      onOk: async () => {
        try {
          await api.post(`/incident-assignments/${analyst.assignmentId}/set_as_lead/`);
          message.success(`${analyst.username} is now the lead analyst`);
          fetchAssignedAnalysts();
          if (onLeadChange) {
            onLeadChange(analyst);
          }
        } catch (error) {
          console.error('Error setting lead analyst:', error);
          message.error('Failed to set lead analyst');
        }
      }
    });
  };

  const handleOpenModal = () => {
    setSelectedAnalyst(null);
    setIsModalVisible(true);
  };

  const handleAssignLead = async () => {
    if (!selectedAnalyst) {
      message.error('Please select an analyst');
      return;
    }

    try {
      await api.post(`/incident-assignments/${selectedAnalyst}/set_as_lead/`);
      message.success('Lead analyst assigned successfully');
      setIsModalVisible(false);
      fetchAssignedAnalysts();
    } catch (error) {
      console.error('Error assigning lead analyst:', error);
      message.error('Failed to assign lead analyst');
    }
  };

  return (
    <Card 
      title={
        <Space>
          <CrownOutlined style={{ color: '#faad14' }} />
          <span>Assigned Analysts</span>
        </Space>
      }
      className={isDarkMode ? 'dark-mode' : ''}
      style={{ marginBottom: 16 }}
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Spin />
        </div>
      ) : analysts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <Text type="secondary">No analysts assigned to this incident</Text>
        </div>
      ) : (
        <>
          <List
            size="small"
            dataSource={analysts}
            renderItem={analyst => (
              <List.Item
                actions={[
                  isAdmin && !analyst.isLead && !hideChangeLeadButton && !['REPORT_SUBMITTED', 'COMPLETED'].includes(incidentStatus) && (
                    <Tooltip title="Set as Lead">
                      <Button 
                        type="text" 
                        icon={<CrownOutlined />} 
                        onClick={() => handleSetAsLead(analyst)}
                        size="small"
                      />
                    </Tooltip>
                  )
                ]}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar 
                      src={analyst.photo} 
                      icon={!analyst.photo && <UserOutlined />}
                    />
                  }
                  title={
                    <Space style={{ color: isDarkMode ? '#ffffff' : undefined }}>
                      {`${analyst.first_name || ''} ${analyst.last_name || ''}`.trim() || analyst.username}
                      {analyst.isLead && (
                        <Tag color="gold">Lead</Tag>
                      )}
                    </Space>
                  }
                  description={
                    <div style={{ color: isDarkMode ? '#d0d0d0' : undefined }}>
                      <div>{analyst.username}</div>
                      <div style={{ fontSize: '12px', color: isDarkMode ? '#a0a0a0' : '#999' }}>
                        Assigned: {moment(analyst.assignedDate).format('MMM DD, YYYY hh:mm A')}
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        </>
      )}

      <Modal
        title="Assign Lead Analyst"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        onOk={handleAssignLead}
        okText="Assign"
        className={isDarkMode ? 'dark-mode' : ''}
      >
        <Select
          placeholder="Select an analyst"
          style={{ width: '100%' }}
          onChange={value => setSelectedAnalyst(value)}
        >
          {analysts.map(analyst => (
            <Option key={analyst.assignmentId} value={analyst.assignmentId} style={{ color: isDarkMode ? '#ffffff' : undefined }}>
              {analyst.username}
            </Option>
          ))}
        </Select>
      </Modal>
    </Card>
  );
};

export default LeadAnalystPanel;