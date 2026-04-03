import React, { useEffect, useState } from 'react';
import { Table, Card, Tag, Button, Input, Space, Modal, Descriptions, message } from 'antd';
import { SearchOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { userApi } from '../../api';
import type { User } from '../../types';
import styles from './User.module.css';

const UserList: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [keyword, setKeyword] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  useEffect(() => {
    loadUsers();
  }, [pagination.current, pagination.pageSize, keyword]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await userApi.list({
        page: pagination.current,
        pageSize: pagination.pageSize,
        keyword,
      }) as { data: { list: User[]; total: number } };
      setUsers(res.data.list);
      setPagination((prev) => ({ ...prev, total: res.data.total }));
    } catch (error) {
      message.error('加载用户失败');
    } finally {
      setLoading(false);
    }
  };

  const handleTableChange = (paginationConfig: any) => {
    setPagination({
      current: paginationConfig.current,
      pageSize: paginationConfig.pageSize,
      total: pagination.total,
    });
  };

  const showUserDetail = (user: User) => {
    setSelectedUser(user);
    setDetailVisible(true);
  };

  const getCodeTags = (codes: string[]) => {
    return codes.map((code) => {
      let color = 'blue';
      if (code === 'admin') color = 'red';
      else if (code.includes('read')) color = 'green';
      else if (code.includes('write')) color = 'orange';
      return <Tag key={code} color={color}>{code}</Tag>;
    });
  };

  const columns: ColumnsType<User> = [
    {
      title: '用户ID',
      dataIndex: 'userId',
      key: 'userId',
      width: 150,
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 200,
    },
    {
      title: '租户ID',
      dataIndex: 'tenantId',
      key: 'tenantId',
      width: 120,
    },
    {
      title: '权限码',
      dataIndex: 'codes',
      key: 'codes',
      render: (codes: string[]) => getCodeTags(codes),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Button 
          type="link" 
          icon={<EyeOutlined />} 
          onClick={() => showUserDetail(record)}
        >
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div className={styles.userList}>
      <div className={styles.pageHeader}>
        <div>
          <h1>用户管理</h1>
          <p>管理系统中的用户及其权限</p>
        </div>
      </div>

      <Card bordered={false}>
        <div className={styles.toolbar}>
          <Space>
            <Input
              placeholder="搜索用户ID/姓名/邮箱"
              prefix={<SearchOutlined />}
              style={{ width: 250 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              allowClear
            />
            <Button icon={<ReloadOutlined />} onClick={loadUsers}>
              刷新
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={users}
          rowKey="userId"
          loading={loading}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
          }}
          onChange={handleTableChange}
        />
      </Card>

      <Modal
        title="用户详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>
            关闭
          </Button>,
        ]}
        width={600}
      >
        {selectedUser && (
          <Descriptions column={2} bordered>
            <Descriptions.Item label="用户ID">{selectedUser.userId}</Descriptions.Item>
            <Descriptions.Item label="租户ID">{selectedUser.tenantId}</Descriptions.Item>
            <Descriptions.Item label="姓名">{selectedUser.name}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{selectedUser.email}</Descriptions.Item>
            <Descriptions.Item label="权限码" span={2}>
              <Space wrap>{getCodeTags(selectedUser.codes)}</Space>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default UserList;
