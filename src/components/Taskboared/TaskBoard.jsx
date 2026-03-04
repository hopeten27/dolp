import React, { useState, useEffect, useContext } from 'react';
import { 
  Card, Typography, Tag, Button, Space, Dropdown, Avatar, 
  Tooltip, Empty, Spin, message, Modal, Form, Input, Select, 
  DatePicker, Divider, Badge
} from 'antd';
import { 
  PlusOutlined, EditOutlined, DeleteOutlined, 
  CheckOutlined, UserOutlined, CommentOutlined,
  PaperClipOutlined, ExclamationCircleOutlined,
  MoreOutlined, ArrowRightOutlined
} from '@ant-design/icons';
import moment from 'moment';
import api from '../../api';
import { useTheme } from '../../context/ThemeContext';
import '../../styles/TaskBoard.css';
import { AuthContext } from '../../context/AuthContext';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;
const { confirm } = Modal;

const TaskBoard = ({ incidentId, isLeadAnalyst }) => {
  const { isDarkMode } = useTheme();
  const { user } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analysts, setAnalysts] = useState([]);
  const [isTaskModalVisible, setIsTaskModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form] = Form.useForm();
  const [commentForm] = Form.useForm();
  const [isCommentModalVisible, setIsCommentModalVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Task statuses for columns
  const statuses = [
    { value: 'PENDING', label: 'To Do', color: '#faad14' },
    { value: 'IN_PROGRESS', label: 'In Progress', color: '#1890ff' },
    { value: 'REVIEW', label: 'Under Review', color: '#722ed1' },
    { value: 'COMPLETED', label: 'Completed', color: '#52c41a' },
    { value: 'BLOCKED', label: 'Blocked', color: '#ff4d4f' }
  ];

  // Priority colors
  const priorityColors = {
    'LOW': '#52c41a',
    'MEDIUM': '#faad14',
    'HIGH': '#fa8c16',
    'CRITICAL': '#f5222d'
  };

  useEffect(() => {
    if (incidentId) {
      fetchTasks();
      fetchAnalysts();
    }
  }, [incidentId]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await api.get('/tasks/', {
        params: { incident: incidentId }
      });
      setTasks(response.data.results || response.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      message.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalysts = async () => {
    try {
      const response = await api.get('/incident-assignments/', {
        params: { incident: incidentId }
      });
      console.log('Raw assignments response:', response.data);
      const assignments = response.data.results || response.data;
      
      if (assignments.length === 0) {
        setAnalysts([]);
        return;
      }

      // Use the nested assigned_to data directly
      const analystData = assignments.map(assignment => ({
        ...assignment.assigned_to, // Contains username, email, photo, etc.
        assignmentId: assignment.id
      }));
      console.log('Processed analyst data:', analystData);
      setAnalysts(analystData);
    } catch (error) {
      console.error('Error fetching analysts:', error);
      message.error('Failed to load assigned analysts');
    }
  };

  const fetchComments = async (taskId) => {
    setLoadingComments(true);
    try {
      const response = await api.get('/task-comments/', {
        params: { task: taskId }
      });
      setComments(response.data.results || response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
      message.error('Failed to load comments');
    } finally {
      setLoadingComments(false);
    }
  };

  const handleAddTask = () => {
    form.resetFields();
    setEditingTask(null);
    setIsTaskModalVisible(true);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    form.setFieldsValue({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      assigned_to: task.assigned_to,
      due_date: task.due_date ? moment(task.due_date) : null
    });
    setIsTaskModalVisible(true);
  };

  const handleTaskSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      // Format the data
      const taskData = {
        ...values,
        incident: incidentId,
        due_date: values.due_date ? values.due_date.format('YYYY-MM-DD HH:mm:ss') : null
      };
      
      let response;
      if (editingTask) {
        response = await api.put(`/tasks/${editingTask.id}/`, taskData);
        message.success('Task updated successfully');
      } else {
        response = await api.post('/tasks/', taskData);
        message.success('Task created successfully');
      }
      
      setIsTaskModalVisible(false);
      fetchTasks();
    } catch (error) {
      console.error('Error saving task:', error);
      message.error('Failed to save task');
    }
  };

  const handleDeleteTask = (taskId) => {
    confirm({
      title: 'Are you sure you want to delete this task?',
      icon: <ExclamationCircleOutlined />,
      content: 'This action cannot be undone.',
      okText: 'Yes',
      okType: 'danger',
      cancelText: 'No',
      onOk: async () => {
        try {
          await api.delete(`/tasks/${taskId}/`);
          message.success('Task deleted successfully');
          fetchTasks();
        } catch (error) {
          console.error('Error deleting task:', error);
          message.error('Failed to delete task');
        }
      }
    });
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}/`, { status: newStatus });
      message.success('Task status updated');
      fetchTasks();
    } catch (error) {
      console.error('Error updating task status:', error);
      message.error('Failed to update task status');
    }
  };

  const handleAssignTask = async (taskId, userId) => {
    try {
      await api.post(`/tasks/${taskId}/assign/`, { assigned_to: userId });
      message.success('Task assigned successfully');
      fetchTasks();
    } catch (error) {
      console.error('Error assigning task:', error);
      message.error('Failed to assign task');
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await api.post(`/tasks/${taskId}/complete/`);
      message.success('Task marked as completed');
      fetchTasks();
    } catch (error) {
      console.error('Error completing task:', error);
      message.error('Failed to complete task');
    }
  };

  const handleOpenComments = (task) => {
    setSelectedTask(task);
    fetchComments(task.id);
    setIsCommentModalVisible(true);
  };

  const handleAddComment = async () => {
    try {
      const values = await commentForm.validateFields();
      await api.post('/task-comments/', {
        task: selectedTask.id,
        content: values.content
      });
      message.success('Comment added');
      commentForm.resetFields();
      fetchComments(selectedTask.id);
    } catch (error) {
      console.error('Error adding comment:', error);
      message.error('Failed to add comment');
    }
  };

  const renderTaskCard = (task) => {
    const assignedUser = analysts.find(analyst => analyst.id === task.assigned_to);
    
    return (
      <Card 
        key={task.id}
        className={`task-card ${isDarkMode ? 'dark-mode' : ''}`}
        actions={[
          <Tooltip title="Edit">
            <EditOutlined key="edit" onClick={() => handleEditTask(task)} />
          </Tooltip>,
          <Tooltip title="Comments">
            <CommentOutlined key="comment" onClick={() => handleOpenComments(task)} />
          </Tooltip>,
          <Dropdown
            menu={{
              items: [
                {
                  key: 'complete',
                  label: 'Mark as Complete',
                  icon: <CheckOutlined />,
                  onClick: () => handleCompleteTask(task.id),
                  disabled: task.status === 'COMPLETED'
                },
                {
                  key: 'delete',
                  label: 'Delete',
                  icon: <DeleteOutlined />,
                  danger: true,
                  onClick: () => handleDeleteTask(task.id)
                },
                ...statuses.map(status => ({
                  key: status.value,
                  label: `Move to ${status.label}`,
                  icon: <ArrowRightOutlined />,
                  onClick: () => handleStatusChange(task.id, status.value),
                  disabled: task.status === status.value
                })),
                { type: 'divider' },
                ...analysts.map(analyst => ({
                  key: `assign-${analyst.id}`,
                  label: `Assign to ${analyst.username}`,
                  icon: <UserOutlined />,
                  onClick: () => handleAssignTask(task.id, analyst.id)
                }))
              ]
            }}
          >
            <MoreOutlined key="more" />
          </Dropdown>
        ]}
      >
        <div className="task-card-header">
          <Tag color={priorityColors[task.priority]}>{task.priority}</Tag>
          {task.due_date && (
            <Tag color={moment(task.due_date).isBefore(moment()) ? 'red' : 'blue'}>
              {moment(task.due_date).format('MMM DD')}
            </Tag>
          )}
        </div>
        <div className="task-card-title">{task.title}</div>
        <div className="task-card-description">{task.description}</div>
        <div className="task-card-footer">
          {assignedUser ? (
            <Tooltip title={assignedUser.username}>
              <Avatar 
                src={assignedUser.photo} 
                icon={!assignedUser.photo && <UserOutlined />}
                size="small"
              />
            </Tooltip>
          ) : (
            <Tooltip title="Unassigned">
              <Avatar icon={<UserOutlined />} size="small" style={{ opacity: 0.5 }} />
            </Tooltip>
          )}
          {task.attachments && task.attachments.length > 0 && (
            <Badge count={task.attachments.length} size="small">
              <PaperClipOutlined />
            </Badge>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className={`task-board ${isDarkMode ? 'dark-mode' : ''}`}>
      <div className="task-board-header">
        <Title level={4}>Task Board</Title>
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={handleAddTask}
          disabled={!isLeadAnalyst && !['IR_ADMIN','IR_ANALYST', 'SUPER_USER'].includes(user?.role)}
        >
          Add Task
        </Button>
      </div>

      {loading ? (
        <div className="task-board-loading">
          <Spin size="large" />
        </div>
      ) : (
        <div className="task-board-columns">
          {statuses.map(status => (
            <div key={status.value} className="task-column">
              <div className="task-column-header" style={{ borderColor: status.color }}>
                <Text strong>{status.label}</Text>
                <Tag color={status.color}>
                  {tasks.filter(task => task.status === status.value).length}
                </Tag>
              </div>
              <div className="task-column-content">
                {tasks.filter(task => task.status === status.value).length > 0 ? (
                  tasks
                    .filter(task => task.status === status.value)
                    .map(task => renderTaskCard(task))
                ) : (
                  <Empty 
                    image={Empty.PRESENTED_IMAGE_SIMPLE} 
                    description="No tasks" 
                    className="task-column-empty"
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Task Modal */}
      <Modal
        title={editingTask ? 'Edit Task' : 'Create New Task'}
        open={isTaskModalVisible}
        onCancel={() => setIsTaskModalVisible(false)}
        onOk={handleTaskSubmit}
        width={600}
        className={isDarkMode ? 'dark-mode' : ''}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Please enter a title' }]}
          >
            <Input placeholder="Task title" />
          </Form.Item>
          
          <Form.Item
            name="description"
            label="Description"
          >
            <TextArea rows={4} placeholder="Task description" />
          </Form.Item>
          
          <Space style={{ display: 'flex', width: '100%' }} align="start">
            <Form.Item
              name="priority"
              label="Priority"
              rules={[{ required: true, message: 'Please select priority' }]}
              style={{ width: '50%' }}
            >
              <Select placeholder="Select priority">
                <Option value="LOW">Low</Option>
                <Option value="MEDIUM">Medium</Option>
                <Option value="HIGH">High</Option>
                <Option value="CRITICAL">Critical</Option>
              </Select>
            </Form.Item>
            
            <Form.Item
              name="status"
              label="Status"
              rules={[{ required: true, message: 'Please select status' }]}
              style={{ width: '50%' }}
            >
              <Select placeholder="Select status">
                {statuses.map(status => (
                  <Option key={status.value} value={status.value}>{status.label}</Option>
                ))}
              </Select>
            </Form.Item>
          </Space>
          
          <Space style={{ display: 'flex', width: '100%' }} align="start">
            <Form.Item
              name="assigned_to"
              label="Assign To"
              style={{ width: '50%' }}
            >
              <Select placeholder="Select analyst" allowClear>
                {analysts.map(analyst => (
                  <Option key={analyst.id} value={analyst.id}>
                    {analyst.username}
                  </Option>
                ))}
              </Select>
            </Form.Item>
            
            <Form.Item
              name="due_date"
              label="Due Date"
              style={{ width: '50%' }}
            >
              <DatePicker 
                showTime 
                format="YYYY-MM-DD HH:mm:ss" 
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Space>
        </Form>
      </Modal>

      {/* Comments Modal */}
      <Modal
        title={`Comments - ${selectedTask?.title}`}
        open={isCommentModalVisible}
        onCancel={() => setIsCommentModalVisible(false)}
        footer={null}
        width={600}
        className={isDarkMode ? 'dark-mode' : ''}
      >
        <div className="task-comments">
          {loadingComments ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <Spin />
            </div>
          ) : comments.length > 0 ? (
            comments.map(comment => (
              <div key={comment.id} className="task-comment">
                <div className="task-comment-header">
                  <Space>
                    <Avatar 
                      size="small" 
                      icon={<UserOutlined />}
                    />
                    <Text strong>{comment.user_name}</Text>
                  </Space>
                  <Text type="secondary">
                    {moment(comment.created_at).format('MMM DD, YYYY HH:mm')}
                  </Text>
                </div>
                <div className="task-comment-content">
                  {comment.content}
                </div>
              </div>
            ))
          ) : (
            <Empty description="No comments yet" />
          )}
          
          <Divider />
          
          <Form form={commentForm} onFinish={handleAddComment}>
            <Form.Item
              name="content"
              rules={[{ required: true, message: 'Please enter a comment' }]}
            >
              <TextArea rows={3} placeholder="Add a comment..." />
            </Form.Item>
            <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
              <Button type="primary" htmlType="submit">
                Add Comment
              </Button>
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </div>
  );
};

export default TaskBoard;