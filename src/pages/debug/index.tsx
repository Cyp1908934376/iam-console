import React, { useState } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Select,
  Typography,
  Space,
  Tag,
  Tooltip,
  Drawer,
  Empty,
  Spin,
  Descriptions,
  Badge,
} from 'antd';
import {
  SafetyCertificateOutlined,
  UserOutlined,
  ApiOutlined,
  LockOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  ThunderboltOutlined,
  HistoryOutlined,
  FileTextOutlined,
  RightOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { mockUsers, mockPolicies } from '../../api';
import type { User, Policy } from '../../types';
import styles from './Debugger.module.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

interface EvaluationStep {
  step: number;
  policyId: string;
  policyName: string;
  effect: 'allow' | 'deny';
  actionMatched: boolean;
  resourceMatched: boolean;
  matchedStatement?: string;
  result: 'allowed' | 'denied' | 'skipped';
}

interface DebugResult {
  allowed: boolean;
  reason: string;
  matchedPolicy?: Policy;
  evaluationSteps: EvaluationStep[];
  userPolicies: Policy[];
}

const Debugger: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DebugResult | null>(null);
  const [policyDrawer, setPolicyDrawer] = useState<Policy | null>(null);
  const [selectedUser, setSelectedUser] = useState(mockUsers[0]);

  const getUserPolicies = (userId: string): Policy[] => {
    const user = mockUsers.find((u: User) => u.userId === userId);
    if (!user) return [];
    return mockPolicies.filter((p: Policy) => 
      user.codes.some((code: string) => p.statements.some((s) => 
        s.actions.includes('*') || 
        code.includes('admin') ||
        p.name.includes('管理员')
      ))
    ).filter((p: Policy) => p.published && p.enabled);
  };

  const evaluatePermission = (userId: string, action: string, resource: string): DebugResult => {
    const steps: EvaluationStep[] = [];
    const userPolicies = getUserPolicies(userId);
    const sortedPolicies = [...userPolicies].sort((a, b) => {
      if (a.effect === 'deny' && b.effect === 'allow') return -1;
      if (a.effect === 'allow' && b.effect === 'deny') return 1;
      return 0;
    });

    let matchedPolicy: Policy | undefined;

    sortedPolicies.forEach((policy, index) => {
      policy.statements.forEach(stmt => {
        const actionMatch = stmt.actions.includes('*') || stmt.actions.includes(action);
        const resourceMatch = stmt.resources.some(r => {
          if (r.endsWith('/**')) {
            const prefix = r.slice(0, -3);
            return resource.startsWith(prefix);
          }
          if (r.includes('*')) {
            const regex = new RegExp('^' + r.replace(/\*/g, '.*') + '$');
            return regex.test(resource);
          }
          return resource.startsWith(r) || resource === r;
        });

        if (actionMatch && resourceMatch) {
          if (!matchedPolicy) {
            matchedPolicy = policy;
            steps.push({
              step: steps.length + 1,
              policyId: policy.policyId,
              policyName: policy.name,
              effect: policy.effect,
              actionMatched: actionMatch,
              resourceMatched: resourceMatch,
              matchedStatement: `${stmt.actions.join(', ')} on ${stmt.resources.join(', ')}`,
              result: policy.effect === 'allow' ? 'allowed' : 'denied',
            });
          }
        }
      });

      if (!matchedPolicy) {
        const anyMatch = policy.statements.some(stmt => {
          const actionMatch = stmt.actions.includes('*') || stmt.actions.includes(action);
          const resourceMatch = stmt.resources.some(r => {
            if (r.endsWith('/**')) {
              const prefix = r.slice(0, -3);
              return resource.startsWith(prefix);
            }
            return resource.startsWith(r) || resource === r;
          });
          return actionMatch && resourceMatch;
        });

        steps.push({
          step: steps.length + 1,
          policyId: policy.policyId,
          policyName: policy.name,
          effect: policy.effect,
          actionMatched: anyMatch,
          resourceMatched: anyMatch,
          result: 'skipped',
        });
      }
    });

    if (matchedPolicy) {
      return {
        allowed: matchedPolicy.effect === 'allow',
        reason: matchedPolicy.effect === 'allow' 
          ? `权限被策略 "${matchedPolicy.name}" 明确允许` 
          : `权限被策略 "${matchedPolicy.name}" 明确拒绝`,
        matchedPolicy,
        evaluationSteps: steps,
        userPolicies,
      };
    }

    return {
      allowed: false,
      reason: '没有找到匹配的权限策略（默认拒绝）',
      evaluationSteps: steps,
      userPolicies,
    };
  };

  const handleDebug = async (values: { userId: string; action: string; resource: string }) => {
    setLoading(true);
    setResult(null);

    await new Promise(resolve => setTimeout(resolve, 600));

    const evalResult = evaluatePermission(values.userId, values.action, values.resource);
    setResult(evalResult);
    setSelectedUser(mockUsers.find((u: User) => u.userId === values.userId) || mockUsers[0]);
    setLoading(false);
  };

  const getStepIcon = (result: string) => {
    switch (result) {
      case 'allowed': return <CheckCircleOutlined />;
      case 'denied': return <CloseCircleOutlined />;
      case 'skipped': return <ClockCircleOutlined />;
      default: return <ClockCircleOutlined />;
    }
  };

  const getStepClass = (result: string) => {
    switch (result) {
      case 'allowed': return styles.stepDot + ' ' + styles.success;
      case 'denied': return styles.stepDot + ' ' + styles.error;
      case 'skipped': return styles.stepDot + ' ' + styles.skip;
      default: return styles.stepDot;
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <div className={styles.headerIcon}>
            <SafetyCertificateOutlined />
          </div>
          <Title level={3} style={{ margin: 0 }}>权限模拟器</Title>
        </div>
        <Text type="secondary">
          模拟 IAM 策略评估过程，验证用户对资源的访问权限
        </Text>
      </div>

      <div className={styles.mainGrid}>
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <div className={styles.panelTitleIcon} style={{ background: '#e6f7ff' }}>
                <LockOutlined style={{ color: '#1890ff' }} />
              </div>
              权限测试
            </div>
          </div>
          <div className={styles.panelBody}>
            <Form
              form={form}
              layout="vertical"
              onFinish={handleDebug}
              initialValues={{
                userId: mockUsers[0].userId,
                action: 'GET',
                resource: '/api/users',
              }}
            >
              <div className={styles.formItem}>
                <label className={styles.formLabel}>用户 (Principal)</label>
                <Form.Item name="userId" rules={[{ required: true }]}>
                  <Select showSearch filterOption={(input, option) =>
                    (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())
                  }>
                    {mockUsers.map(user => (
                      <Option key={user.userId} value={user.userId}>
                        <Space>
                          <UserOutlined />
                          <span>{user.name || user.userId}</span>
                          <Text type="secondary" style={{ fontSize: 12 }}>({user.userId})</Text>
                        </Space>
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </div>

              <div className={styles.formItem}>
                <label className={styles.formLabel}>操作 (Action)</label>
                <Form.Item name="action" rules={[{ required: true }]}>
                  <Select>
                    <Option value="GET">
                      <Tag color="green">GET</Tag> 读取
                    </Option>
                    <Option value="POST">
                      <Tag color="blue">POST</Tag> 创建
                    </Option>
                    <Option value="PUT">
                      <Tag color="orange">PUT</Tag> 更新
                    </Option>
                    <Option value="PATCH">
                      <Tag color="orange">PATCH</Tag> 修改
                    </Option>
                    <Option value="DELETE">
                      <Tag color="red">DELETE</Tag> 删除
                    </Option>
                  </Select>
                </Form.Item>
              </div>

              <div className={styles.formItem}>
                <label className={styles.formLabel}>资源 (Resource)</label>
                <Form.Item name="resource" rules={[{ required: true }]}>
                  <Input placeholder="/api/resource/path" />
                </Form.Item>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                icon={<ThunderboltOutlined />}
                loading={loading}
                block
                size="large"
              >
                运行模拟
              </Button>
            </Form>

            <div className={styles.quickTests}>
              <div className={styles.quickTestsTitle}>快速测试</div>
              <Button className={styles.quickTestBtn} block size="small" onClick={() => handleDebug({ userId: 'user001', action: 'GET', resource: '/api/users' })}>
                user001 - GET /api/users
              </Button>
              <Button className={styles.quickTestBtn} block size="small" onClick={() => handleDebug({ userId: 'user002', action: 'DELETE', resource: '/api/order/financial/123' })}>
                user002 - DELETE /api/order/financial/123
              </Button>
              <Button className={styles.quickTestBtn} block size="small" onClick={() => handleDebug({ userId: 'user001', action: 'POST', resource: '/api/orders' })}>
                user001 - POST /api/orders
              </Button>
            </div>
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <div className={styles.panelTitleIcon} style={{ background: '#fff7e6' }}>
                <ApiOutlined style={{ color: '#fa8c16' }} />
              </div>
              评估流程
            </div>
          </div>
          <Spin spinning={loading}>
            <div className={styles.resultPanel}>
              {result ? (
                <>
                  <div className={styles.decisionFlow}>
                    <div className={styles.evaluationMetrics}>
                      <div className={styles.metric}>
                        <div className={styles.metricValue}>{result.userPolicies.length}</div>
                        <div className={styles.metricLabel}>关联策略</div>
                      </div>
                      <div className={styles.metric}>
                        <div className={styles.metricValue}>
                          {result.evaluationSteps.filter(s => s.result !== 'skipped').length}
                        </div>
                        <div className={styles.metricLabel}>匹配策略</div>
                      </div>
                      <div className={styles.metric}>
                        <div className={styles.metricValue}>{result.evaluationSteps.length}</div>
                        <div className={styles.metricLabel}>评估步骤</div>
                      </div>
                    </div>

                    <div className={styles.decisionTitle}>
                      <FileTextOutlined />
                      策略评估过程
                    </div>

                    <div className={styles.decisionStep}>
                      <div className={styles.stepLine} />
                      <div className={styles.stepDot + ' ' + styles.active}>
                        <UserOutlined style={{ fontSize: 10 }} />
                      </div>
                      <div className={styles.stepContent}>
                        <div className={styles.stepHeader}>
                          <span className={styles.stepTitle}>验证身份</span>
                          <Tag color="blue">用户</Tag>
                        </div>
                        <p className={styles.stepDesc}>
                          {selectedUser?.name || result.userPolicies[0]?.tenantId} ({form.getFieldValue('userId')})
                        </p>
                      </div>
                    </div>

                    {result.evaluationSteps.map((step, index) => (
                      <div key={step.policyId + index} className={styles.decisionStep}>
                        <div className={styles.stepLine} />
                        <div className={getStepClass(step.result)}>
                          {step.step}
                        </div>
                        <div className={styles.stepContent}>
                          <div className={styles.stepHeader}>
                            <span className={styles.stepTitle}>{step.policyName}</span>
                            <Tag color={step.effect === 'allow' ? 'green' : 'red'}>
                              {step.effect.toUpperCase()}
                            </Tag>
                          </div>
                          <p className={styles.stepDesc}>
                            {step.result === 'skipped' 
                              ? '策略未匹配请求的操作或资源' 
                              : step.matchedStatement || `Action: ${step.actionMatched ? '✓' : '✗'} | Resource: ${step.resourceMatched ? '✓' : '✗'}`}
                          </p>
                          {step.result !== 'skipped' && (
                            <Space size="small" style={{ marginTop: 8 }}>
                              <Badge status={step.actionMatched ? 'success' : 'error'} />
                              <Text type="secondary" style={{ fontSize: 11 }}>Action Match</Text>
                              <Badge status={step.resourceMatched ? 'success' : 'error'} />
                              <Text type="secondary" style={{ fontSize: 11 }}>Resource Match</Text>
                            </Space>
                          )}
                        </div>
                      </div>
                    ))}

                    <div className={styles.decisionStep}>
                      <div className={getStepClass(result.allowed ? 'allowed' : 'denied')} style={{ background: result.allowed ? '#52c41a' : '#ff4d4f', borderColor: result.allowed ? '#52c41a' : '#ff4d4f' }}>
                        <CheckCircleOutlined style={{ fontSize: 10 }} />
                      </div>
                      <div className={styles.stepContent} style={{ background: result.allowed ? '#f6ffed' : '#fff2f0' }}>
                        <div className={styles.stepHeader}>
                          <span className={styles.stepTitle}>最终决策</span>
                        </div>
                        <p className={styles.stepDesc}>{result.reason}</p>
                      </div>
                    </div>
                  </div>

                  {result.matchedPolicy && (
                    <div className={styles.matchedPolicies}>
                      <div className={styles.decisionTitle}>
                        <FileTextOutlined />
                        匹配策略详情
                      </div>
                      <div 
                        className={styles.policyCard + ' ' + (result.matchedPolicy.effect === 'allow' ? styles.matched : styles.denied)}
                        onClick={() => setPolicyDrawer(result.matchedPolicy!)}
                      >
                        <div className={styles.policyHeader}>
                          <span className={styles.policyName}>{result.matchedPolicy.name}</span>
                          <span className={styles.policyEffect + ' ' + (result.matchedPolicy.effect === 'allow' ? styles.allow : styles.deny)}>
                            {result.matchedPolicy.effect.toUpperCase()}
                          </span>
                        </div>
                        <div className={styles.policyMeta}>
                          <span>ID: {result.matchedPolicy.policyId}</span>
                          <span>Statements: {result.matchedPolicy.statements.length}</span>
                        </div>
                        <div className={styles.policyStatements}>
                          {result.matchedPolicy.statements.map((stmt, i) => (
                            <div key={i} className={styles.statementItem}>
                              <span className={styles.statementAction}>{stmt.actions.join(', ')}</span>
                              {' on '}
                              <span className={styles.statementResource}>{stmt.resources.join(', ')}</span>
                            </div>
                          ))}
                        </div>
                        <Text type="secondary" style={{ fontSize: 11, marginTop: 8, display: 'block' }}>
                          <RightOutlined /> 点击查看完整策略
                        </Text>
                      </div>
                    </div>
                  )}

                  <div className={styles.finalResult}>
                    {result.allowed ? (
                      <div className={styles.resultAllow}>
                        <div className={styles.resultIcon}><CheckCircleOutlined /></div>
                        <div className={styles.resultText}>允许访问</div>
                        <p className={styles.resultReason}>{result.reason}</p>
                      </div>
                    ) : (
                      <div className={styles.resultDeny}>
                        <div className={styles.resultIcon}><CloseCircleOutlined /></div>
                        <div className={styles.resultText}>拒绝访问</div>
                        <p className={styles.resultReason}>{result.reason}</p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}><SafetyCertificateOutlined /></div>
                  <div className={styles.emptyTitle}>开始权限测试</div>
                  <div className={styles.emptyDesc}>选择用户、操作和资源，运行模拟以查看评估结果</div>
                </div>
              )}
            </div>
          </Spin>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <div className={styles.panelTitleIcon} style={{ background: '#f6ffed' }}>
                <UserOutlined style={{ color: '#52c41a' }} />
              </div>
              用户权限
            </div>
          </div>
          <div className={styles.codeList}>
            {selectedUser && (
              <>
                <Descriptions size="small" column={1}>
                  <Descriptions.Item label="用户">{selectedUser.name || selectedUser.userId}</Descriptions.Item>
                  <Descriptions.Item label="邮箱">{selectedUser.email || '-'}</Descriptions.Item>
                  <Descriptions.Item label="租户">{selectedUser.tenantId}</Descriptions.Item>
                </Descriptions>
                <div style={{ marginTop: 16, marginBottom: 8 }}>
                  <Text strong style={{ fontSize: 12, color: '#8c8c8c' }}>拥有的权限码:</Text>
                </div>
                {selectedUser.codes.map((code: string) => (
                  <div key={code} className={styles.codeItem}>
                    <div className={styles.codeIcon}>
                      <LockOutlined />
                    </div>
                    <div>
                      <div className={styles.codeName}>{code}</div>
                      <div className={styles.codeDesc}>
                        {mockPolicies.find((p: Policy) => p.name.includes(code) || p.policyId.includes(code))?.name || '未绑定策略'}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
          <div className={styles.panelHeader} style={{ borderTop: '1px solid #f0f0f0' }}>
            <div className={styles.panelTitle}>
              <div className={styles.panelTitleIcon} style={{ background: '#fff7e6' }}>
                <HistoryOutlined style={{ color: '#fa8c16' }} />
              </div>
              测试历史
            </div>
          </div>
          <div className={styles.historyList}>
            {mockUsers.slice(0, 3).map((user: User, i: number) => (
              <div key={i} className={styles.historyItem} onClick={() => handleDebug({ userId: user.userId, action: 'GET', resource: '/api/users' })}>
                <div className={styles.historyRequest}>
                  <span className={styles.historyMethod + ' ' + 'GET'}>GET</span>
                  <span className={styles.historyPath}>/api/users</span>
                </div>
                <div className={styles.historyTime}>
                  <ReloadOutlined /> 重测
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Drawer
        title="策略详情"
        placement="right"
        width={500}
        onClose={() => setPolicyDrawer(null)}
        open={!!policyDrawer}
        className={styles.policyDetailDrawer}
      >
        {policyDrawer && (
          <div className={styles.policyDetailContent}>
            <Descriptions title="基本信息" column={2}>
              <Descriptions.Item label="策略名称">{policyDrawer.name}</Descriptions.Item>
              <Descriptions.Item label="策略ID">{policyDrawer.policyId}</Descriptions.Item>
              <Descriptions.Item label="效果">
                <Tag color={policyDrawer.effect === 'allow' ? 'green' : 'red'}>
                  {policyDrawer.effect.toUpperCase()}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="版本">v{policyDrawer.version || 1}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Badge status={policyDrawer.enabled ? 'success' : 'default'} text={policyDrawer.enabled ? '启用' : '禁用'} />
              </Descriptions.Item>
              <Descriptions.Item label="发布状态">
                <Badge status={policyDrawer.published ? 'success' : 'warning'} text={policyDrawer.published ? '已发布' : '未发布'} />
              </Descriptions.Item>
            </Descriptions>
            
            <Title level={5} style={{ marginTop: 24 }}>策略文档 (JSON)</Title>
            <pre className={styles.policyJsonPre}>
              {JSON.stringify({
                Version: '2012-10-17',
                Statement: policyDrawer.statements.map(stmt => ({
                  Sid: stmt.sid || undefined,
                  Effect: stmt.effect.charAt(0).toUpperCase() + stmt.effect.slice(1),
                  Action: stmt.actions,
                  Resource: stmt.resources,
                  Condition: stmt.condition || undefined,
                })).filter(s => Object.keys(s).length > 1),
              }, null, 2)}
            </pre>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default Debugger;
