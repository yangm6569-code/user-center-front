import { useEffect, useState } from 'react';
import {
  ModalForm,
  PageContainer,
  ProForm,
  ProFormDateTimePicker,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { Button, Card, Col, Drawer, Row, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import {
  EyeOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import type { AccessApplication, AppResource, Permission, Role, ResourceType } from '@/types/api';
import { listApplications } from '@/services/applications';
import {
  assignGroupRole,
  assignUserRole,
  bindRolePermissions,
  createPermission,
  createRole,
  createResource,
  getCurrentEffectivePermission,
  getUserEffectivePermission,
  listPermissions,
  listResources,
  listRoles,
} from '@/services/authorization';

const resourceTypeOptions: { label: string; value: ResourceType }[] = [
  { label: '菜单', value: 'MENU' },
  { label: '页面', value: 'PAGE' },
  { label: '按钮', value: 'BUTTON' },
  { label: 'API', value: 'API' },
  { label: '数据', value: 'DATA' },
  { label: '报表', value: 'REPORT' },
];

const methodOptions = [
  { label: '全部', value: '*' },
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'DELETE', value: 'DELETE' },
  { label: 'PATCH', value: 'PATCH' },
];

function parseJson(value?: string) {
  if (!value?.trim()) return {};
  return JSON.parse(value);
}

function permissionLabel(permission: Permission) {
  const name = permission.permissionName || permission.scope || permission.permissionCode || permission.id;
  const code = permission.permissionCode || permission.id;
  return `${name} (${code})`;
}

export default function ApplicationPermissionPage() {
  const [apps, setApps] = useState<AccessApplication[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [resources, setResources] = useState<AppResource[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [effectivePermissions, setEffectivePermissions] = useState<Permission[]>([]);
  const [effectiveUserId, setEffectiveUserId] = useState<string>();
  const [selectedAppId, setSelectedAppId] = useState<string>();
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [createResourceOpen, setCreateResourceOpen] = useState(false);
  const [createPermissionOpen, setCreatePermissionOpen] = useState(false);
  const [bindPermissionRole, setBindPermissionRole] = useState<Role>();
  const [viewPermissionRole, setViewPermissionRole] = useState<Role>();
  const [userRole, setUserRole] = useState<Role>();
  const [groupRole, setGroupRole] = useState<Role>();
  const [loading, setLoading] = useState(false);

  const selectedApp = apps.find((app) => app.id === selectedAppId);
  const selectedClientId = selectedApp?.clientId;

  const appOptions = apps.map((app) => ({
    label: `${app.name} (${app.clientId})`,
    value: app.id,
  }));

  const appRoles = roles.filter((role) => selectedClientId && role.applicationId === selectedClientId);

  const resourceOptions = resources.map((resource) => ({
    label: `${resource.name} (${resource.resourceCode})`,
    value: resource.id,
  }));

  const permissionOptions = permissions.map((permission) => ({
    label: `${permissionLabel(permission)} - ${permission.resourceCode || permission.resourceId || '-'}`,
    value: permission.id,
  }));
  const permissionMap = new Map(permissions.map((permission) => [permission.id, permission]));
  const viewPermissionRows = (viewPermissionRole?.permissionIds || []).map((permissionId) => (
    permissionMap.get(permissionId) || {
      id: permissionId,
      permissionCode: permissionId,
      permissionName: permissionId,
      roleId: viewPermissionRole?.id || '',
      roleCode: viewPermissionRole?.code || '',
      resourceId: '',
      resourceCode: '',
      clientId: selectedClientId || '',
      scope: '',
      effect: 'ALLOW' as const,
    }
  ));

  const loadApplications = async () => {
    const [appData, roleData] = await Promise.all([
      listApplications(),
      listRoles().catch(() => []),
    ]);
    setApps(appData);
    setRoles(roleData);
    if (!selectedAppId && appData.length > 0) {
      setSelectedAppId(appData[0].id);
    }
  };

  const loadAppAuthorization = async (appId?: string) => {
    const app = apps.find((item) => item.id === appId);
    if (!app) return;
    setLoading(true);
    try {
      const [resourceData, permissionData, effective] = await Promise.all([
        listResources(app.clientId).catch(() => []),
        listPermissions(app.clientId).catch(() => []),
        getCurrentEffectivePermission(app.clientId).catch(() => undefined),
      ]);
      setResources(resourceData);
      setPermissions(permissionData);
      setEffectivePermissions(effective?.permissions || []);
      setEffectiveUserId(effective?.userId);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    if (selectedAppId && apps.length > 0) {
      loadAppAuthorization(selectedAppId);
    }
  }, [selectedAppId, apps.length]);

  const resourceColumns: ProColumns<AppResource>[] = [
    {
      title: '资源',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <strong>{record.name}</strong>
          <Typography.Text type="secondary">{record.resourceCode}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'resourceType',
      width: 100,
      render: (_, record) => <Tag>{record.resourceType}</Tag>,
    },
    { title: '路径', dataIndex: 'path', renderText: (value) => value || '-' },
    { title: '方法', dataIndex: 'method', width: 100, renderText: (value) => value || '-' },
  ];

  const permissionColumns: ProColumns<Permission>[] = [
    {
      title: '权限点',
      dataIndex: 'scope',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <strong>{record.permissionName || record.scope || record.permissionCode || record.id}</strong>
          <Typography.Text type="secondary">{record.permissionCode || record.id}</Typography.Text>
        </Space>
      ),
    },
    { title: '资源', dataIndex: 'resourceCode', renderText: (value) => value || '-' },
    { title: '应用', dataIndex: 'clientId', width: 180 },
  ];

  const roleColumns: ProColumns<Role>[] = [
    {
      title: '角色',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <strong>{record.name}</strong>
          <Typography.Text type="secondary">{record.code}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '范围',
      dataIndex: 'scope',
      width: 100,
      render: () => <Tag color="blue">应用</Tag>,
    },
    {
      title: '权限数',
      dataIndex: 'permissionIds',
      width: 100,
      render: (_, record) => record.permissionIds?.length || 0,
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, renderText: (value) => value || '-' },
    {
      title: '操作',
      valueType: 'option',
      width: 460,
      render: (_, record) => [
        <Button key="view-permission" type="link" icon={<EyeOutlined />} onClick={() => setViewPermissionRole(record)}>
          查看权限
        </Button>,
        <Button key="bind-permission" type="link" icon={<SafetyCertificateOutlined />} onClick={() => setBindPermissionRole(record)}>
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
      title="应用资源权限"
      subTitle="在具体接入应用下维护菜单、按钮、API 等资源，并创建可分配给角色的权限点"
    >
      <div className="uc-page">
        <Card className="uc-card" style={{ marginBottom: 18 }}>
          <Space direction="vertical" size={8} style={{ width: '100%' }}>
            <Typography.Text strong>当前应用</Typography.Text>
            <Select
              showSearch
              style={{ maxWidth: 520, width: '100%' }}
              placeholder="请选择接入应用"
              options={appOptions}
              value={selectedAppId}
              onChange={setSelectedAppId}
              optionFilterProp="label"
            />
            <Typography.Text type="secondary">
              资源和权限点都属于当前应用。比如 MES 的菜单、按钮和 API 权限，应创建在 mes-web 这个应用下面。
            </Typography.Text>
          </Space>
        </Card>

        <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
          <Col xs={24} sm={12} lg={6}>
            <StatCard label="接入应用" value={apps.length} tone="blue" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard label="应用角色" value={appRoles.length} tone="purple" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard label="应用资源" value={resources.length} tone="green" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard label="权限点" value={permissions.length} />
          </Col>
        </Row>

        <Card className="uc-card">
          <Tabs
            items={[
              {
                key: 'roles',
                label: '角色管理',
                children: (
                  <Space direction="vertical" size={16} style={{ width: '100%' }}>
                    <ProTable<Role>
                      rowKey="id"
                      headerTitle="应用角色"
                      loading={loading}
                      columns={roleColumns}
                      dataSource={appRoles}
                      search={false}
                      options={false}
                      toolBarRender={() => [
                        <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateRoleOpen(true)}>
                          创建角色
                        </Button>,
                      ]}
                      pagination={{ pageSize: 6 }}
                    />
                  </Space>
                ),
              },
              {
                key: 'resources',
                label: '资源管理',
                children: (
                  <Space direction="vertical" size={16} style={{ width: '100%' }}>
                    <ProTable<AppResource>
                      rowKey="id"
                      headerTitle="应用资源"
                      loading={loading}
                      columns={resourceColumns}
                      dataSource={resources}
                      search={false}
                      options={false}
                      toolBarRender={() => [
                        <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateResourceOpen(true)}>
                          创建资源
                        </Button>,
                      ]}
                      pagination={{ pageSize: 6 }}
                    />
                  </Space>
                ),
              },
              {
                key: 'permissions',
                label: '权限点管理',
                children: (
                  <Space direction="vertical" size={16} style={{ width: '100%' }}>
                    <ProTable<Permission>
                      rowKey="id"
                      headerTitle="权限点"
                      loading={loading}
                      columns={permissionColumns}
                      dataSource={permissions}
                      search={false}
                      options={false}
                      toolBarRender={() => [
                        <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreatePermissionOpen(true)}>
                          创建权限点
                        </Button>,
                      ]}
                      pagination={{ pageSize: 6 }}
                    />
                    <Typography.Text strong>有效权限</Typography.Text>
                    <ProForm
                      layout="inline"
                      submitter={{ searchConfig: { submitText: '查询' }, resetButtonProps: false }}
                      onFinish={async (values) => {
                        if (!selectedClientId) return false;
                        const result = values.userId
                          ? await getUserEffectivePermission(values.userId, selectedClientId)
                          : await getCurrentEffectivePermission(selectedClientId);
                        setEffectiveUserId(result.userId);
                        setEffectivePermissions(result.permissions);
                        return true;
                      }}
                      style={{ marginBottom: 16 }}
                    >
                      <ProFormText name="userId" label="用户 ID" placeholder="为空则查当前用户" />
                    </ProForm>
                    <Typography.Text type="secondary">
                      当前查询用户：{effectiveUserId || '-'}，应用：{selectedClientId || '-'}
                    </Typography.Text>
                    <ProTable<Permission>
                      rowKey="id"
                      columns={permissionColumns}
                      dataSource={effectivePermissions}
                      search={false}
                      options={false}
                      pagination={{ pageSize: 10 }}
                    />
                  </Space>
                ),
              },
            ]}
          />
        </Card>

        <ModalForm
          title={`创建角色${selectedApp ? ` - ${selectedApp.name}` : ''}`}
          open={createRoleOpen}
          modalProps={{ destroyOnClose: true, onCancel: () => setCreateRoleOpen(false) }}
          onFinish={async (values) => {
            if (!selectedClientId) return false;
            await createRole({
              code: values.code,
              name: values.name,
              description: values.description,
              scope: 'APPLICATION',
              applicationId: selectedClientId,
            });
            message.success('应用角色已创建');
            setCreateRoleOpen(false);
            await loadApplications();
            return true;
          }}
        >
          <ProFormText name="code" label="角色编码" rules={[{ required: true }]} />
          <ProFormText name="name" label="角色名称" rules={[{ required: true }]} />
          <ProFormTextArea name="description" label="描述" />
        </ModalForm>

        <ModalForm
          title={`创建资源${selectedApp ? ` - ${selectedApp.name}` : ''}`}
          open={createResourceOpen}
          modalProps={{ destroyOnClose: true, onCancel: () => setCreateResourceOpen(false) }}
          onFinish={async (values) => {
            if (!selectedClientId) return false;
            await createResource({
              applicationId: selectedClientId,
              resourceCode: values.resourceCode,
              resourceType: values.resourceType,
              name: values.name,
              parentId: values.parentId,
              path: values.path,
              method: values.method,
              attributes: parseJson(values.attributes),
            });
            message.success('资源已创建');
            setCreateResourceOpen(false);
            await loadAppAuthorization(selectedAppId);
            return true;
          }}
        >
          <ProFormText
            name="resourceCode"
            label="资源编码"
            placeholder="mes_system_role_menu"
            rules={[{ required: true }]}
          />
          <ProFormText
            name="name"
            label="资源名称"
            placeholder="角色管理菜单"
            rules={[{ required: true }]}
          />
          <ProFormSelect
            name="resourceType"
            label="资源类型"
            options={resourceTypeOptions}
            initialValue="API"
            rules={[{ required: true }]}
          />
          <ProFormSelect
            name="method"
            label="请求方法"
            options={methodOptions}
            initialValue="*"
          />
          <ProFormText
            name="path"
            label="路径"
            placeholder="/system/roles/** 或 /system/roles"
          />
          <ProFormSelect
            name="parentId"
            label="父级资源"
            options={resourceOptions}
            allowClear
            showSearch
            optionFilterProp="label"
          />
          <ProFormTextArea name="attributes" label="扩展属性 JSON" />
        </ModalForm>

        <ModalForm
          title={`创建权限点${selectedApp ? ` - ${selectedApp.name}` : ''}`}
          open={createPermissionOpen}
          modalProps={{ destroyOnClose: true, onCancel: () => setCreatePermissionOpen(false) }}
          onFinish={async (values) => {
            if (!selectedClientId) return false;
            await createPermission({
              applicationId: selectedClientId,
              resourceId: values.resourceId,
              permissionCode: values.permissionCode,
              permissionName: values.permissionName,
              action: values.action,
              description: values.description,
            });
            message.success('权限点已创建');
            setCreatePermissionOpen(false);
            await loadAppAuthorization(selectedAppId);
            return true;
          }}
        >
          <ProFormSelect
            name="resourceId"
            label="绑定资源"
            options={resourceOptions}
            rules={[{ required: true }]}
            showSearch
            optionFilterProp="label"
          />
          <ProFormText
            name="permissionCode"
            label="权限编码"
            placeholder="mes_system_role_view"
            rules={[{ required: true }]}
          />
          <ProFormText
            name="permissionName"
            label="权限名称"
            placeholder="查看角色"
            rules={[{ required: true }]}
          />
          <ProFormText
            name="action"
            label="动作"
            placeholder="view/create/edit/delete/manage"
            rules={[{ required: true }]}
          />
          <ProFormTextArea name="description" label="描述" />
        </ModalForm>

        <ModalForm
          title={`绑定权限${bindPermissionRole ? ` - ${bindPermissionRole.name}` : ''}`}
          open={Boolean(bindPermissionRole)}
          initialValues={{
            permissionIds: bindPermissionRole?.permissionIds || [],
            mode: 'append',
          }}
          modalProps={{ destroyOnClose: true, onCancel: () => setBindPermissionRole(undefined) }}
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
            await loadApplications();
            if (selectedAppId) await loadAppAuthorization(selectedAppId);
            return true;
          }}
        >
          <ProFormSelect
            name="mode"
            label="绑定方式"
            initialValue="append"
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
            options={permissionOptions}
            rules={[{ required: true }]}
            showSearch
            optionFilterProp="label"
            fieldProps={{ maxTagCount: 'responsive' }}
          />
          <ProFormTextArea name="reason" label="授权原因" />
          <Typography.Text type="secondary">
            当前只展示所选应用下的权限点。应用角色通常只绑定本应用的资源权限。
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
