import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Spin } from 'antd';
import { 
  UserOutlined, 
  FileProtectOutlined, 
  ApiOutlined, 
  ThunderboltOutlined,
  CloseCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { dashboardApi } from '../../api';
import type { DashboardStats, TrendData } from '../../types';
import styles from './Dashboard.module.css';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, trendRes] = await Promise.all([
        dashboardApi.stats(),
        dashboardApi.trend({ days: 7 }),
      ]) as [{ data: DashboardStats }, { data: TrendData[] }];
      setStats(statsRes.data);
      setTrendData(trendRes.data);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrendOption = () => ({
    title: {
      text: '请求趋势',
      left: 'center',
    },
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      data: ['允许', '拒绝', '总计'],
      bottom: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trendData.map((d) => d.time),
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        name: '允许',
        type: 'line',
        smooth: true,
        areaStyle: { opacity: 0.3 },
        data: trendData.map((d) => d.allowed),
        itemStyle: { color: '#52c41a' },
      },
      {
        name: '拒绝',
        type: 'line',
        smooth: true,
        areaStyle: { opacity: 0.3 },
        data: trendData.map((d) => d.denied),
        itemStyle: { color: '#ff4d4f' },
      },
      {
        name: '总计',
        type: 'line',
        smooth: true,
        data: trendData.map((d) => d.total),
        itemStyle: { color: '#1890ff' },
      },
    ],
  });

  const getPieOption = () => {
    if (!stats) return {};
    return {
      title: {
        text: '权限请求分布',
        left: 'center',
      },
      tooltip: {
        trigger: 'item',
      },
      legend: {
        bottom: 0,
      },
      series: [
        {
          name: '请求结果',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2,
          },
          label: {
            show: true,
            formatter: '{b}: {c} ({d}%)',
          },
          data: [
            { value: stats.allowedCount, name: '允许', itemStyle: { color: '#52c41a' } },
            { value: stats.deniedCount, name: '拒绝', itemStyle: { color: '#ff4d4f' } },
          ],
        },
      ],
    };
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <div className={styles.pageHeader}>
        <h1>数据概览</h1>
        <p>实时监控系统状态和权限分布</p>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className={styles.statCard}>
            <Statistic
              title="用户数量"
              value={stats?.userCount || 0}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className={styles.statCard}>
            <Statistic
              title="Policy 数量"
              value={stats?.policyCount || 0}
              prefix={<FileProtectOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className={styles.statCard}>
            <Statistic
              title="API 数量"
              value={stats?.apiCount || 0}
              prefix={<ApiOutlined />}
              valueStyle={{ color: '#13c2c2' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className={styles.statCard}>
            <Statistic
              title="当前 QPS"
              value={stats?.qps || 0}
              prefix={<ThunderboltOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} sm={12}>
          <Card bordered={false} className={styles.statCard}>
            <Statistic
              title="允许请求数"
              value={stats?.allowedCount || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card bordered={false} className={styles.statCard}>
            <Statistic
              title="拒绝请求数"
              value={stats?.deniedCount || 0}
              prefix={<CloseCircleOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={16}>
          <Card bordered={false}>
            <ReactECharts option={getTrendOption()} style={{ height: 350 }} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card bordered={false}>
            <ReactECharts option={getPieOption()} style={{ height: 350 }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
