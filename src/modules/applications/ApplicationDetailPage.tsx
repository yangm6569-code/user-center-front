import { useEffect, useMemo, useState } from 'react';
import { history, useParams } from '@umijs/max';
import {
  ModalForm,
  ProFormDateTimePicker,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import {
  Button,
  Card,
  Descriptions,
  Empty,
  Modal,
  Space,
  Switch,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  KeyOutlined,
  PlusOutlined,
  ReloadOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import StatusTag from '@/components/StatusTag';
import type { AccessApplication, Role, RotatedSecret } from '@/types/api';
import {
  assignGroupRole,
  assignUserRole,
  createRole,
  listRoles,
} from '@/modules/authorization/service';
import {
  getApplication,
  rotateApplicationSecret,
  updateApplication,
} from './service';

const appTypeOptions = [
  { label: 'Web', value: 'WEB' },
  { label: '移动端', value: 'MOBILE' },
  { label: '服务账号', value: 'SERVICE' },
  { label: '第三方', value: 'THIRD_PARTY' },
];

function splitLines(value?: string) {
  return value?.split(/\n|,/).map((item) => item.trim()).filter(Boolean) || [];
}

function joinLines(values?: string[]) {
  return values?.join('\n') || '';
}

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const appId = Number(params.id);
  const [app, setApp] = useState<AccessApplication>();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [userRole, setUserRole] = useState<Role>();
  const [groupRole, setGroupRole] = useState<Role>();
  const [secret, setSecret] = useState<RotatedSecret>();

  const load = async () => {
    if (!Number.isFinite(appId)) return;
    setLoading(true);
    try {
      const [appData, roleData] = await Promise.all([getApplication(appId), listRoles()]);
      setApp(appData);
      setRoles(
        roleData.filter((item) => item.scope === 'APPLICATION' && item.applicationId === appId),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [appId]);

  const clientScopeRows = useMemo(
    () => (app?.allowedScopes || []).map((scope) => ({
      scope,
      category: scope === 'offline_access' ? '可选' : '允许',
      claim: scope === 'profile' ? '基础资料' : scope === 'email' ? '邮箱' : '-',
    })),
    [app?.allowedScopes],
  );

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
      width: 110,
      render: () => <Tag color="blue">应用</Tag>,
    },
    { title: '描述', dataIndex: 'description', ellipsis: true, renderText: (value) => value || '-' },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) => [
        <Button key="user" type="link" icon={<UserAddOutlined />} onClick={() => setUserRole(record)}>
          绑定用户
        </Button>,
        <Button key="group" type="link" icon={<TeamOutlined />} onClick={() => setGroupRole(record)}>
          绑定分组
        </Button>,
      ],
    },
  ];

  if (!loading && !app) {
    return (
      <div className="uc-page">
        <Button icon={<ArrowLeftOutlined />} onClick={() => history.push('/applications')}>
          返回应用列表
        </Button>
        <div className="group-empty-panel">
          <Empty description="应用不存在" />
        </div>
      </div>
    );
  }

  return (
    <div className="app-detail-page">
      <div className="app-detail-header">
        <div>
          <Typography.Text className="app-detail-breadcrumb">
            应用接入 / 应用详情
          </Typography.Text>
          <Space size={10} wrap align="center">
            <Typography.Title level={2}>{app?.name || '-'}</Typography.Title>
            <Tag>{appTypeOptions.find((item) => item.value === app?.appType)?.label || app?.appType}</Tag>
            {app && <StatusTag value={app.status} />}
          </Space>
          <Typography.Text type="secondary">{app?.clientId || '-'}</Typography.Text>
        </div>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />} onClick={() => history.push('/applications')}>
            返回
          </Button>
          <Button icon={<ReloadOutlined />} loading={loading} onClick={load}>
            刷新
          </Button>
          <Button icon={<KeyOutlined />} onClick={() => {
            if (!app) return;
            Modal.confirm({
              title: `轮换 ${app.name} 的密钥`,
              content: '新密钥明文只会在本次响应中返回一次。',
              onOk: async () => {
                const rotated = await rotateApplicationSecret(app.id);
                setSecret(rotated);
                message.success('密钥已轮换');
                load();
              },
            });
          }}>
            轮换密钥
          </Button>
          <Button type="primary" onClick={() => setEditOpen(true)}>
            编辑设置
          </Button>
        </Space>
      </div>

      <Tabs
        className="app-detail-tabs"
        items={[
          {
            key: 'settings',
            label: '设置',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card className="uc-card" title="通用设置">
                  <Descriptions column={2} bordered size="middle">
                    <Descriptions.Item label="Client ID">{app?.clientId || '-'}</Descriptions.Item>
                    <Descriptions.Item label="名称">{app?.name || '-'}</Descriptions.Item>
                    <Descriptions.Item label="类型">
                      {appTypeOptions.find((item) => item.value === app?.appType)?.label || app?.appType || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="状态">
                      {app && <StatusTag value={app.status} />}
                    </Descriptions.Item>
                    <Descriptions.Item label="归属部门">{app?.ownerDept || '-'}</Descriptions.Item>
                    <Descriptions.Item label="密钥版本">v{app?.secretVersion || '-'}</Descriptions.Item>
                  </Descriptions>
                </Card>

                <Card className="uc-card" title="访问设置">
                  <Descriptions column={1} bordered size="middle">
                    <Descriptions.Item label="回调地址">
                      <Space wrap>
                        {(app?.redirectUris || []).map((uri) => <Tag key={uri}>{uri}</Tag>)}
                        {!app?.redirectUris.length && '-'}
                      </Space>
                    </Descriptions.Item>
                    <Descriptions.Item label="退出回调">
                      <Space wrap>
                        {(app?.logoutUris || []).map((uri) => <Tag key={uri}>{uri}</Tag>)}
                        {!app?.logoutUris.length && '-'}
                      </Space>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>

                <Card className="uc-card" title="Token 生命周期">
                  <Descriptions column={2} bordered size="middle">
                    <Descriptions.Item label="Access Token TTL">
                      {app?.accessTokenTtlSeconds || '-'} 秒
                    </Descriptions.Item>
                    <Descriptions.Item label="Refresh Token TTL">
                      {app?.refreshTokenTtlSeconds || '-'} 秒
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Space>
            ),
          },
          {
            key: 'roles',
            label: `角色 (${roles.length})`,
            children: (
              <Card className="uc-card uc-compact-table" styles={{ body: { padding: 0 } }}>
                <ProTable<Role>
                  rowKey="id"
                  loading={loading}
                  columns={roleColumns}
                  dataSource={roles}
                  search={false}
                  options={{
                    reload: load,
                  }}
                  toolBarRender={() => [
                    <Button key="create" type="primary" icon={<PlusOutlined />} onClick={() => setCreateRoleOpen(true)}>
                      创建角色
                    </Button>,
                  ]}
                  pagination={{ pageSize: 10 }}
                />
              </Card>
            ),
          },
          {
            key: 'scopes',
            label: `客户端范围 (${clientScopeRows.length})`,
            children: (
              <Card className="uc-card uc-compact-table" styles={{ body: { padding: 0 } }}>
                <ProTable
                  rowKey="scope"
                  dataSource={clientScopeRows}
                  search={false}
                  options={false}
                  pagination={false}
                  columns={[
                    { title: 'Scope', dataIndex: 'scope' },
                    { title: '类型', dataIndex: 'category', width: 120, render: (_, record: any) => <Tag>{record.category}</Tag> },
                    { title: 'Token Claim', dataIndex: 'claim', width: 180 },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'sessions',
            label: '会话',
            children: (
              <Card className="uc-card">
                <Empty description="暂无会话数据" />
              </Card>
            ),
          },
          {
            key: 'advanced',
            label: '高级',
            children: (
              <Card className="uc-card">
                <Descriptions column={2} bordered size="middle">
                  <Descriptions.Item label="应用启用">
                    <Switch checked={app?.status === 'ACTIVE'} disabled />
                  </Descriptions.Item>
                  <Descriptions.Item label="Client ID">{app?.clientId || '-'}</Descriptions.Item>
                  <Descriptions.Item label="允许 Scope" span={2}>
                    <Space wrap>
                      {(app?.allowedScopes || []).map((scope) => <Tag key={scope}>{scope}</Tag>)}
                      {!app?.allowedScopes.length && '-'}
                    </Space>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            ),
          },
        ]}
      />

      <ModalForm
        title="编辑应用设置"
        open={editOpen}
        modalProps={{ destroyOnClose: true, onCancel: () => setEditOpen(false) }}
        initialValues={{
          name: app?.name,
          appType: app?.appType,
          ownerDept: app?.ownerDept,
          status: app?.status,
          redirectUris: joinLines(app?.redirectUris),
          logoutUris: joinLines(app?.logoutUris),
          allowedScopes: joinLines(app?.allowedScopes),
          accessTokenTtlSeconds: app?.accessTokenTtlSeconds,
          refreshTokenTtlSeconds: app?.refreshTokenTtlSeconds,
        }}
        onFinish={async (values) => {
          if (!app) return false;
          await updateApplication({
            id: app.id,
            name: values.name,
            appType: values.appType,
            ownerDept: values.ownerDept,
            status: values.status,
            redirectUris: splitLines(values.redirectUris),
            logoutUris: splitLines(values.logoutUris),
            allowedScopes: splitLines(values.allowedScopes),
            accessTokenTtlSeconds: values.accessTokenTtlSeconds,
            refreshTokenTtlSeconds: values.refreshTokenTtlSeconds,
          });
          message.success('应用设置已更新');
          setEditOpen(false);
          load();
          return true;
        }}
      >
        <ProFormText name="name" label="应用名称" rules={[{ required: true }]} />
        <ProFormSelect name="appType" label="应用类型" options={appTypeOptions} rules={[{ required: true }]} />
        <ProFormSelect
          name="status"
          label="状态"
          options={[
            { label: '启用', value: 'ACTIVE' },
            { label: '禁用', value: 'DISABLED' },
          ]}
        />
        <ProFormText name="ownerDept" label="归属部门" />
        <ProFormTextArea name="redirectUris" label="回调地址" placeholder="多项用换行或逗号分隔" />
        <ProFormTextArea name="logoutUris" label="退出回调" placeholder="多项用换行或逗号分隔" />
        <ProFormTextArea name="allowedScopes" label="客户端范围" placeholder="profile&#10;email&#10;user-center" />
        <ProFormDigit name="accessTokenTtlSeconds" label="Access Token TTL" min={60} fieldProps={{ precision: 0 }} />
        <ProFormDigit name="refreshTokenTtlSeconds" label="Refresh Token TTL" min={600} fieldProps={{ precision: 0 }} />
      </ModalForm>

      <ModalForm
        title={`创建角色${app ? ` - ${app.name}` : ''}`}
        open={createRoleOpen}
        modalProps={{ destroyOnClose: true, onCancel: () => setCreateRoleOpen(false) }}
        onFinish={async (values) => {
          if (!app) return false;
          await createRole({
            code: values.code,
            name: values.name,
            description: values.description,
            scope: 'APPLICATION',
            applicationId: app.id,
          });
          message.success('应用角色已创建');
          setCreateRoleOpen(false);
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

      <Modal
        title="新客户端密钥"
        open={Boolean(secret)}
        onCancel={() => setSecret(undefined)}
        footer={<Button type="primary" onClick={() => setSecret(undefined)}>我已保存</Button>}
      >
        <Typography.Paragraph>Client ID：{secret?.clientId}</Typography.Paragraph>
        <Typography.Paragraph copyable code>
          {secret?.clientSecret}
        </Typography.Paragraph>
      </Modal>
    </div>
  );
}
