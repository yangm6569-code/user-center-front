import { useEffect, useState } from 'react';
import { history } from 'umi';
import {
  ModalForm,
  PageContainer,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { Button, Card, Col, Modal, Row, Space, Tag, Tooltip, Typography, message } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import type { Role } from '@/types/api';
import {
  createRole,
  deleteRole,
  listRoles,
  updateRole,
} from '@/services/authorization';

export default function RoleListPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editRole, setEditRole] = useState<Role>();

  const load = async () => {
    setLoading(true);
    try {
      const roleData = await listRoles();
      setRoles(roleData.filter((item: Role) => item.scope === 'PLATFORM'));
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = (record: Role) => {
    Modal.confirm({
      title: `${'\u786e\u8ba4\u5220\u9664\u89d2\u8272'} ${record.name}`,
      content: '\u5982\u679c\u89d2\u8272\u5df2\u7ed1\u5b9a\u7528\u6237\u6216\u5206\u7ec4\uff0c\u540e\u7aef\u4f1a\u62d2\u7edd\u5220\u9664\u3002',
      okText: '\u5220\u9664',
      cancelText: '\u53d6\u6d88',
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteRole(record.id);
        message.success('\u89d2\u8272\u5df2\u5220\u9664');
        await load();
      },
    });
  };

  useEffect(() => {
    load();
  }, []);

  const columns: ProColumns<Role>[] = [
    {
      title: '\u89d2\u8272',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Button className="uc-text-button" type="link" onClick={() => history.push(`/authorization/roles/${record.id}`)}>
            {record.name}
          </Button>
          <Typography.Text type="secondary">{record.code}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '\u8303\u56f4',
      dataIndex: 'scope',
      width: 110,
      render: () => <Tag color="purple">{'\u5e73\u53f0'}</Tag>,
    },
    {
      title: '\u63cf\u8ff0',
      dataIndex: 'description',
      ellipsis: true,
      renderText: (value) => value || '-',
    },
    {
      title: '\u64cd\u4f5c',
      valueType: 'option',
      width: 160,
      render: (_, record) => [
        <Tooltip key="detail" title={'\u8be6\u60c5'}>
          <Button type="link" icon={<EyeOutlined />} aria-label={'\u8be6\u60c5'} onClick={() => history.push(`/authorization/roles/${record.id}`)} />
        </Tooltip>,
        <Tooltip key="edit" title={'\u7f16\u8f91'}>
          <Button type="link" icon={<EditOutlined />} aria-label={'\u7f16\u8f91'} onClick={() => setEditRole(record)} />
        </Tooltip>,
        <Tooltip key="delete" title={'\u5220\u9664'}>
          <Button type="link" danger icon={<DeleteOutlined />} aria-label={'\u5220\u9664'} onClick={() => confirmDelete(record)} />
        </Tooltip>,
      ],
    },
  ];

  return (
    <PageContainer
      className="uc-page-container"
      title={'\u5e73\u53f0\u89d2\u8272\u7ba1\u7406'}
      subTitle={'\u7ef4\u62a4\u7528\u6237\u4e2d\u53f0\u7684\u5e73\u53f0\u7ea7\u7ba1\u7406\u89d2\u8272'}
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>{'\u65b0\u5efa\u5e73\u53f0\u89d2\u8272'}</Button>}
    >
      <div className="uc-page">
        <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
          <Col xs={24} sm={12} lg={8}><StatCard label={'\u5e73\u53f0\u89d2\u8272\u603b\u6570'} value={roles.length} tone="purple" /></Col>
          <Col xs={24} sm={12} lg={8}><StatCard label={'\u89d2\u8272\u8303\u56f4'} value={'\u5e73\u53f0'} /></Col>
          <Col xs={24} sm={12} lg={8}><StatCard label={'\u6388\u6743\u5bf9\u8c61'} value={'\u6743\u9650/\u7528\u6237/\u5206\u7ec4'} tone="green" /></Col>
        </Row>

        <Card className="uc-card uc-compact-table" styles={{ body: { padding: 0 } }}>
          <ProTable<Role>
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={roles}
            search={false}
            options={false}
            pagination={{ pageSize: 10 }}
          />
        </Card>

        <ModalForm
          title={'\u65b0\u5efa\u5e73\u53f0\u89d2\u8272'}
          open={createOpen}
          modalProps={{ destroyOnClose: true, onCancel: () => setCreateOpen(false) }}
          onFinish={async (values) => {
            await createRole({
              code: values.code,
              name: values.name,
              description: values.description,
              scope: 'PLATFORM',
            });
            message.success('\u5e73\u53f0\u89d2\u8272\u5df2\u521b\u5efa');
            setCreateOpen(false);
            load();
            return true;
          }}
        >
          <ProFormText name="code" label={'\u89d2\u8272\u7f16\u7801'} rules={[{ required: true }]} />
          <ProFormText name="name" label={'\u89d2\u8272\u540d\u79f0'} rules={[{ required: true }]} />
          <ProFormTextArea name="description" label={'\u63cf\u8ff0'} />
        </ModalForm>

        <ModalForm
          title={`${'\u7f16\u8f91\u5e73\u53f0\u89d2\u8272'}${editRole ? ` - ${editRole.name}` : ''}`}
          open={Boolean(editRole)}
          initialValues={editRole ? { name: editRole.name, description: editRole.description, enabled: true } : undefined}
          modalProps={{ destroyOnClose: true, onCancel: () => setEditRole(undefined) }}
          onFinish={async (values) => {
            if (!editRole) return false;
            await updateRole({
              id: editRole.id,
              name: values.name,
              description: values.description,
              enabled: values.enabled,
            });
            message.success('\u5e73\u53f0\u89d2\u8272\u5df2\u66f4\u65b0');
            setEditRole(undefined);
            await load();
            return true;
          }}
        >
          <ProFormText name="code" label={'\u89d2\u8272\u7f16\u7801'} initialValue={editRole?.code} disabled />
          <ProFormText name="name" label={'\u89d2\u8272\u540d\u79f0'} rules={[{ required: true }]} />
          <ProFormSelect
            name="enabled"
            label={'\u72b6\u6001'}
            initialValue={true}
            options={[
              { label: '\u542f\u7528', value: true },
              { label: '\u505c\u7528', value: false },
            ]}
          />
          <ProFormTextArea name="description" label={'\u63cf\u8ff0'} />
        </ModalForm>
      </div>
    </PageContainer>
  );
}
