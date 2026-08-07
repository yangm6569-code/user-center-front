import { useEffect, useState } from 'react';
import { history } from 'umi';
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
import { Button, Card, Col, Drawer, Modal, Row, Space, Table, Tabs, Tag, Tooltip, Typography, message } from 'antd';
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FileSearchOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import type { AccessApplication, AppResource, Permission, Role, ResourceType, SystemDomain } from '@/types/api';
import type { BusinessDomain } from '@/types/api';
import { deleteApplication, listApplications } from '@/services/applications';
import { createSystemDomain, listSystemDomains, updateSystemDomain } from '@/services/systemDomains';
import {
  createBusinessDomain,
  deleteBusinessDomain,
  listBusinessDomains,
  updateBusinessDomain,
} from '@/services/businessDomains';
import {
  assignGroupRole,
  assignUserRole,
  bindRolePermissions,
  createPermission,
  createRole,
  createResource,
  deletePermission,
  deleteResource,
  deleteRole,
  listPermissions,
  listResources,
  listRoles,
  updatePermission,
  updateResource,
  updateRole,
} from '@/services/authorization';

const resourceTypeOptions: { label: string; value: ResourceType }[] = [
  { label: '菜单', value: 'MENU' },
  { label: '页面', value: 'PAGE' },
  { label: '按钮', value: 'BUTTON' },
  { label: 'API', value: 'API' },
  { label: '数据', value: 'DATA' },
  { label: '报表', value: 'REPORT' },
  { label: '字段', value: 'FIELD' },
];

const methodOptions = [
  { label: '全部', value: '*' },
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'DELETE', value: 'DELETE' },
  { label: 'PATCH', value: 'PATCH' },
];

const appTypeText: Record<string, string> = {
  WEB: 'Web',
  MOBILE: '移动端',
  SERVICE: '服务账号',
  THIRD_PARTY: '第三方',
};

function parseJson(value?: string) {
  if (!value?.trim()) return {};
  return JSON.parse(value);
}

function permissionLabel(permission: Permission) {
  const name = permission.permissionName || permission.scope || permission.permissionCode || permission.id;
  const code = permission.permissionCode || permission.id;
  return `${name} (${code})`;
}

function belongsToDomain(value: string | undefined, domainKey: string | undefined) {
  return !domainKey || value === domainKey || value?.startsWith(`${domainKey}-`);
}

export default function ApplicationPermissionPage() {
  const [domains, setDomains] = useState<SystemDomain[]>([]);
  const [apps, setApps] = useState<AccessApplication[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedDomainId, setSelectedDomainId] = useState<string>();
  const [createDomainOpen, setCreateDomainOpen] = useState(false);
  const [editDomain, setEditDomain] = useState<SystemDomain>();
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [editRole, setEditRole] = useState<Role>();
  const [bindPermissionRole, setBindPermissionRole] = useState<Role>();
  const [viewPermissionRole, setViewPermissionRole] = useState<Role>();
  const [userRole, setUserRole] = useState<Role>();
  const [groupRole, setGroupRole] = useState<Role>();
  const [loading, setLoading] = useState(false);

  const [businessDomains, setBusinessDomains] = useState<BusinessDomain[]>([]);
  const [selectedBd, setSelectedBd] = useState<BusinessDomain>();
  const [bdResources, setBdResources] = useState<AppResource[]>([]);
  const [bdPermissions, setBdPermissions] = useState<Permission[]>([]);
  const [bdLoading, setBdLoading] = useState(false);
  const [createBdOpen, setCreateBdOpen] = useState(false);
  const [editBd, setEditBd] = useState<BusinessDomain>();
  const [createBdResourceOpen, setCreateBdResourceOpen] = useState(false);
  const [createBdPermissionOpen, setCreateBdPermissionOpen] = useState(false);
  const [editBdResource, setEditBdResource] = useState<AppResource>();
  const [editBdPermission, setEditBdPermission] = useState<Permission>();

  const selectedDomain = domains.find((domain) => domain.id === selectedDomainId);
  const selectedDomainKey = selectedDomain?.code || selectedDomainId;

  const domainRoles = roles.filter((role) => (
    belongsToDomain(role.domainId, selectedDomainKey) || belongsToDomain(role.applicationId, selectedDomainKey)
  ));

  const permissionOptions = permissions.map((permission) => ({
    label: `${permissionLabel(permission)} - ${permission.resourceCode || permission.resourceId || '-'}`,
    value: permission.id,
  }));
  const permissionMap = new Map(permissions.map((permission) => [permission.id, permission]));

  const appOptions = apps.map((app) => ({
    label: `${app.name} (${app.clientId})`,
    value: app.clientId,
  }));
  const viewPermissionRows = (viewPermissionRole?.permissionIds || []).map((permissionId) => (
    permissionMap.get(permissionId) || {
      id: permissionId,
      permissionCode: permissionId,
      permissionName: permissionId,
      roleId: viewPermissionRole?.id || '',
      roleCode: viewPermissionRole?.code || '',
      resourceId: '',
      resourceCode: '',
      clientId: selectedDomainKey || '',
      scope: '',
      effect: 'ALLOW' as const,
    }
  ));

  const loadDomains = async () => {
    const domainData = await listSystemDomains();
    setDomains(domainData);
  };

  const loadDomainAuthorization = async (domainKey?: string) => {
    if (!domainKey) return;
    setLoading(true);
    try {
      const [appData, roleData, permissionData] = await Promise.all([
        listApplications(domainKey).catch(() => []),
        listRoles(domainKey).catch(() => []),
        listPermissions({ domainId: domainKey }).catch(() => []),
      ]);
      setApps(appData);
      setRoles(roleData);
      setPermissions(permissionData);
    } finally {
      setLoading(false);
    }
  };

  const loadBusinessDomains = async (domainKey?: string) => {
    if (!domainKey) return;
    const result = await listBusinessDomains({ domainId: domainKey });
    setBusinessDomains(result.items || []);
  };

  const loadBdDetail = async (bd: BusinessDomain) => {
    setBdLoading(true);
    try {
      const [resData, permData] = await Promise.all([
        listResources({ domainId: selectedDomainKey, businessDomainId: bd.id }).catch(() => []),
        listPermissions({ domainId: selectedDomainKey, businessDomainId: bd.id }).catch(() => []),
      ]);
      setBdResources(resData);
      setBdPermissions(permData);
    } finally {
      setBdLoading(false);
    }
  };

  useEffect(() => {
    loadDomains();
  }, []);

  useEffect(() => {
    if (selectedDomainKey) {
      loadDomainAuthorization(selectedDomainKey);
      loadBusinessDomains(selectedDomainKey);
    }
  }, [selectedDomainKey]);

  const domainColumns: ProColumns<SystemDomain>[] = [
    {
      title: '系统域',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <strong>{record.name}</strong>
          <Typography.Text type="secondary">{record.code}</Typography.Text>
        </Space>
      ),
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, renderText: (value) => value || '-' },
    {
      title: '状态',
      dataIndex: 'enabled',
      width: 100,
      render: (_, record) => <Tag color={record.enabled ? 'green' : 'default'}>{record.enabled ? '启用' : '禁用'}</Tag>,
    },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) => [
        <Button key="detail" type="link" icon={<FileSearchOutlined />} onClick={() => setSelectedDomainId(record.id)}>
          详情
        </Button>,
        <Button key="edit" type="link" icon={<EditOutlined />} onClick={() => setEditDomain(record)}>
          编辑
        </Button>,
      ],
    },
  ];

  const appColumns: ProColumns<AccessApplication>[] = [
    {
      title: '应用',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Button className="uc-text-button" type="link" onClick={() => history.push(`/applications/${record.id}`)}>
            {record.name}
          </Button>
          <Typography.Text type="secondary">{record.clientId}</Typography.Text>
        </Space>
      ),
    },
    { title: '类型', dataIndex: 'appType', width: 120, renderText: (value) => appTypeText[value] || value },
    { title: '归属部门', dataIndex: 'ownerDept', width: 140, renderText: (value) => value || '-' },
    { title: '状态', dataIndex: 'status', width: 110, render: (_, record) => <StatusTag value={record.status} /> },
    {
      title: '操作',
      valueType: 'option',
      width: 120,
      render: (_, record) => [
        <Button key="detail" type="link" icon={<FileSearchOutlined />} onClick={() => history.push(`/applications/${record.id}`)}>
          详情
        </Button>,
        <Tooltip key="delete" title={'\u5220\u9664'}>
          <Button type="link" danger icon={<DeleteOutlined />} aria-label={'\u5220\u9664'} onClick={() => {
            Modal.confirm({
              title: `${'\u786e\u8ba4\u5220\u9664\u5e94\u7528'} ${record.name}`,
              content: '\u5220\u9664\u540e\u8be5\u63a5\u5165\u5e94\u7528\u5c06\u4e0d\u518d\u53ef\u7528\uff0c\u56de\u8c03\u767d\u540d\u5355\u548c\u767b\u5f55\u63a5\u5165\u914d\u7f6e\u4e5f\u4f1a\u5931\u6548\u3002',
              okText: '\u5220\u9664',
              cancelText: '\u53d6\u6d88',
              okButtonProps: { danger: true },
              onOk: async () => {
                await deleteApplication(record.id);
                message.success('\u5e94\u7528\u5df2\u5220\u9664');
                await loadDomainAuthorization(selectedDomainKey);
              },
            });
          }} />
        </Tooltip>,
      ],
    },
  ];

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
    { title: '所属应用', dataIndex: 'applicationId', width: 160, renderText: (value) => value || '-' },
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
    { title: '所属应用', dataIndex: 'clientId', width: 160, renderText: (value) => value || '-' },
    { title: '动作', dataIndex: 'scope', width: 120, renderText: (value) => value || '-' },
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
      render: () => <Tag color="blue">系统域</Tag>,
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
        <Tooltip key="edit" title={'\u7f16\u8f91'}>
          <Button type="link" icon={<EditOutlined />} aria-label={'\u7f16\u8f91'} onClick={() => setEditRole(record)} />
        </Tooltip>,
        <Tooltip key="delete" title={'\u5220\u9664'}>
          <Button type="link" danger icon={<DeleteOutlined />} aria-label={'\u5220\u9664'} onClick={() => {
            Modal.confirm({
              title: `${'\u786e\u8ba4\u5220\u9664\u89d2\u8272'} ${record.name}`,
              content: '\u5982\u679c\u89d2\u8272\u5df2\u7ed1\u5b9a\u7528\u6237\u6216\u5206\u7ec4\uff0c\u540e\u7aef\u4f1a\u62d2\u7edd\u5220\u9664\u3002',
              okText: '\u5220\u9664',
              cancelText: '\u53d6\u6d88',
              okButtonProps: { danger: true },
              onOk: async () => {
                await deleteRole(record.id);
                message.success('\u89d2\u8272\u5df2\u5220\u9664');
                await loadDomainAuthorization(selectedDomainKey);
              },
            });
          }} />
        </Tooltip>,
        <Button key="user" type="link" icon={<UserAddOutlined />} onClick={() => setUserRole(record)}>
          绑定用户
        </Button>,
        <Button key="group" type="link" icon={<TeamOutlined />} onClick={() => setGroupRole(record)}>
          绑定分组
        </Button>,
      ],
    },
  ];

  const bdColumns: ProColumns<BusinessDomain>[] = [
    {
      title: '业务域',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <strong>{record.name}</strong>
          <Typography.Text type="secondary">{record.code}</Typography.Text>
        </Space>
      ),
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, renderText: (v) => v || '-' },
    {
      title: '所属应用',
      dataIndex: 'appId',
      width: 160,
      renderText: (value) => value || '-',
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      width: 100,
      render: (_, record) => (
        <Tag color={record.enabled ? 'green' : 'default'}>{record.enabled ? '启用' : '禁用'}</Tag>
      ),
    },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) => [
        <Button key="detail" type="link" icon={<FileSearchOutlined />} onClick={() => { setSelectedBd(record); loadBdDetail(record); }}>
          详情
        </Button>,
        <Button key="edit" type="link" icon={<EditOutlined />} onClick={() => setEditBd(record)}>
          编辑
        </Button>,
        <Button key="delete" type="link" danger icon={<DeleteOutlined />} onClick={() => {
          Modal.confirm({
            title: `${'确认删除'} ${record.name}`,
            content: '删除后该业务域下的字段权限配置也会被清除。',
            okText: '删除',
            cancelText: '取消',
            okButtonProps: { danger: true },
            onOk: async () => {
              await deleteBusinessDomain(record.id);
              message.success('业务域已删除');
              await loadBusinessDomains(selectedDomainKey);
            },
          });
        }}>
          删除
        </Button>,
      ],
    },
  ];

  if (selectedBd) {
    const bdResourceOptions = bdResources.map((r) => ({
      label: `${r.name} (${r.resourceCode})`,
      value: r.id,
    }));

    const bdResourceColumns: ProColumns<AppResource>[] = [
      ...resourceColumns,
      {
        title: '操作',
        valueType: 'option',
        width: 160,
        render: (_, record) => [
          <Button key="edit" type="link" icon={<EditOutlined />} onClick={() => setEditBdResource(record)}>
            编辑
          </Button>,
          <Button key="delete" type="link" danger icon={<DeleteOutlined />} onClick={() => {
            Modal.confirm({
              title: `确认删除资源 ${record.name}`,
              content: '删除后不可恢复。',
              okText: '删除',
              cancelText: '取消',
              okButtonProps: { danger: true },
              onOk: async () => {
                await deleteResource(record.id);
                message.success('资源已删除');
                await loadBdDetail(selectedBd);
              },
            });
          }}>
            删除
          </Button>,
        ],
      },
    ];

    const bdPermissionColumns: ProColumns<Permission>[] = [
      ...permissionColumns,
      {
        title: '操作',
        valueType: 'option',
        width: 160,
        render: (_, record) => [
          <Button key="edit" type="link" icon={<EditOutlined />} onClick={() => setEditBdPermission(record)}>
            编辑
          </Button>,
          <Button key="delete" type="link" danger icon={<DeleteOutlined />} onClick={() => {
            Modal.confirm({
              title: `确认删除权限点 ${record.permissionName || record.permissionCode}`,
              content: '删除后不可恢复。',
              okText: '删除',
              cancelText: '取消',
              okButtonProps: { danger: true },
              onOk: async () => {
                await deletePermission(record.id);
                message.success('权限点已删除');
                await loadBdDetail(selectedBd);
              },
            });
          }}>
            删除
          </Button>,
        ],
      },
    ];

    return (
      <PageContainer
        className="uc-page-container"
        title={selectedBd.name}
        subTitle={`业务域编码: ${selectedBd.code}`}
        extra={
          <Button icon={<ArrowLeftOutlined />} onClick={() => setSelectedBd(undefined)}>
            返回系统域详情
          </Button>
        }
      >
        <div className="uc-page">
          <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
            <Col xs={24} sm={12} lg={6}>
              <StatCard label="资源数" value={bdResources.length} tone="blue" />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard label="权限点数" value={bdPermissions.length} tone="green" />
            </Col>
          </Row>
          <Card className="uc-card">
            <Tabs
              items={[
                {
                  key: 'bd-resources',
                  label: '资源管理',
                  children: (
                    <ProTable<AppResource>
                      rowKey="id"
                      headerTitle={`${selectedBd.name} - 资源`}
                      loading={bdLoading}
                      columns={bdResourceColumns}
                      dataSource={bdResources}
                      search={false}
                      options={false}
                      toolBarRender={() => [
                        <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateBdResourceOpen(true)}>
                          新建资源
                        </Button>,
                      ]}
                      pagination={{ pageSize: 10 }}
                    />
                  ),
                },
                {
                  key: 'bd-permissions',
                  label: '权限点管理',
                  children: (
                    <ProTable<Permission>
                      rowKey="id"
                      headerTitle={`${selectedBd.name} - 权限点`}
                      loading={bdLoading}
                      columns={bdPermissionColumns}
                      dataSource={bdPermissions}
                      search={false}
                      options={false}
                      toolBarRender={() => [
                        <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateBdPermissionOpen(true)}>
                          新建权限点
                        </Button>,
                      ]}
                      pagination={{ pageSize: 10 }}
                    />
                  ),
                },
              ]}
            />
          </Card>

          <ModalForm
            title={`${editBdResource ? '编辑' : '新建'}资源 - ${selectedBd.name}`}
            open={createBdResourceOpen || Boolean(editBdResource)}
            initialValues={editBdResource ? {
              name: editBdResource.name,
              resourceCode: editBdResource.resourceCode,
              resourceType: editBdResource.resourceType,
              path: editBdResource.path,
              method: editBdResource.method,
              applicationId: editBdResource.applicationId,
            } : undefined}
            modalProps={{
              destroyOnClose: true,
              onCancel: () => { setCreateBdResourceOpen(false); setEditBdResource(undefined); },
            }}
            onFinish={async (values) => {
              if (!selectedDomainKey) return false;
              if (editBdResource) {
                await updateResource({
                  id: editBdResource.id,
                  name: values.name,
                  path: values.path,
                  method: values.method,
                  attributes: values.attributes ? parseJson(values.attributes) : undefined,
                });
                message.success('资源已更新');
              } else {
                await createResource({
                  domainId: selectedDomainKey,
                  applicationId: values.applicationId,
                  businessDomainId: selectedBd.id,
                  resourceCode: values.resourceCode,
                  resourceType: values.resourceType,
                  name: values.name,
                  path: values.path,
                  method: values.method,
                  attributes: values.attributes ? parseJson(values.attributes) : undefined,
                });
                message.success('资源已创建');
              }
              setCreateBdResourceOpen(false);
              setEditBdResource(undefined);
              await loadBdDetail(selectedBd);
              return true;
            }}
          >
            <ProFormSelect
              name="applicationId"
              label="所属应用"
              options={appOptions}
              rules={[{ required: true }]}
              showSearch
              disabled={Boolean(editBdResource)}
            />
            <ProFormText name="resourceCode" label="资源编码" placeholder="mes_order_view" rules={[{ required: true }]} disabled={Boolean(editBdResource)} />
            <ProFormText name="name" label="资源名称" placeholder="订单查看" rules={[{ required: true }]} />
            <ProFormSelect name="resourceType" label="资源类型" options={resourceTypeOptions} initialValue="API" rules={[{ required: true }]} disabled={Boolean(editBdResource)} />
            <ProFormSelect name="method" label="请求方法" options={methodOptions} initialValue="*" />
            <ProFormText name="path" label="路径" placeholder="/api/v1/orders/**" />
            <ProFormTextArea name="attributes" label="扩展属性 JSON" />
          </ModalForm>

          <ModalForm
            title={`${editBdPermission ? '编辑' : '新建'}权限点 - ${selectedBd.name}`}
            open={createBdPermissionOpen || Boolean(editBdPermission)}
            initialValues={editBdPermission ? {
              permissionCode: editBdPermission.permissionCode,
              permissionName: editBdPermission.permissionName,
              action: editBdPermission.scope,
              resourceId: editBdPermission.resourceId,
              description: '',
            } : undefined}
            modalProps={{
              destroyOnClose: true,
              onCancel: () => { setCreateBdPermissionOpen(false); setEditBdPermission(undefined); },
            }}
            onFinish={async (values) => {
              if (!selectedDomainKey) return false;
              const resource = bdResources.find((r) => r.id === values.resourceId);
              if (editBdPermission) {
                await updatePermission({
                  id: editBdPermission.id,
                  permissionName: values.permissionName,
                  action: values.action,
                  description: values.description,
                });
                message.success('权限点已更新');
              } else {
                await createPermission({
                  domainId: selectedDomainKey,
                  applicationId: resource?.applicationId || selectedBd.appId || selectedDomainKey,
                  businessDomainId: selectedBd.id,
                  resourceId: values.resourceId,
                  permissionCode: values.permissionCode,
                  permissionName: values.permissionName,
                  action: values.action,
                  description: values.description,
                });
                message.success('权限点已创建');
              }
              setCreateBdPermissionOpen(false);
              setEditBdPermission(undefined);
              await loadBdDetail(selectedBd);
              return true;
            }}
          >
            <ProFormSelect
              name="resourceId"
              label="绑定资源"
              options={bdResourceOptions}
              rules={[{ required: true }]}
              showSearch
              disabled={Boolean(editBdPermission)}
            />
            <ProFormText name="permissionCode" label="权限编码" placeholder="mes_order_view" rules={[{ required: true }]} disabled={Boolean(editBdPermission)} />
            <ProFormText name="permissionName" label="权限名称" placeholder="查看订单" rules={[{ required: true }]} />
            <ProFormText name="action" label="动作" placeholder="view/create/edit/delete/manage" rules={[{ required: true }]} />
            <ProFormTextArea name="description" label="描述" />
          </ModalForm>
        </div>
      </PageContainer>
    );
  }

  if (!selectedDomainId) {
    return (
      <PageContainer
        className="uc-page-container"
        title="系统域管理"
        subTitle="先维护业务系统域，再进入系统域详情管理接入应用、角色、资源和权限点"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateDomainOpen(true)}>新建系统域</Button>}
      >
        <div className="uc-page">
          <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
            <Col xs={24} sm={12} lg={6}>
              <StatCard label="系统域" value={domains.length} tone="blue" />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <StatCard label="启用系统域" value={domains.filter((domain) => domain.enabled).length} tone="green" />
            </Col>
          </Row>
          <Card className="uc-card">
            <ProTable<SystemDomain>
              rowKey="id"
              headerTitle="系统域列表"
              columns={domainColumns}
              dataSource={domains}
              search={false}
              options={false}
              pagination={{ pageSize: 10 }}
            />
          </Card>

          <ModalForm
            title="新建系统域"
            open={createDomainOpen}
            modalProps={{ destroyOnClose: true, onCancel: () => setCreateDomainOpen(false) }}
            onFinish={async (values) => {
              await createSystemDomain({
                code: values.code,
                name: values.name,
                description: values.description,
              });
              message.success('系统域已创建');
              setCreateDomainOpen(false);
              await loadDomains();
              return true;
            }}
          >
            <ProFormText name="code" label="系统域编码" placeholder="mes" rules={[{ required: true }]} />
            <ProFormText name="name" label="系统域名称" placeholder="MES" rules={[{ required: true }]} />
            <ProFormTextArea name="description" label="描述" />
          </ModalForm>

          <ModalForm
            title={`编辑系统域${editDomain ? ` - ${editDomain.name}` : ''}`}
            open={Boolean(editDomain)}
            initialValues={editDomain}
            modalProps={{ destroyOnClose: true, onCancel: () => setEditDomain(undefined) }}
            onFinish={async (values) => {
              if (!editDomain) return false;
              await updateSystemDomain({
                id: editDomain.id,
                name: values.name,
                description: values.description,
                enabled: values.enabled,
              });
              message.success('系统域已更新');
              setEditDomain(undefined);
              await loadDomains();
              return true;
            }}
          >
            <ProFormText name="code" label="系统域编码" disabled />
            <ProFormText name="name" label="系统域名称" rules={[{ required: true }]} />
            <ProFormSelect
              name="enabled"
              label="状态"
              options={[
                { label: '启用', value: true },
                { label: '禁用', value: false },
              ]}
            />
            <ProFormTextArea name="description" label="描述" />
          </ModalForm>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      className="uc-page-container"
      title={selectedDomain?.name || '系统域详情'}
      subTitle={selectedDomain?.code || '-'}
      extra={<Button icon={<ArrowLeftOutlined />} onClick={() => setSelectedDomainId(undefined)}>返回系统域列表</Button>}
    >
      <div className="uc-page">
        <Card className="uc-card" style={{ marginBottom: 18 }}>
          <Space direction="vertical" size={8} style={{ width: '100%' }}>
            <Typography.Text strong>系统域说明</Typography.Text>
            <Typography.Text type="secondary">
              MES 是一个系统域，mes-web 和 mes-api 是这个系统域下面的两个接入应用；角色、资源和权限点都在 MES 域内统一维护。
            </Typography.Text>
          </Space>
        </Card>

        <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
          <Col xs={24} sm={12} lg={4}>
            <StatCard label="接入应用" value={apps.length} tone="purple" />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard label="系统角色" value={domainRoles.length} tone="green" />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard label="业务域" value={businessDomains.length} tone="orange" />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard label="权限点" value={permissions.length} />
          </Col>
        </Row>

        <Card className="uc-card">
          <Tabs
            items={[
              {
                key: 'apps',
                label: '接入应用',
                children: (
                  <ProTable<AccessApplication>
                    rowKey="id"
                    headerTitle={`${selectedDomain?.name || '当前系统域'}接入应用`}
                    loading={loading}
                    columns={appColumns}
                    dataSource={apps}
                    search={false}
                    options={false}
                    toolBarRender={() => [
                      <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => history.push('/applications/list')}>
                        新建应用
                      </Button>,
                    ]}
                    pagination={{ pageSize: 6 }}
                  />
                ),
              },
              {
                key: 'roles',
                label: '角色管理',
                children: (
                  <Space direction="vertical" size={16} style={{ width: '100%' }}>
                    <ProTable<Role>
                      rowKey="id"
                      headerTitle={`${selectedDomain?.name || '当前系统域'}角色`}
                      loading={loading}
                      columns={roleColumns}
                      dataSource={domainRoles}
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
                key: 'business-domains',
                label: '业务域管理',
                children: (
                  <Space direction="vertical" size={16} style={{ width: '100%' }}>
                    <ProTable<BusinessDomain>
                      rowKey="id"
                      headerTitle={`${selectedDomain?.name || '当前系统域'}业务域`}
                      columns={bdColumns}
                      dataSource={businessDomains}
                      search={false}
                      options={false}
                      toolBarRender={() => [
                        <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateBdOpen(true)}>
                          新建业务域
                        </Button>,
                      ]}
                      pagination={{ pageSize: 6 }}
                    />
                  </Space>
                ),
              },
            ]}
          />
        </Card>

        <ModalForm
          title={`创建角色${selectedDomain ? ` - ${selectedDomain.name}` : ''}`}
          open={createRoleOpen}
          modalProps={{ destroyOnClose: true, onCancel: () => setCreateRoleOpen(false) }}
          onFinish={async (values) => {
            if (!selectedDomainKey) return false;
            await createRole({
              domainId: selectedDomainKey,
              code: values.code,
              name: values.name,
              description: values.description,
              scope: 'APPLICATION',
              applicationId: selectedDomainKey,
            });
            message.success('系统角色已创建');
            setCreateRoleOpen(false);
            await loadDomainAuthorization(selectedDomainKey);
            return true;
          }}
        >
          <ProFormText name="code" label="角色编码" rules={[{ required: true }]} />
          <ProFormText name="name" label="角色名称" rules={[{ required: true }]} />
          <ProFormTextArea name="description" label="描述" />
        </ModalForm>

        <ModalForm
          title={`${'\u7f16\u8f91\u89d2\u8272'}${editRole ? ` - ${editRole.name}` : ''}`}
          open={Boolean(editRole)}
          initialValues={editRole ? { name: editRole.name, description: editRole.description, enabled: true } : undefined}
          modalProps={{ destroyOnClose: true, onCancel: () => setEditRole(undefined) }}
          onFinish={async (values) => {
            if (!editRole || !selectedDomainKey) return false;
            await updateRole({
              id: editRole.id,
              name: values.name,
              description: values.description,
              enabled: values.enabled,
            });
            message.success('\u89d2\u8272\u5df2\u66f4\u65b0');
            setEditRole(undefined);
            await loadDomainAuthorization(selectedDomainKey);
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

        <ModalForm
          title={`绑定权限${bindPermissionRole ? ` - ${bindPermissionRole.name}` : ''}`}
          open={Boolean(bindPermissionRole)}
          initialValues={{
            permissionIds: bindPermissionRole?.permissionIds || [],
            mode: 'append',
          }}
          modalProps={{ destroyOnClose: true, onCancel: () => setBindPermissionRole(undefined) }}
          onFinish={async (values) => {
            if (!bindPermissionRole || !selectedDomainKey) return false;
            await bindRolePermissions({
              roleId: bindPermissionRole.id,
              permissionIds: values.permissionIds || [],
              mode: values.mode || 'append',
              reason: values.reason,
            });
            message.success('角色权限已更新');
            setBindPermissionRole(undefined);
            await loadDomainAuthorization(selectedDomainKey);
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
            当前只展示所选系统域下的权限点。MES 角色可以同时覆盖 mes-web 页面和 mes-api 接口资源。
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

        <ModalForm
          title="新建业务域"
          open={createBdOpen}
          modalProps={{ destroyOnClose: true, onCancel: () => setCreateBdOpen(false) }}
          onFinish={async (values) => {
            if (!selectedDomainKey) return false;
            await createBusinessDomain({
              domainId: selectedDomainKey,
              appId: values.appId,
              code: values.code,
              name: values.name,
              description: values.description,
            });
            message.success('业务域已创建');
            setCreateBdOpen(false);
            await loadBusinessDomains(selectedDomainKey);
            return true;
          }}
        >
          <ProFormSelect
            name="appId"
            label="所属应用"
            options={appOptions}
            rules={[{ required: true, message: '请选择应用' }]}
            showSearch
          />
          <ProFormText
            name="code"
            label="业务域编码"
            placeholder="mes_production_order"
            rules={[{ required: true }]}
          />
          <ProFormText
            name="name"
            label="业务域名称"
            placeholder="生产订单"
            rules={[{ required: true }]}
          />
          <ProFormTextArea name="description" label="描述" />
        </ModalForm>

        <ModalForm
          title={editBd ? `编辑业务域 - ${editBd.name}` : '编辑业务域'}
          open={Boolean(editBd)}
          initialValues={editBd}
          modalProps={{ destroyOnClose: true, onCancel: () => setEditBd(undefined) }}
          onFinish={async (values) => {
            if (!editBd) return false;
            await updateBusinessDomain({
              id: editBd.id,
              name: values.name,
              description: values.description,
              enabled: values.enabled,
            });
            message.success('业务域已更新');
            setEditBd(undefined);
            await loadBusinessDomains(selectedDomainKey);
            return true;
          }}
        >
          <ProFormText name="code" label="业务域编码" disabled />
          <ProFormText name="name" label="业务域名称" rules={[{ required: true }]} />
          <ProFormSelect
            name="enabled"
            label="状态"
            options={[
              { label: '启用', value: true },
              { label: '禁用', value: false },
            ]}
          />
          <ProFormTextArea name="description" label="描述" />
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
