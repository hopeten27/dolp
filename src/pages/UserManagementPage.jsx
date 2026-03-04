import React, { useState, useEffect, useMemo, useCallback, useContext } from 'react';
import {
  Table, Button, Modal, Form, Input, Select, message, Avatar, Card, Tag, Tooltip, Popconfirm, ConfigProvider, theme, Typography
} from 'antd';
import { UserAddOutlined, SearchOutlined, UserOutlined, TeamOutlined } from '@ant-design/icons';
import { Box } from '@mui/material';

// Layout & Context
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import { useSidebar } from '../context/SidebarContext';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

// Services
import { fetchUsers, createUser, deactivateUser } from '../services/userUtils';
import api from '../api';

const apiUrl = import.meta.env.VITE_APP_API_URL;
const { Title } = Typography;

// --- Constants ---
const ROLE_LABELS = {
  SOC_ANALYST: 'SOC Analyst',
  SOC_ADMIN: 'SOC Admin',
  IR_ANALYST: 'IR Analyst',
  IR_ADMIN: 'IR Admin',
};

const getRoleOptions = (userRole) => {
  const allRoles = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

  if (userRole === 'IR_ADMIN') {
    return allRoles.filter(r => r.value === 'IR_ANALYST');
  }
  if (userRole === 'SOC_ADMIN') {
    return allRoles.filter(r => r.value === 'SOC_ANALYST');
  }
  return allRoles;
};

// --- Custom Hook: Logic & State ---
const useUserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const { user: currentUser } = useContext(AuthContext);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchUsers();
      setUsers(data);
    } catch {
      message.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = useCallback(async (values) => {
    if (values.password !== values.confirm_password) {
      message.error('Passwords do not match.');
      return;
    }
    try {
      await createUser(values);
      message.success('User created successfully');
      setIsModalOpen(false);
      form.resetFields();
      loadUsers();
    } catch (err) {
      const data = err.response?.data;
      const errorMsg = data
        ? (typeof data === 'string' ? data : Object.values(data).flat().join(' '))
        : 'Failed to create user';
      message.error(errorMsg);
    }
  }, [form, loadUsers]);

  const handleToggleStatus = useCallback(async (user) => {
    const action = user.is_active ? deactivateUser : () => api.patch(`/users/${user.id}/`, { is_active: true });
    const actionText = user.is_active ? 'deactivated' : 'activated';
    
    try {
      await action(user.id);
      message.success(`User ${actionText}`);
      loadUsers();
    } catch {
      message.error(`Failed to ${actionText} user`);
    }
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    let result = users;

    // Role-based visibility filter
    if (currentUser?.role === 'IR_ADMIN') {
      result = result.filter(u => u.role === 'IR_ANALYST');
    } else if (currentUser?.role === 'SOC_ADMIN') {
      result = result.filter(u => u.role === 'SOC_ANALYST');
    }

    // Search and Dropdown filter
    return result.filter(u =>
      (u.username.toLowerCase().includes(searchText.toLowerCase())) &&
      (!roleFilter || u.role === roleFilter)
    );
  }, [users, currentUser, searchText, roleFilter]);

  const allowedRoles = useMemo(() => getRoleOptions(currentUser?.role), [currentUser]);

  return {
    users: filteredUsers,
    loading,
    searchText, setSearchText,
    roleFilter, setRoleFilter,
    isModalOpen, setIsModalOpen,
    form,
    handleCreateUser,
    handleToggleStatus,
    allowedRoles,
    currentUser
  };
};

// --- Sub-Component: Create User Modal ---
const CreateUserModal = ({ open, onClose, form, onFinish, allowedRoles, isDark }) => (
  <Modal
    title={<><UserAddOutlined /> Create User</>}
    open={open}
    onCancel={() => { onClose(); form.resetFields(); }}
    footer={null}
    centered
    styles={{ 
      body: { 
        paddingTop: 24, 
        background: isDark ? '#232a36' : '#fff' 
      } 
    }}
  >
    <Form form={form} onFinish={onFinish} layout="vertical">
      <Form.Item name="username" label="Username" rules={[{ required: true }]}>
        <Input />
      </Form.Item>
      <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
        <Input />
      </Form.Item>
      <Form.Item name="first_name" label="First Name">
        <Input />
      </Form.Item>
      <Form.Item name="last_name" label="Last Name">
        <Input />
      </Form.Item>
      <Form.Item name="role" label="Role" rules={[{ required: true }]}>
        <Select>
          {allowedRoles.map(role => (
            <Select.Option key={role.value} value={role.value}>{role.label}</Select.Option>
          ))}
        </Select>
      </Form.Item>
      <Form.Item name="password" label="Password" rules={[{ required: true }]}>
        <Input.Password />
      </Form.Item>
      <Form.Item name="confirm_password" label="Confirm Password" rules={[{ required: true }]}>
        <Input.Password />
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Button type="primary" htmlType="submit" block size="large">
          Create User
        </Button>
      </Form.Item>
    </Form>
  </Modal>
);

// --- Main Component ---
const UserManagementPage = () => {
  const { collapsed } = useSidebar();
  const { isDarkMode } = useTheme();
  
  const {
    users, loading, searchText, setSearchText, roleFilter, setRoleFilter,
    isModalOpen, setIsModalOpen, form, handleCreateUser, handleToggleStatus, allowedRoles, currentUser
  } = useUserManagement();

  // Dynamic Styles Object
  const styles = useMemo(() => ({
    pageContainer: {
      display: 'flex',
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      background: isDarkMode ? '#141414' : '#f8f9fc',
    },
    contentWrapper: {
      flexGrow: 1,
      marginLeft: collapsed ? '80px' : '280px',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'auto',
      transition: 'margin-left 0.3s',
      background: isDarkMode ? '#141414' : '#f8f9fc',
    },
    mainContent: {
      padding: 24,
      flex: 1,
    },
    card: {
      width: '100%',
      borderRadius: 12,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)',
      background: isDarkMode ? '#1f1f1f' : '#ffffff',
      border: isDarkMode ? '1px solid #303030' : '1px solid #f0f0f0',
    },
    input: {
      width: 240,
      borderRadius: 6,
    },
    select: {
      width: 180,
      borderRadius: 6,
    }
  }), [isDarkMode, collapsed]);

  const columns = useMemo(() => [
    {
      title: '',
      dataIndex: 'photo',
      width: 64,
      render: (photo, user) => (
        <Avatar
          src={photo ? `${apiUrl}${photo}` : null}
          icon={!photo && <UserOutlined />}
          style={{ 
            backgroundColor: '#fff', 
            color: '#666', 
            border: isDarkMode ? '1px solid #303030' : '1px solid #e0e0e0' 
          }}
          size={40}
        />
      ),
    },
    {
      title: 'Name',
      dataIndex: 'username',
      render: (_, user) => (
        <div>
          <div style={{ color: isDarkMode ? '#fff' : '#222', fontWeight: 500 }}>
            {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.username}
          </div>
          <div style={{ color: isDarkMode ? '#aaa' : '#666', fontSize: 12 }}>@{user.username}</div>
        </div>
      ),
    },
    { 
      title: 'Email', 
      dataIndex: 'email', 
      render: text => <span style={{ color: isDarkMode ? '#fff' : '#222' }}>{text}</span> 
    },
    { 
      title: 'Role', 
      dataIndex: 'role', 
      render: text => <span style={{ color: isDarkMode ? '#fff' : '#222' }}>{text}</span> 
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      render: active => (
        <Tag color={active ? 'green' : 'red'} style={{ borderRadius: 6, fontWeight: 600 }}>
          {active ? 'Active' : 'Inactive'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      render: (_, user) => (
        user.is_active ? (
          <Popconfirm
            title="Deactivate this user?"
            onConfirm={() => handleToggleStatus(user)}
            okText="Yes"
            cancelText="No"
          >
            <Button danger size="small" type="primary" ghost>Deactivate</Button>
          </Popconfirm>
        ) : (
          <Popconfirm
            title="Activate this user?"
            onConfirm={() => handleToggleStatus(user)}
            okText="Yes"
            cancelText="No"
          >
            <Button size="small" type="primary">Activate</Button>
          </Popconfirm>
        )
      ),
    },
  ], [isDarkMode, handleToggleStatus]);

  const isAdmin = currentUser?.role === 'IR_ADMIN' || currentUser?.role === 'SOC_ADMIN';

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: isDarkMode ? "#177ddc" : "#1890ff",
          colorBgContainer: isDarkMode ? "#141414" : "#ffffff",
          colorBgElevated: isDarkMode ? "#1f1f1f" : "#ffffff",
          colorText: isDarkMode ? "#d9d9d9" : "rgba(0, 0, 0, 0.88)",
          colorBorderSecondary: isDarkMode ? "#303030" : "#f0f0f0",
        },
        components: {
          Table: {
            colorBgContainer: isDarkMode ? "#1f1f1f" : "#ffffff",
            headerBg: isDarkMode ? "#262626" : "#fafafa",
            headerColor: isDarkMode ? "#e0e0e0" : "rgba(0, 0, 0, 0.88)",
            rowHoverBg: isDarkMode ? "#303030" : "#f5f5f5",
            borderColor: isDarkMode ? "#303030" : "#f0f0f0",
          },
        },
      }}
    >
    <Box sx={styles.pageContainer}>
      <Sidebar />
      <Box sx={styles.contentWrapper}>
        <Header />
        
        <div style={styles.mainContent}>
          <Card style={styles.card} bodyStyle={{ padding: 32 }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <TeamOutlined style={{ fontSize: '22px', color: '#8c8c8c' }} />
                <Title
                  level={2}
                  style={{
                    margin: 0,
                    color: isDarkMode ? '#d9d9d9' : '#595959',
                    fontWeight: 500,
                    fontSize: '24px',
                    letterSpacing: '-0.02em',
                  }}
                >
                  User Management
                </Title>
              </div>
              <Button
                type="primary"
                icon={<UserAddOutlined />}
                onClick={() => setIsModalOpen(true)}
                size="large"
                style={{ borderRadius: 8 }}
              >
                Create User
              </Button>
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
              <Input
                placeholder="Search by username"
                prefix={<SearchOutlined style={{ color: isDarkMode ? '#aaa' : undefined }} />}
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                style={styles.input}
                allowClear
              />
              {!isAdmin && (
                <Select
                  placeholder="Filter by role"
                  value={roleFilter}
                  onChange={setRoleFilter}
                  style={styles.select}
                  allowClear
                  options={Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))}
                />
              )}
            </div>

            {/* Divider */}
            <div style={{ height: 1, backgroundColor: isDarkMode ? '#303030' : '#f0f0f0', marginBottom: 24 }} />

            {/* Table */}
            <Table
              dataSource={users}
              loading={loading}
              columns={columns}
              rowKey="id"
              pagination={{
                pageSize: 8,
                showSizeChanger: true,
                showTotal: (total, range) => `Showing ${range[0]}-${range[1]} of ${total}`,
                pageSizeOptions: ["8", "20", "50"],
                position: ["bottomRight"],
                style: { padding: "16px 24px" },
              }}
              size="middle"
              scroll={{ x: 1000 }}
            />
          </Card>
        </div>

        <Footer />
      </Box>

      {/* Modal */}
      <CreateUserModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        form={form}
        onFinish={handleCreateUser}
        allowedRoles={allowedRoles}
        isDark={isDarkMode}
      />
    </Box>
    </ConfigProvider>
  );
};

export default UserManagementPage;