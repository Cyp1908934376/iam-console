import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Input,
  Select,
  Button,
  Tag,
  Space,
  Typography,
  Row,
  Col,
  Modal,
  Descriptions,
  Badge,
  Alert,
  Statistic,
  Divider,
  message,
} from 'antd';
import {
  SearchOutlined,
  ApiOutlined,
  SafetyCertificateOutlined,
  SyncOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { permissionsApi } from '../../api';
import styles from './Api.module.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

// API端点类型 (自动发现)
interface ApiEndpoint {
  endpointId: string;
  method: string;
  path: string;
  service: string;
  controller: string;
  operationName?: string;
  description: string;
  authRequired: boolean;
}

const Api: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ApiEndpoint[]>([]);
  const [filteredData, setFilteredData] = useState<ApiEndpoint[]>([]);
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string | undefined>(undefined);
  const [searchText, setSearchText] = useState('');
  const [selectedApi, setSelectedApi] = useState<ApiEndpoint | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [services, setServices] = useState<{ value: string; label: string }[]>([]);

  // 加载API端点 (从后端自动发现)
  const loadApis = async () => {
    setLoading(true);
    try {
      const apisRes = await permissionsApi.listApis() as { data: ApiEndpoint[]; total: number };
      const servicesRes = await permissionsApi.listServices() as { data: string[] };
      
      setData(apisRes.data);
      setFilteredData(apisRes.data);
      
      const serviceOptions = [
        { value: 'all', label: '全部服务' },
        ...(servicesRes.data || []).map(s => ({
          value: s,
          label: s,
        })),
      ];
      setServices(serviceOptions);
    } catch (error) {
      message.error('加载API端点失败，请检查后端服务');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApis();
  }, []);

  // 筛选
  useEffect(() => {
    let filtered = [...data];

    if (serviceFilter !== 'all') {
      filtered = filtered.filter((api) => api.service === serviceFilter);
    }

    if (methodFilter) {
      filtered = filtered.filter((api) => api.method === methodFilter);
    }

    if (searchText) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(
        (api) =>
          api.path.toLowerCase().includes(search) ||
          api.operationName?.toLowerCase().includes(search) ||
          api.description.toLowerCase().includes(search) ||
          api.endpointId.toLowerCase().includes(search)
      );
    }

    setFilteredData(filtered);
  }, [searchText, serviceFilter, methodFilter, data]);

  // 查看API详情
  const handleViewDetails = (api: ApiEndpoint) => {
    setSelectedApi(api);
    setModalVisible(true);
  };

  // 刷新API端点
  const handleRefresh = async () => {
    try {
      await permissionsApi.refresh?.();
      await loadApis();
      message.success('已刷新API端点');
    } catch (error) {
      message.error('刷新失败');
    }
  };

  // 获取方法颜色
  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET':
        return 'green';
      case 'POST':
        return 'blue';
      case 'PUT':
        return 'orange';
      case 'DELETE':
        return 'red';
      case 'PATCH':
        return 'purple';
      default:
        return 'default';
    }
  };

  const columns: ColumnsType<ApiEndpoint> = [
    {
      title: '权限标识',
      dataIndex: 'endpointId',
      key: 'endpointId',
      width: 220,
      render: (id: string) => <Text code copyable style={{ fontSize: 12 }}>{id}</Text>,
    },
    {
      title: '服务',
      dataIndex: 'service',
      key: 'service',
      width: 140,
      render: (service: string) => (
        <Tag color="blue" icon={<ApiOutlined />}>
          {service}
        </Tag>
      ),
    },
    {
      title: '请求',
      key: 'request',
      width: 280,
      render: (_, record) => (
        <Space>
          <Tag color={getMethodColor(record.method)} style={{ minWidth: 65, textAlign: 'center', fontWeight: 'bold' }}>
            {record.method}
          </Tag>
          <Text code style={{ fontSize: 12 }}>{record.path}</Text>
        </Space>
      ),
    },
    {
      title: 'Controller',
      dataIndex: 'controller',
      key: 'controller',
      width: 150,
      render: (controller: string) => <Text type="secondary">{controller}</Text>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '认证',
      dataIndex: 'authRequired',
      key: 'authRequired',
      width: 100,
      render: (required: boolean) => (
        <Badge
          status={required ? 'error' : 'success'}
          text={required ? '必须' : '可选'}
        />
      ),
      filters: [
        { text: '需要认证', value: true },
        { text: '无需认证', value: false },
      ],
      onFilter: (value, record) => record.authRequired === value,
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Button type="link" onClick={() => handleViewDetails(record)}>
          详情
        </Button>
      ),
    },
  ];

  // 动态计算各服务统计
  const serviceStats = filteredData.reduce((acc, api) => {
    acc[api.service] = (acc[api.service] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className={styles.container}>
      <Title level={4}>API端点管理</Title>
      <Text type="secondary">
        <ApiOutlined /> 系统自动扫描所有Controller生成，共发现 <Text strong>{data.length}</Text> 个API端点
      </Text>

      {/* 统计概览 */}
      <Row gutter={16} className={styles.statsRow}>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="API端点总数"
              value={data.length}
              prefix={<ApiOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="需要认证"
              value={data.filter(a => a.authRequired).length}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="无需认证"
              value={data.filter(a => !a.authRequired).length}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="服务数量"
              value={Object.keys(serviceStats).length}
            />
          </Card>
        </Col>
      </Row>

      {/* 筛选栏 */}
      <Card className={styles.filterCard}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Space wrap>
              <Input
                placeholder="搜索路径、描述..."
                prefix={<SearchOutlined />}
                style={{ width: 250 }}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
              />
              <Select
                value={serviceFilter}
                onChange={setServiceFilter}
                style={{ width: 180 }}
              >
                {services.map((s) => (
                  <Option key={s.value} value={s.value}>
                    {s.label}
                  </Option>
                ))}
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
                <Option value="PATCH">PATCH</Option>
              </Select>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button 
                icon={<SyncOutlined spin={loading} />} 
                onClick={handleRefresh}
                disabled={loading}
              >
                刷新
              </Button>
              <Text type="secondary">
                共 {filteredData.length} 个端点
              </Text>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* API表格 */}
      <Card className={styles.tableCard}>
        <Alert
          message="自动发现模式"
          description="API端点由系统自动扫描Controller生成，权限标识格式为 METHOD:/path，无需手动维护"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <Table
          columns={columns}
          dataSource={filteredData}
          loading={loading}
          rowKey="endpointId"
          pagination={{
            pageSize: 15,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 个API端点`,
          }}
          size="middle"
          scroll={{ x: 1200 }}
        />
      </Card>

      {/* API详情弹窗 */}
      <Modal
        title={
          <Space>
            <SafetyCertificateOutlined />
            <span>API端点详情</span>
          </Space>
        }
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={
          <Button type="primary" onClick={() => setModalVisible(false)}>
            关闭
          </Button>
        }
        width={700}
      >
        {selectedApi && (
          <>
            <Alert
              message="权限标识"
              description={
                <Space>
                  <Text copyable style={{ fontFamily: 'monospace', fontSize: 14 }}>
                    {selectedApi.endpointId}
                  </Text>
                  <Tag color="orange">零配置权限</Tag>
                </Space>
              }
              type="info"
              style={{ marginBottom: 16 }}
            />
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="HTTP方法">
                <Tag color={getMethodColor(selectedApi.method)} style={{ fontWeight: 'bold' }}>
                  {selectedApi.method}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="认证要求">
                <Badge 
                  status={selectedApi.authRequired ? 'error' : 'success'} 
                  text={selectedApi.authRequired ? '需要认证' : '无需认证'} 
                />
              </Descriptions.Item>
              <Descriptions.Item label="API路径" span={2}>
                <Text code copyable style={{ fontSize: 14 }}>
                  {selectedApi.path}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="所属服务">
                <Tag color="blue">{selectedApi.service}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Controller">
                <Text>{selectedApi.controller}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="操作名称">
                {selectedApi.operationName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {selectedApi.description || '-'}
              </Descriptions.Item>
            </Descriptions>

            <Divider>权限说明</Divider>
            <Alert
              message="权限匹配规则"
              description={
                <Paragraph>
                  此API的权限标识为 <Text code>{selectedApi.endpointId}</Text>。
                  <br />
                  在Code或Policy中，可以通过以下方式授权：
                  <ul style={{ marginBottom: 0 }}>
                    <li>直接指定: <Text code>{selectedApi.endpointId}</Text></li>
                    <li>通配符匹配: <Text code>{selectedApi.method}:{selectedApi.path.replace(/[^\/]+$/, '*')}</Text></li>
                    <li>路径前缀: <Text code>{selectedApi.method}:{selectedApi.path.split('/').slice(0, -1).join('/')}/**</Text></li>
                  </ul>
                </Paragraph>
              }
              type="success"
              showIcon
            />

            <Divider>请求示例</Divider>
            <Paragraph>
              <pre className={styles.codeBlock}>
                {`curl -X ${selectedApi.method} \\
  http://localhost:8080${selectedApi.path.replace(':id', '123')} \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json"`}
              </pre>
            </Paragraph>
          </>
        )}
      </Modal>
    </div>
  );
};

export default Api;
