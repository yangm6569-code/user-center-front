import { useEffect, useState } from 'react';
import { ModalForm, PageContainer, ProFormDateTimePicker, ProFormDigit, ProFormText, ProFormTextArea, ProTable } from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { Button, Card, Col, Row, Space, Tag, message } from 'antd';
import { PlusOutlined, TeamOutlined, UserAddOutlined } from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import type { Role } from '@/types/api';
import { assignGroupRole, assignUserRole, createRole, listRoles } from '@/services/authorization';

export default function RoleListPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [userRole, setUserRole] = useState<Role>();
  const [groupRole, setGroupRole] = useState<Role>();

  const load = async () => {
    setLoading(true);
    try {
      const roleData = await listRoles();
      setRoles(roleData.filter((item: Role) => item.scope === 'PLATFORM'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const columns: ProColumns<Role>[] = [
    {
      title: '角色',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <strong>{record.name}</strong>
          <span style={{ color: '#6b7280' }}>{record.code}</span>
        </Space>
      ),
    },
    {
      title: '范围',
      dataIndex: 'scope',
      width: 110,
      render: () => <Tag color="purple">平台</Tag>,
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, renderText: (value) => value || '-' },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) => [
        <Button key="user" type="link" icon={<UserAddOutlined />} onClick={() => setUserRole(record)}>绑定用户</Button>,
        <Button key="group" type="link" icon={<TeamOutlined />} onClick={() => setGroupRole(record)}>绑定分组</Button>,
      ],
    },
  ];

  return (
    <PageContainer
      className="uc-page-container"
      title="平台角色管理"
      subTitle="维护用户中台的平台级管理角色，并绑定到用户或分组"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>新建平台角色</Button>}
    >
      <div className="uc-page">

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12} lg={8}><StatCard label="平台角色总数" value={roles.length} tone="purple" /></Col>
        <Col xs={24} sm={12} lg={8}><StatCard label="角色范围" value="平台" /></Col>
        <Col xs={24} sm={12} lg={8}><StatCard label="授权对象" value="用户/分组" tone="green" /></Col>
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
        title="新建平台角色"
        open={createOpen}
        modalProps={{ destroyOnClose: true, onCancel: () => setCreateOpen(false) }}
        onFinish={async (values) => {
          await createRole({
            code: values.code,
            name: values.name,
            description: values.description,
            scope: 'PLATFORM',
          });
          message.success('平台角色已创建');
          setCreateOpen(false);
          load();
          return true;
        }}
      >
        <ProFormText name="code" label="角色编码" rules={[{ required: true }]} />
        <ProFormText name="name" label="角色名称" rules={[{ required: true }]} />
        <ProFormTextArea name="description" label="描述" />
      </ModalForm>

      <ModalForm
        title={`绑定用户角色${userRole ? ` - ${userRole.name}` : ''}`}
        open={Boolean(userRole)}
        modalProps={{ destroyOnClose: true, onCancel: () => setUserRole(undefined) }}
        onFinish={async (values) => {
          if (!userRole) return false;
          await assignUserRole(values.userId, {
            roleId: userRole.id,
            expiresAt: values.expiresAt,
            reason: values.reason,
          });
          message.success('已绑定用户角色');
          setUserRole(undefined);
          return true;
        }}
      >
        <ProFormDigit name="userId" label="用户 ID" min={1} fieldProps={{ precision: 0 }} rules={[{ required: true }]} />
        <ProFormDateTimePicker name="expiresAt" label="过期时间" />
        <ProFormTextArea name="reason" label="授权原因" />
      </ModalForm>

      <ModalForm
        title={`绑定分组角色${groupRole ? ` - ${groupRole.name}` : ''}`}
        open={Boolean(groupRole)}
        modalProps={{ destroyOnClose: true, onCancel: () => setGroupRole(undefined) }}
        onFinish={async (values) => {
          if (!groupRole) return false;
          await assignGroupRole(values.groupId, groupRole.id);
          message.success('已绑定分组角色');
          setGroupRole(undefined);
          return true;
        }}
      >
        <ProFormDigit name="groupId" label="分组 ID" min={1} fieldProps={{ precision: 0 }} rules={[{ required: true }]} />
      </ModalForm>
      </div>
    </PageContainer>
  );
}
