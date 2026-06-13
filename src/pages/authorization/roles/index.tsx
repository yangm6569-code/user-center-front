import { useEffect, useState } from 'react';
import {
  ModalForm,
  PageContainer,
  ProFormDateTimePicker,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { Button, Card, Col, Drawer, Row, Space, Table, Tag, Typography, message } from 'antd';
import {
  EyeOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import type { AccessApplication, Permission, Role } from '@/types/api';
import { listApplications } from '@/services/applications';
import {
  assignGroupRole,
  assignUserRole,
  bindRolePermissions,
  createRole,
  listPermissions,
  listRoles,
} from '@/services/authorization';

function permissionLabel(permission: Permission) {
  const name = permission.permissionName || permission.scope || permission.permissionCode || permission.id;
  const code = permission.permissionCode || permission.id;
  return `${name} (${code})`;
}

export default function RoleListPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [applications, setApplications] = useState<AccessApplication[]>([]);
  const [permissionOptions, setPermissionOptions] = useState<Permission[]>([]);
  const [permissionCatalog, setPermissionCatalog] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);
  const [permissionLoading, setPermissionLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [userRole, setUserRole] = useState<Role>();
  const [groupRole, setGroupRole] = useState<Role>();
  const [bindPermissionRole, setBindPermissionRole] = useState<Role>();
  const [viewPermissionRole, setViewPermissionRole] = useState<Role>();
  const [selectedPermissionAppId, setSelectedPermissionAppId] = useState<string>();

  const applicationOptions = applications.map((app) => ({
    label: `${app.name} (${app.clientId})`,
    value: app.clientId,
  }));

  const permissionSelectOptions = permissionOptions.map((permission) => ({
    label: permissionLabel(permission),
    value: permission.id,
  }));

  const permissionMap = new Map(permissionCatalog.map((permission) => [permission.id, permission]));
  const viewPermissionRows = (viewPermissionRole?.permissionIds || []).map((permissionId) => (
    permissionMap.get(permissionId) || {
      id: permissionId,
      permissionCode: permissionId,
      permissionName: permissionId,
      roleId: viewPermissionRole?.id || '',
      roleCode: viewPermissionRole?.code || '',
      resourceId: '',
      resourceCode: '',
      clientId: '',
      scope: '',
      effect: 'ALLOW' as const,
    }
  ));

  const load = async () => {
    setLoading(true);
    try {
      const [roleData, appData] = await Promise.all([
        listRoles(),
        listApplications().catch(() => []),
      ]);
      setRoles(roleData.filter((item: Role) => item.scope === 'PLATFORM'));
      setApplications(appData);
    } finally {
      setLoading(false);
    }
  };

  const loadPermissionOptions = async (clientId?: string) => {
    if (!clientId) {
      setPermissionOptions([]);
      return;
    }
    setPermissionLoading(true);
    try {
      setPermissionOptions(await listPermissions(clientId).catch(() => []));
    } finally {
      setPermissionLoading(false);
    }
  };

  const loadPermissionCatalog = async () => {
    setPermissionLoading(true);
    try {
      const apps = applications.length ? applications : await listApplications().catch(() => []);
      if (!applications.length) {
        setApplications(apps);
      }
      const permissionGroups = await Promise.all(
        apps.map((app) => listPermissions(app.clientId).catch(() => [])),
      );
      setPermissionCatalog(permissionGroups.flat());
    } finally {
      setPermissionLoading(false);
    }
  };

  const openBindPermission = async (role: Role) => {
    const defaultClientId = selectedPermissionAppId || applications[0]?.clientId;
    setSelectedPermissionAppId(defaultClientId);
    if (defaultClientId) {
      await loadPermissionOptions(defaultClientId);
    }
    setBindPermissionRole(role);
  };

  const openViewPermission = async (role: Role) => {
    setViewPermissionRole(role);
    await loadPermissionCatalog();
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
      width: 460,
      render: (_, record) => [
        <Button key="view-permission" type="link" icon={<EyeOutlined />} onClick={() => openViewPermission(record)}>
          查看权限
        </Button>,
        <Button key="bind-permission" type="link" icon={<SafetyCertificateOutlined />} onClick={() => openBindPermission(record)}>
          绑定权限
        </Button>,
        <Button key="user" type="link" icon={<UserAddOutlined />} onClick={() => setUserRole(record)}>
          绑定用户
        </Button>,
        <Button key="group" type="link" icon={<TeamOutlined />} onClick={() => setGroupRole(record)}>
          绑定分组
        </Button>,
      ],
    },
  ];

  return (
    <PageContainer
      className="uc-page-container"
      title="平台角色管理"
      subTitle="维护用户中台的平台级管理角色，并绑定权限、用户或分组"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>新建平台角色</Button>}
    >
      <div className="uc-page">

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12} lg={8}><StatCard label="平台角色总数" value={roles.length} tone="purple" /></Col>
        <Col xs={24} sm={12} lg={8}><StatCard label="角色范围" value="平台" /></Col>
        <Col xs={24} sm={12} lg={8}><StatCard label="授权对象" value="权限/用户/分组" tone="green" /></Col>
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
        title={`绑定权限${bindPermissionRole ? ` - ${bindPermissionRole.name}` : ''}`}
        open={Boolean(bindPermissionRole)}
        initialValues={{
          applicationId: selectedPermissionAppId,
          permissionIds: bindPermissionRole?.permissionIds || [],
          mode: 'append',
        }}
        modalProps={{
          destroyOnClose: true,
          onCancel: () => {
            setBindPermissionRole(undefined);
            setPermissionOptions([]);
          },
        }}
        onFinish={async (values) => {
          if (!bindPermissionRole) return false;
          await bindRolePermissions({
            roleId: bindPermissionRole.id,
            permissionIds: values.permissionIds || [],
            mode: values.mode || 'append',
            reason: values.reason,
          });
          message.success('角色权限已更新');
          setBindPermissionRole(undefined);
          setPermissionOptions([]);
          await load();
          return true;
        }}
      >
        <ProFormSelect
          name="applicationId"
          label="接入应用"
          options={applicationOptions}
          rules={[{ required: true }]}
          showSearch
          optionFilterProp="label"
          fieldProps={{
            onChange: (value) => {
              const clientId = String(value);
              setSelectedPermissionAppId(clientId);
              loadPermissionOptions(clientId);
            },
          }}
        />
        <ProFormSelect
          name="mode"
          label="绑定方式"
          options={[
            { label: '追加权限', value: 'append' },
            { label: '替换该角色全部权限', value: 'replace' },
          ]}
          rules={[{ required: true }]}
        />
        <ProFormSelect
          name="permissionIds"
          label="权限点"
          mode="multiple"
          options={permissionSelectOptions}
          rules={[{ required: true }]}
          showSearch
          optionFilterProp="label"
          fieldProps={{ loading: permissionLoading, maxTagCount: 'responsive' }}
        />
        <ProFormTextArea name="reason" label="授权原因" />
        <Typography.Text type="secondary">
          平台角色可以绑定不同应用下的权限点；如果选择“替换”，会用当前勾选的权限覆盖这个角色已有的全部权限。
        </Typography.Text>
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

      <Drawer
        title={`查看权限${viewPermissionRole ? ` - ${viewPermissionRole.name}` : ''}`}
        width={820}
        open={Boolean(viewPermissionRole)}
        destroyOnClose
        onClose={() => setViewPermissionRole(undefined)}
      >
        <Table<Permission>
          rowKey="id"
          loading={permissionLoading}
          dataSource={viewPermissionRows}
          pagination={{ pageSize: 8 }}
          columns={[
            {
              title: '权限点',
              dataIndex: 'permissionName',
              render: (_, record) => (
                <Space direction="vertical" size={0}>
                  <Typography.Text strong>{record.permissionName || record.scope || record.permissionCode || record.id}</Typography.Text>
                  <Typography.Text type="secondary">{record.permissionCode || record.id}</Typography.Text>
                </Space>
              ),
            },
            { title: '应用', dataIndex: 'clientId', width: 180, render: (value) => value || '-' },
            { title: '资源', dataIndex: 'resourceCode', render: (value) => value || '-' },
            { title: '动作', dataIndex: 'scope', width: 140, render: (value) => value || '-' },
            {
              title: '效果',
              dataIndex: 'effect',
              width: 90,
              render: (value) => <Tag color={value === 'DENY' ? 'red' : 'green'}>{value || 'ALLOW'}</Tag>,
            },
          ]}
        />
      </Drawer>
      </div>
    </PageContainer>
  );
}
