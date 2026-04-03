import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Space, theme } from 'antd';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  DashboardOutlined,
  UserOutlined,
  KeyOutlined,
  FileProtectOutlined,
  BugOutlined,
  AuditOutlined,
  ApiOutlined,
  ClusterOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BellOutlined,
  SettingOutlined,
  LogoutOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useAppStore } from '../store';
import styles from './MainLayout.module.css';

const { Header, Sider, Content } = Layout;

const menuItems: MenuProps['items'] = [
  {
    key: '/',
    icon: <DashboardOutlined />,
    label: 'Dashboard',
  },
  {
    key: '/user',
    icon: <UserOutlined />,
    label: '用户管理',
  },
  {
    key: '/code',
    icon: <KeyOutlined />,
    label: 'Code 管理',
  },
  {
    key: '/policy',
    icon: <FileProtectOutlined />,
    label: 'Policy 策略中心',
  },
  {
    key: '/debug',
    icon: <BugOutlined />,
    label: '权限调试器',
  },
  {
    key: '/audit',
    icon: <AuditOutlined />,
    label: '审计日志',
  },
  {
    key: '/api',
    icon: <ApiOutlined />,
    label: '接口管理',
  },
  {
    key: '/service',
    icon: <ClusterOutlined />,
    label: '服务监控',
  },
];

const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = theme.useToken();
  const { collapsed, toggleCollapsed, currentUser, currentTenant, setCurrentTenant } = useAppStore();
  
  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };
  
  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '设置',
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
    },
  ];

  return (
    <Layout className={styles.layout}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        className={styles.sider}
      >
        <div className={styles.logo}>
          {collapsed ? 'IAM' : 'IAM Console'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Sider>
      
      <Layout>
        <Header className={styles.header}>
          <div className={styles.headerLeft}>
            <span onClick={toggleCollapsed} className={styles.trigger}>
              {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            </span>
            
            <Dropdown menu={{
              items: [
                { key: 'tenant001', label: '星巴克中国' },
                { key: 'tenant002', label: '测试租户' },
              ],
              onClick: ({ key }) => setCurrentTenant(key),
            }}>
              <span className={styles.tenantSelect}>
                <SwapOutlined /> {currentTenant === 'tenant001' ? '星巴克中国' : '测试租户'}
              </span>
            </Dropdown>
          </div>
          
          <div className={styles.headerRight}>
            <BellOutlined className={styles.icon} />
            
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space className={styles.userInfo}>
                <Avatar style={{ backgroundColor: token.colorPrimary }}>
                  {currentUser?.name?.[0] || 'A'}
                </Avatar>
                <span>{currentUser?.name || 'Admin'}</span>
              </Space>
            </Dropdown>
          </div>
        </Header>
        
        <Content className={styles.content}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
