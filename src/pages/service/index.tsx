import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Tag,
  Space,
  Typography,
  Row,
  Col,
  Modal,
  Descriptions,
  Statistic,
  Badge,
  Timeline,
  Alert,
  message,
  Empty,
} from 'antd';
import {
  ClusterOutlined,
  HeartOutlined,
  ApiOutlined,
  BarChartOutlined,
  SyncOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { serviceApi } from '../../api';
import styles from './Service.module.css';

const { Title, Text, Paragraph } = Typography;

interface ServiceInfo {
  serviceName: string;
  endpoints: number;
  registeredAt: number;
}

interface ServiceHeartbeat {
  serviceName: string;
  timestamp: number;
  status: string;
  host: string;
  hostname: string;
}

interface ServiceMetrics {
  totalRequests: number;
  totalErrors: number;
  timestamp: number;
}

interface ServiceEndpoint {
  method: string;
  path: string;
  controller: string;
  operation: string;
}

const ServiceMonitor: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<ServiceInfo[]>([]);
  const [heartbeats, setHeartbeats] = useState<Record<string, ServiceHeartbeat>>({});
  const [metrics, setMetrics] = useState<Record<string, ServiceMetrics>>({});
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [endpoints, setEndpoints] = useState<ServiceEndpoint[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadServices = async () => {
    setLoading(true);
    try {
      const servicesRes = await serviceApi.listServices() as { data: ServiceInfo[] };
      setServices(servicesRes.data || []);

      const heartbeatData: Record<string, ServiceHeartbeat> = {};
      for (const svc of servicesRes.data || []) {
        try {
          const hb = await serviceApi.getHeartbeat(svc.serviceName) as { data: ServiceHeartbeat };
          if (hb.data) {
            heartbeatData[svc.serviceName] = hb.data;
          }
        } catch {
          heartbeatData[svc.serviceName] = {
            serviceName: svc.serviceName,
            timestamp: 0,
            status: 'DOWN',
            host: '',
            hostname: '',
          };
        }
      }
      setHeartbeats(heartbeatData);

      const metricsData: Record<string, ServiceMetrics> = {};
      for (const svc of servicesRes.data || []) {
        try {
          const mt = await serviceApi.getMetrics(svc.serviceName) as { data: ServiceMetrics };
          if (mt.data) {
            metricsData[svc.serviceName] = mt.data;
          }
        } catch {
          metricsData[svc.serviceName] = {
            totalRequests: 0,
            totalErrors: 0,
            timestamp: 0,
          };
        }
      }
      setMetrics(metricsData);
    } catch (error) {
      message.error('加载服务信息失败，请检查后端服务');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [refreshKey]);

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
    message.success('已刷新');
  };

  const handleViewDetails = async (serviceName: string) => {
    setSelectedService(serviceName);
    setDetailVisible(true);
    try {
      const endpointsRes = await serviceApi.getEndpoints(serviceName) as { data: ServiceEndpoint[] };
      setEndpoints(endpointsRes.data || []);
    } catch {
      setEndpoints([]);
    }
  };

  const getServiceStatus = (serviceName: string) => {
    const hb = heartbeats[serviceName];
    if (!hb) return 'unknown';
    if (hb.timestamp === 0) return 'down';
    const now = Date.now();
    if (now - hb.timestamp > 90000) return 'down';
    return 'up';
  };

  const getStatusTag = (serviceName: string) => {
    const status = getServiceStatus(serviceName);
    switch (status) {
      case 'up':
        return <Badge status="success" text="在线" />;
      case 'down':
        return <Badge status="error" text="离线" />;
      default:
        return <Badge status="default" text="未知" />;
    }
  };

  const getLastHeartbeat = (serviceName: string) => {
    const hb = heartbeats[serviceName];
    if (!hb || hb.timestamp === 0) return '-';
    const diff = Date.now() - hb.timestamp;
    if (diff < 60000) return `${Math.floor(diff / 1000)}秒前`;
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    return `${Math.floor(diff / 3600000)}小时前`;
  };

  const columns: ColumnsType<ServiceInfo> = [
    {
      title: '服务名称',
      dataIndex: 'serviceName',
      key: 'serviceName',
      width: 180,
      render: (name: string) => (
        <Space>
          <ClusterOutlined />
          <Text strong>{name}</Text>
        </Space>
      ),
    },
    {
      title: '状态',
      key: 'status',
      width: 120,
      render: (_, record) => getStatusTag(record.serviceName),
    },
    {
      title: 'API端点数',
      dataIndex: 'endpoints',
      key: 'endpoints',
      width: 120,
      render: (count: number) => (
        <Tag icon={<ApiOutlined />} color="blue">{count}</Tag>
      ),
    },
    {
      title: '最后心跳',
      key: 'lastHeartbeat',
      width: 150,
      render: (_, record) => (
        <Space>
          <ClockCircleOutlined />
          {getLastHeartbeat(record.serviceName)}
        </Space>
      ),
    },
    {
      title: '请求统计',
      key: 'requests',
      width: 200,
      render: (_, record) => {
        const mt = metrics[record.serviceName];
        if (!mt) return '-';
        return (
          <Space>
            <Text type="secondary">{mt.totalRequests || 0} 请求</Text>
            {mt.totalErrors > 0 && <Tag color="error">{mt.totalErrors} 错误</Tag>}
          </Space>
        );
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Button type="link" onClick={() => handleViewDetails(record.serviceName)}>
          详情
        </Button>
      ),
    },
  ];

  const onlineCount = services.filter(s => getServiceStatus(s.serviceName) === 'up').length;
  const offlineCount = services.filter(s => getServiceStatus(s.serviceName) === 'down').length;

  return (
    <div className={styles.container}>
      <Title level={4}>服务监控</Title>
      <Text type="secondary">
        <ClusterOutlined /> 实时监控所有服务状态、心跳和流量，共 <Text strong>{services.length}</Text> 个服务
      </Text>

      <Row gutter={16} className={styles.statsRow}>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="服务总数"
              value={services.length}
              prefix={<ClusterOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="在线服务"
              value={onlineCount}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="离线服务"
              value={offlineCount}
              valueStyle={{ color: '#ff4d4f' }}
              prefix={<CloseCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="总请求数"
              value={Object.values(metrics).reduce((sum, m) => sum + (m.totalRequests || 0), 0)}
              prefix={<BarChartOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card className={styles.filterCard}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Text type="secondary">
              <HeartOutlined /> 心跳间隔: 30秒，超时90秒视为离线
            </Text>
          </Col>
          <Col>
            <Button icon={<SyncOutlined spin={loading} />} onClick={handleRefresh}>
              刷新
            </Button>
          </Col>
        </Row>
      </Card>

      <Card className={styles.tableCard}>
        {services.length === 0 ? (
          <Empty description="暂无服务信息，请确保 iam-agent 已正确配置" />
        ) : (
          <Table
            columns={columns}
            dataSource={services}
            loading={loading}
            rowKey="serviceName"
            pagination={false}
            size="middle"
          />
        )}
      </Card>

      <Modal
        title={
          <Space>
            <ClusterOutlined />
            <span>{selectedService} - 服务详情</span>
          </Space>
        }
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={
          <Button type="primary" onClick={() => setDetailVisible(false)}>
            关闭
          </Button>
        }
        width={800}
      >
        {selectedService && (
          <>
            <Row gutter={16} className={styles.detailStats}>
              <Col span={8}>
                <Card size="small">
                  <Statistic
                    title="状态"
                    value={getServiceStatus(selectedService) === 'up' ? '在线' : '离线'}
                    valueStyle={{ color: getServiceStatus(selectedService) === 'up' ? '#52c41a' : '#ff4d4f' }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Statistic
                    title="API端点"
                    value={services.find(s => s.serviceName === selectedService)?.endpoints || 0}
                    prefix={<ApiOutlined />}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Statistic
                    title="总请求"
                    value={metrics[selectedService]?.totalRequests || 0}
                    prefix={<BarChartOutlined />}
                  />
                </Card>
              </Col>
            </Row>

            <Descriptions bordered column={2} size="small" className={styles.descriptions}>
              <Descriptions.Item label="主机">
                {heartbeats[selectedService]?.host || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="主机名">
                {heartbeats[selectedService]?.hostname || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="最后心跳">
                {getLastHeartbeat(selectedService)}
              </Descriptions.Item>
              <Descriptions.Item label="错误数">
                {metrics[selectedService]?.totalErrors || 0}
              </Descriptions.Item>
            </Descriptions>

            <Alert
              message="API端点列表"
              description={`该服务共注册了 ${endpoints.length} 个API端点`}
              type="info"
              showIcon
              style={{ marginTop: 16 }}
            />

            <Table
              dataSource={endpoints}
              columns={[
                {
                  title: '方法',
                  dataIndex: 'method',
                  key: 'method',
                  width: 80,
                  render: (method: string) => {
                    const colors: Record<string, string> = {
                      GET: 'green',
                      POST: 'blue',
                      PUT: 'orange',
                      DELETE: 'red',
                      PATCH: 'purple',
                    };
                    return <Tag color={colors[method] || 'default'}>{method}</Tag>;
                  },
                },
                {
                  title: '路径',
                  dataIndex: 'path',
                  key: 'path',
                },
                {
                  title: 'Controller',
                  dataIndex: 'controller',
                  key: 'controller',
                  width: 150,
                },
                {
                  title: '操作',
                  dataIndex: 'operation',
                  key: 'operation',
                  width: 150,
                },
              ]}
              rowKey={(r) => `${r.method}:${r.path}`}
              size="small"
              pagination={false}
              scroll={{ y: 200 }}
              style={{ marginTop: 16 }}
            />
          </>
        )}
      </Modal>
    </div>
  );
};

export default ServiceMonitor;
