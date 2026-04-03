import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Input,
  Select,
  DatePicker,
  Button,
  Tag,
  Space,
  Typography,
  Row,
  Col,
  Statistic,
  Tooltip,
} from 'antd';
import {
  SearchOutlined,
  DownloadOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import styles from './Audit.module.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

// 审计日志类型
interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  method: string;
  path: string;
  effect: 'Allow' | 'Deny';
  ipAddress: string;
  userAgent: string;
  timestamp: string;
  duration: number;
  requestId: string;
  matchedPolicy?: string;
}

// 模拟审计日志数据
const generateMockLogs = (): AuditLog[] => {
  const users = [
    { id: 'user-001', name: '张三' },
    { id: 'user-002', name: '李四' },
    { id: 'admin', name: '管理员' },
    { id: 'user-003', name: '王五' },
  ];

  const actions = [
    { action: 'ListUsers', path: '/api/users', method: 'GET' },
    { action: 'GetUser', path: '/api/users/:id', method: 'GET' },
    { action: 'CreateUser', path: '/api/users', method: 'POST' },
    { action: 'UpdateUser', path: '/api/users/:id', method: 'PUT' },
    { action: 'DeleteUser', path: '/api/users/:id', method: 'DELETE' },
    { action: 'ListPolicies', path: '/api/policies', method: 'GET' },
    { action: 'CreatePolicy', path: '/api/policies', method: 'POST' },
    { action: 'AttachPolicy', path: '/api/users/:id/policies', method: 'POST' },
    { action: 'ListOrders', path: '/api/orders', method: 'GET' },
    { action: 'CreateOrder', path: '/api/orders', method: 'POST' },
  ];

  const ips = ['192.168.1.100', '10.0.0.50', '172.16.0.25', '203.0.113.42'];
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15',
    'PostmanRuntime/7.32.0',
    'curl/7.79.1',
  ];

  const logs: AuditLog[] = [];
  const now = Date.now();

  for (let i = 0; i < 100; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const actionData = actions[Math.floor(Math.random() * actions.length)];
    const effect: 'Allow' | 'Deny' =
      actionData.action === 'DeleteUser' && Math.random() > 0.5 ? 'Deny' : 'Allow';

    logs.push({
      id: `log-${i.toString().padStart(4, '0')}`,
      userId: user.id,
      userName: user.name,
      action: actionData.action,
      resource: actionData.path,
      method: actionData.method,
      path: actionData.path.replace(':id', Math.floor(Math.random() * 1000).toString()),
      effect,
      ipAddress: ips[Math.floor(Math.random() * ips.length)],
      userAgent: userAgents[Math.floor(Math.random() * userAgents.length)],
      timestamp: new Date(now - i * 60000 * Math.random() * 10).toISOString(),
      duration: Math.floor(Math.random() * 500) + 10,
      requestId: `req-${Math.random().toString(36).substring(2, 10)}`,
      matchedPolicy: effect === 'Allow' ? `policy-${Math.floor(Math.random() * 3) + 1}` : undefined,
    });
  }

  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

const Audit: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AuditLog[]>([]);
  const [filteredData, setFilteredData] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [searchText, setSearchText] = useState('');
  const [effectFilter, setEffectFilter] = useState<string | undefined>(undefined);
  const [methodFilter, setMethodFilter] = useState<string | undefined>(undefined);

  // 加载数据
  const loadData = () => {
    setLoading(true);
    setTimeout(() => {
      const mockData = generateMockLogs();
      setData(mockData);
      setFilteredData(mockData);
      setPagination((prev) => ({ ...prev, total: mockData.length }));
      setLoading(false);
    }, 500);
  };

  useEffect(() => {
    loadData();
  }, []);

  // 筛选数据
  useEffect(() => {
    let filtered = [...data];

    if (searchText) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.userId.toLowerCase().includes(search) ||
          item.userName.toLowerCase().includes(search) ||
          item.action.toLowerCase().includes(search) ||
          item.path.toLowerCase().includes(search) ||
          item.requestId.toLowerCase().includes(search)
      );
    }

    if (effectFilter) {
      filtered = filtered.filter((item) => item.effect === effectFilter);
    }

    if (methodFilter) {
      filtered = filtered.filter((item) => item.method === methodFilter);
    }

    setFilteredData(filtered);
    setPagination((prev) => ({ ...prev, total: filtered.length, current: 1 }));
  }, [searchText, effectFilter, methodFilter, data]);

  // 导出CSV
  const handleExport = () => {
    const headers = ['时间', '用户ID', '用户名', '操作', '方法', '路径', '结果', 'IP地址', '请求ID'];
    const rows = filteredData.map((log) => [
      log.timestamp,
      log.userId,
      log.userName,
      log.action,
      log.method,
      log.path,
      log.effect,
      log.ipAddress,
      log.requestId,
    ]);

    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // 统计数据
  const stats = {
    total: filteredData.length,
    allow: filteredData.filter((l) => l.effect === 'Allow').length,
    deny: filteredData.filter((l) => l.effect === 'Deny').length,
    avgDuration: Math.round(
      filteredData.reduce((sum, l) => sum + l.duration, 0) / filteredData.length || 0
    ),
  };

  const columns: ColumnsType<AuditLog> = [
    {
      title: '时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 180,
      render: (timestamp: string) => (
        <Text>{new Date(timestamp).toLocaleString('zh-CN')}</Text>
      ),
      sorter: (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      defaultSortOrder: 'descend',
    },
    {
      title: '用户',
      key: 'user',
      width: 150,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.userName}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>{record.userId}</Text>
        </Space>
      ),
    },
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      width: 140,
      render: (action: string) => <Tag>{action}</Tag>,
    },
    {
      title: '请求',
      key: 'request',
      width: 200,
      render: (_, record) => (
        <Space>
          <Tag color="blue">{record.method}</Tag>
          <Text code style={{ fontSize: 12 }}>{record.path}</Text>
        </Space>
      ),
    },
    {
      title: '结果',
      dataIndex: 'effect',
      key: 'effect',
      width: 100,
      render: (effect: 'Allow' | 'Deny') => (
        <Tag
          color={effect === 'Allow' ? 'success' : 'error'}
          icon={effect === 'Allow' ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
        >
          {effect === 'Allow' ? '允许' : '拒绝'}
        </Tag>
      ),
      filters: [
        { text: '允许', value: 'Allow' },
        { text: '拒绝', value: 'Deny' },
      ],
      onFilter: (value, record) => record.effect === value,
    },
    {
      title: '匹配策略',
      dataIndex: 'matchedPolicy',
      key: 'matchedPolicy',
      width: 130,
      render: (policy: string | undefined) =>
        policy ? <Tag color="purple">{policy}</Tag> : <Text type="secondary">-</Text>,
    },
    {
      title: '延迟',
      dataIndex: 'duration',
      key: 'duration',
      width: 100,
      render: (ms: number) => (
        <Tooltip title={`响应时间: ${ms}ms`}>
          <Text type={ms > 200 ? 'danger' : 'secondary'}>{ms}ms</Text>
        </Tooltip>
      ),
      sorter: (a, b) => a.duration - b.duration,
    },
    {
      title: 'IP地址',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      width: 130,
      render: (ip: string) => <Text code style={{ fontSize: 12 }}>{ip}</Text>,
    },
    {
      title: '请求ID',
      dataIndex: 'requestId',
      key: 'requestId',
      width: 140,
      ellipsis: true,
      render: (id: string) => (
        <Tooltip title={id}>
          <Text type="secondary" style={{ fontSize: 12 }}>{id}</Text>
        </Tooltip>
      ),
    },
  ];

  return (
    <div className={styles.container}>
      <Title level={4}>审计日志</Title>
      <Text type="secondary">
        记录所有权限相关的访问和决策，便于安全审计和问题排查
      </Text>

      {/* 统计卡片 */}
      <Row gutter={16} className={styles.statsRow}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总请求数"
              value={stats.total}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="允许访问"
              value={stats.allow}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="拒绝访问"
              value={stats.deny}
              valueStyle={{ color: '#ff4d4f' }}
              prefix={<CloseCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均延迟"
              value={stats.avgDuration}
              suffix="ms"
              valueStyle={{ color: stats.avgDuration > 200 ? '#ff4d4f' : '#1890ff' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 筛选和操作栏 */}
      <Card className={styles.filterCard}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Space wrap>
              <Input
                placeholder="搜索用户、操作、路径..."
                prefix={<SearchOutlined />}
                style={{ width: 250 }}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
              />
              <Select
                placeholder="请求结果"
                style={{ width: 120 }}
                allowClear
                value={effectFilter}
                onChange={setEffectFilter}
              >
                <Option value="Allow">允许</Option>
                <Option value="Deny">拒绝</Option>
              </Select>
              <Select
                placeholder="请求方法"
                style={{ width: 120 }}
                allowClear
                value={methodFilter}
                onChange={setMethodFilter}
              >
                <Option value="GET">GET</Option>
                <Option value="POST">POST</Option>
                <Option value="PUT">PUT</Option>
                <Option value="DELETE">DELETE</Option>
              </Select>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={loadData}>
                刷新
              </Button>
              <Button icon={<DownloadOutlined />} onClick={handleExport} type="primary">
                导出CSV
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 日志表格 */}
      <Card className={styles.tableCard}>
        <Table
          columns={columns}
          dataSource={filteredData}
          loading={loading}
          rowKey="id"
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => {
              setPagination({ current: page, pageSize, total: filteredData.length });
            },
          }}
          scroll={{ x: 1400 }}
          size="middle"
        />
      </Card>
    </div>
  );
};

export default Audit;
