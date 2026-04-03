import React, { useEffect, useState } from 'react';
import { Table, Card, Button, Input, Space, Tag, Modal, Form, message, Tree, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, LinkOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { codeApi, policyApi } from '../../api';
import type { Code, Policy } from '../../types';
import styles from './Code.module.css';

const CodeList: React.FC = () => {
  const [codes, setCodes] = useState<Code[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [keyword, setKeyword] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCode, setEditingCode] = useState<Code | null>(null);
  const [relationVisible, setRelationVisible] = useState(false);
  const [selectedCode, setSelectedCode] = useState<Code | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadCodes();
    loadPolicies();
  }, [pagination.current, pagination.pageSize, keyword]);

  const loadCodes = async () => {
    setLoading(true);
    try {
      const res = await codeApi.list({
        page: pagination.current,
        pageSize: pagination.pageSize,
        keyword,
      }) as { data: { list: Code[]; total: number } };
      setCodes(res.data.list);
      setPagination((prev) => ({ ...prev, total: res.data.total }));
    } catch (error) {
      message.error('加载 Code 失败');
    } finally {
      setLoading(false);
    }
  };

  const loadPolicies = async () => {
    const res = await policyApi.list({ pageSize: 100 }) as { data: { list: Policy[]; total: number } };
    setPolicies(res.data.list);
  };

  const handleTableChange = (paginationConfig: any) => {
    setPagination({
      current: paginationConfig.current,
      pageSize: paginationConfig.pageSize,
      total: pagination.total,
    });
  };

  const showAddModal = () => {
    setEditingCode(null);
    form.resetFields();
    setModalVisible(true);
  };

  const showEditModal = (code: Code) => {
    setEditingCode(code);
    form.setFieldsValue(code);
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingCode) {
        await codeApi.update(editingCode.codeId, values);
        message.success('更新成功');
      } else {
        await codeApi.create(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      loadCodes();
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleDelete = async (codeId: string) => {
    try {
      await codeApi.delete(codeId);
      message.success('删除成功');
      loadCodes();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const showRelations = (code: Code) => {
    setSelectedCode(code);
    setRelationVisible(true);
  };

  const getPolicyTreeData = () => {
    const relatedPolicies = policies.filter(p => 
      selectedCode?.policyIds?.includes(p.policyId)
    );
    
    return relatedPolicies.map(policy => ({
      title: `${policy.name} (${policy.effect === 'allow' ? '允许' : '拒绝'})`,
      key: policy.policyId,
      children: policy.statements.map(stmt => ({
        title: `${stmt.actions.join(', ')} → ${stmt.resources.join(', ')}`,
        key: `${policy.policyId}-${stmt.sid || 'stmt'}`,
        isLeaf: true,
      })),
    }));
  };

  const columns: ColumnsType<Code> = [
    {
      title: 'Code ID',
      dataIndex: 'codeId',
      key: 'codeId',
      width: 150,
      render: (text) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 150,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '绑定 Policy',
      dataIndex: 'policyIds',
      key: 'policyIds',
      width: 120,
      render: (policyIds: string[]) => (
        <Tag color="purple">{policyIds?.length || 0} 个</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small" 
            icon={<LinkOutlined />}
            onClick={() => showRelations(record)}
          >
            关系
          </Button>
          <Button 
            type="link" 
            size="small" 
            icon={<EditOutlined />}
            onClick={() => showEditModal(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除？"
            onConfirm={() => handleDelete(record.codeId)}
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
    <div className={styles.codeList}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Code 管理</h1>
          <p>管理权限码及其与 Policy 的绑定关系</p>
        </div>
      </div>

      <Card bordered={false}>
        <div className={styles.toolbar}>
          <Space>
            <Input
              placeholder="搜索 Code ID / 名称"
              prefix={<SearchOutlined />}
              style={{ width: 200 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              allowClear
            />
            <Button icon={<ReloadOutlined />} onClick={loadCodes}>
              刷新
            </Button>
          </Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={showAddModal}>
            新建 Code
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={codes}
          rowKey="codeId"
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

      <Modal
        title={editingCode ? '编辑 Code' : '新建 Code'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={500}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="codeId"
            label="Code ID"
            rules={[{ required: true, message: '请输入 Code ID' }]}
          >
            <Input placeholder="如: order:read" disabled={!!editingCode} />
          </Form.Item>
          <Form.Item
            name="name"
            label="名称"
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input placeholder="如: 订单读取" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="描述此 Code 的用途" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`Code "${selectedCode?.codeId}" 的绑定关系`}
        open={relationVisible}
        onCancel={() => setRelationVisible(false)}
        footer={null}
        width={600}
      >
        <Tree
          treeData={getPolicyTreeData()}
          defaultExpandAll
          titleRender={(node: any) => node.title}
        />
      </Modal>
    </div>
  );
};

export default CodeList;
