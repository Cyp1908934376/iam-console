import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Select, Button, Space, Tag, message, Tabs, Divider, TreeSelect, Alert } from 'antd';
import { ArrowLeftOutlined, SaveOutlined, PlusOutlined, DeleteOutlined, ApiOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { policyApi, permissionsApi } from '../../api';
import type { Policy, PolicyStatement } from '../../types';
import styles from './PolicyEditor.module.css';

const { TextArea } = Input;

const PolicyEditor: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [jsonValue, setJsonValue] = useState('');
  const [editMode, setEditMode] = useState<'form' | 'json'>('form');
  const [statements, setStatements] = useState<PolicyStatement[]>([
    { effect: 'allow', actions: [''], resources: [''] }
  ]);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [availablePaths, setAvailablePaths] = useState<{ value: string; label: string }[]>([]);
  const [pathsLoading, setPathsLoading] = useState(false);

  useEffect(() => {
    loadAvailablePaths();
    if (isEdit) {
      loadPolicy();
    } else {
      resetForm();
    }
  }, [id]);

  const loadPolicy = async () => {
    setLoading(true);
    try {
      const res = await policyApi.getById(id!) as { data: Policy | undefined };
      const policyData = res.data;
      if (!policyData) {
        message.error('策略不存在');
        navigate('/policy');
        return;
      }
      setPolicy(policyData);
      setStatements(policyData.statements || []);
      form.setFieldsValue({
        name: policyData.name,
        description: policyData.description,
        effect: policyData.effect,
      });
      setJsonValue(JSON.stringify({
        effect: policyData.effect,
        statements: policyData.statements,
      }, null, 2));
    } catch (error) {
      message.error('加载策略失败');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailablePaths = async () => {
    setPathsLoading(true);
    try {
      const res = await permissionsApi.listPaths() as { data: string[] };
      const paths = res.data || [];
      const pathOptions = paths.map(path => ({
        value: path,
        label: path,
      }));
      setAvailablePaths(pathOptions);
    } catch (error) {
      console.error('加载路径失败', error);
      setAvailablePaths([
        { value: '/api/**', label: '/api/** (所有API)' },
        { value: '/api/users/**', label: '/api/users/**' },
        { value: '/api/orders/**', label: '/api/orders/**' },
        { value: '/api/policies/**', label: '/api/policies/**' },
      ]);
    } finally {
      setPathsLoading(false);
    }
  };

  const resetForm = () => {
    form.resetFields();
    setStatements([{ effect: 'allow', actions: [''], resources: [''] }]);
    setJsonValue(JSON.stringify({
      effect: 'allow',
      statements: [{ effect: 'allow', actions: ['*'], resources: ['/api/**'] }],
    }, null, 2));
  };

  const handleSave = async () => {
    try {
      let policyData: Partial<Policy>;
      
      if (editMode === 'json') {
        policyData = JSON.parse(jsonValue);
      } else {
        const values = form.getFieldsValue();
        policyData = {
          ...values,
          statements: statements.filter(s => s.actions.length > 0 && s.resources.length > 0),
        };
      }

      if (isEdit) {
        await policyApi.update(id!, policyData);
        message.success('更新成功');
      } else {
        await policyApi.create(policyData);
        message.success('创建成功');
      }
      navigate('/policy');
    } catch (error: any) {
      if (error.message?.includes('JSON')) {
        message.error('JSON 格式错误，请检查');
      } else {
        message.error('保存失败');
      }
    }
  };

  const addStatement = () => {
    setStatements([...statements, { effect: 'allow', actions: [''], resources: [''] }]);
  };

  const removeStatement = (index: number) => {
    setStatements(statements.filter((_, i) => i !== index));
  };

  const updateStatement = (index: number, field: keyof PolicyStatement, value: any) => {
    const newStatements = [...statements];
    newStatements[index] = { ...newStatements[index], [field]: value };
    setStatements(newStatements);
  };

  const syncJsonToForm = () => {
    try {
      const parsed = JSON.parse(jsonValue);
      setStatements(parsed.statements || []);
      form.setFieldsValue({
        effect: parsed.effect,
      });
    } catch {
      message.error('JSON 格式错误');
    }
  };

  const syncFormToJson = () => {
    const values = form.getFieldsValue();
    const jsonObj = {
      effect: values.effect || 'allow',
      statements: statements,
    };
    setJsonValue(JSON.stringify(jsonObj, null, 2));
  };

  const tabItems = [
    {
      key: 'form',
      label: '表单模式',
      children: (
        <Form form={form} layout="vertical" className={styles.form}>
          <Form.Item name="name" label="策略名称" rules={[{ required: true }]}>
            <Input placeholder="如：管理员全权策略" />
          </Form.Item>
          
          <Form.Item name="description" label="描述">
            <TextArea rows={2} placeholder="描述此策略的用途" />
          </Form.Item>
          
          <Form.Item name="effect" label="Effect" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="allow">
                <Tag color="green">ALLOW</Tag> 允许
              </Select.Option>
              <Select.Option value="deny">
                <Tag color="red">DENY</Tag> 拒绝
              </Select.Option>
            </Select>
          </Form.Item>

          <Divider>Statements（语句）</Divider>

          {statements.map((stmt, index) => (
            <Card key={index} size="small" className={styles.statementCard}>
              <div className={styles.statementHeader}>
                <span>语句 {index + 1}</span>
                {statements.length > 1 && (
                  <Button 
                    type="link" 
                    danger 
                    size="small" 
                    icon={<DeleteOutlined />}
                    onClick={() => removeStatement(index)}
                  >
                    删除
                  </Button>
                )}
              </div>

              <Space direction="vertical" style={{ width: '100%' }}>
                <Space>
                  <Form.Item label="Effect" style={{ marginBottom: 0 }}>
                    <Select 
                      value={stmt.effect} 
                      onChange={(v) => updateStatement(index, 'effect', v)}
                      style={{ width: 120 }}
                    >
                      <Select.Option value="allow"><Tag color="green">ALLOW</Tag></Select.Option>
                      <Select.Option value="deny"><Tag color="red">DENY</Tag></Select.Option>
                    </Select>
                  </Form.Item>
                </Space>

                <Form.Item label="Actions（操作）">
                  <Select
                    mode="tags"
                    value={stmt.actions}
                    onChange={(v) => updateStatement(index, 'actions', v)}
                    placeholder="如: GET, POST, *"
                    style={{ width: '100%' }}
                  >
                    <Select.Option value="*">* (所有操作)</Select.Option>
                    <Select.Option value="GET">GET</Select.Option>
                    <Select.Option value="POST">POST</Select.Option>
                    <Select.Option value="PUT">PUT</Select.Option>
                    <Select.Option value="DELETE">DELETE</Select.Option>
                    <Select.Option value="PATCH">PATCH</Select.Option>
                  </Select>
                </Form.Item>

                <Form.Item label="Resources（资源）">
                  <Alert
                    message={<Space><ApiOutlined /><span>路径来源于API自动发现</span></Space>}
                    type="info"
                    showIcon={false}
                    style={{ marginBottom: 8, padding: '4px 8px' }}
                  />
                  <Select
                    mode="tags"
                    value={stmt.resources}
                    onChange={(v) => updateStatement(index, 'resources', v)}
                    placeholder="选择或输入路径，如: /api/order/**"
                    style={{ width: '100%' }}
                    loading={pathsLoading}
                    showSearch
                    filterOption={(input, option) =>
                      (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    <Select.Option value="/**">/** (匹配所有)</Select.Option>
                    <Select.Option value="/*">/* (匹配一级路径)</Select.Option>
                    <Select.Option value="/**/*">/**/* (匹配二级及以下)</Select.Option>
                    {availablePaths.map(p => (
                      <Select.Option key={p.value} value={p.value} label={p.label}>
                        {p.label}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>

                <Form.Item label="Condition（条件，可选）">
                  <TextArea 
                    rows={2} 
                    placeholder='{"type": "and", "conditions": {"eq_tenant": "${tenantId}"}}'
                    value={stmt.condition ? JSON.stringify(stmt.condition) : ''}
                    onChange={(e) => {
                      try {
                        const cond = JSON.parse(e.target.value);
                        updateStatement(index, 'condition', cond);
                      } catch {
                        // ignore
                      }
                    }}
                  />
                </Form.Item>
              </Space>
            </Card>
          ))}

          <Button type="dashed" onClick={addStatement} block icon={<PlusOutlined />}>
            添加语句
          </Button>
        </Form>
      ),
    },
    {
      key: 'json',
      label: 'JSON 模式',
      children: (
        <div className={styles.jsonEditor}>
          <div className={styles.jsonToolbar}>
            <Button onClick={syncJsonToForm}>同步到表单</Button>
          </div>
          <Editor
            height="500px"
            defaultLanguage="json"
            value={jsonValue}
            onChange={(v) => setJsonValue(v || '')}
            theme="vs-light"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div className={styles.editor}>
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/policy')}>
            返回
          </Button>
          <h1>{isEdit ? '编辑策略' : '新建策略'}</h1>
        </div>
        <Space>
          <Button onClick={resetForm}>重置</Button>
          <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
            保存
          </Button>
        </Space>
      </div>

      <Card bordered={false}>
        <Tabs 
          activeKey={editMode} 
          onChange={(k) => {
            if (k === 'json') syncFormToJson();
            else syncJsonToForm();
            setEditMode(k as 'form' | 'json');
          }}
          items={tabItems}
        />
      </Card>
    </div>
  );
};

export default PolicyEditor;
