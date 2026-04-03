import React, { useEffect, useState } from 'react';
import { Table, Card, Button, Input, Space, Tag, Modal, message, Popconfirm, Switch } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, EyeOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { ColumnsType } from 'antd/es/table';
import { policyApi } from '../../api';
import type { Policy } from '../../types';
import styles from './Policy.module.css';

const { Search } = Input;

const PolicyList: React.FC = () => {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    loadPolicies();
  }, [pagination.current, pagination.pageSize, keyword]);

  const loadPolicies = async () => {
    setLoading(true);
    try {
      const res = await policyApi.list({
        page: pagination.current,
        pageSize: pagination.pageSize,
        keyword,
      }) as { data: { list: Policy[]; total: number } };
      setPolicies(res.data.list);
      setPagination((prev) => ({ ...prev, total: res.data.total }));
    } catch (error) {
      message.error('加载策略失败');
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

  const handlePublish = async (policyId: string) => {
    try {
      await policyApi.publish(policyId);
      message.success('发布成功');
      loadPolicies();
    } catch (error) {
      message.error('发布失败');
    }
  };

  const handleDelete = async (policyId: string) => {
    try {
      await policyApi.delete(policyId);
      message.success('删除成功');
      loadPolicies();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const columns: ColumnsType<Policy> = [
    {
      title: '策略ID',
      dataIndex: 'policyId',
      key: 'policyId',
      width: 150,
      render: (text) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
    },
    {
      title: 'Effect',
      dataIndex: 'effect',
      key: 'effect',
      width: 100,
      render: (effect: string) => (
        <Tag color={effect === 'allow' ? 'green' : 'red'}>
          {effect === 'allow' ? 'ALLOW' : 'DENY'}
        </Tag>
      ),
    },
    {
      title: '资源',
      key: 'resources',
      width: 200,
      render: (_, record) => (
        <span className={styles.resource}>
          {record.statements[0]?.resources?.[0] || '-'}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_, record) => (
        <span className={styles.action}>
          {record.statements[0]?.actions?.join(', ') || '-'}
        </span>
      ),
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          {record.published ? (
            <Tag color="success" icon={<CheckCircleOutlined />}>已发布</Tag>
          ) : (
            <Tag>未发布</Tag>
          )}
          {record.enabled ? <Tag color="default">启用</Tag> : <Tag color="default">禁用</Tag>}
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/policy/edit/${record.policyId}`)}
          >
            查看
          </Button>
          {!record.published && (
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handlePublish(record.policyId)}
            >
              发布
            </Button>
          )}
          <Popconfirm
            title="确定删除？"
            onConfirm={() => handleDelete(record.policyId)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className={styles.policyList}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Policy 策略中心</h1>
          <p>管理权限策略，支持 JSON 编辑和表单编辑</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/policy/edit')}>
          新建策略
        </Button>
      </div>

      <Card bordered={false}>
        <div className={styles.toolbar}>
          <Search
            placeholder="搜索策略名称 / ID"
            style={{ width: 300 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
          />
          <Button icon={<ReloadOutlined />} onClick={loadPolicies}>
            刷新
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={policies}
          rowKey="policyId"
          loading={loading}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
          }}
          onChange={handleTableChange}
        />
      </Card>
    </div>
  );
};

export default PolicyList;
