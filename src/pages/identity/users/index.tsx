import { useRef, useState } from 'react';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  PageContainer,
  ModalForm,
  ProFormDateTimePicker,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import {
  Button,
  Card,
  Checkbox,
  Descriptions,
  Drawer,
  Dropdown,
  Empty,
  Modal,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DownOutlined,
  LockOutlined,
  PlusCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  StopOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import StatusTag from '@/components/StatusTag';
import { getUserAuthorizationDetail, unassignUserRole } from '@/services/authorization';
import { removeGroupMember } from '@/services/groups';
import type {
  Group,
  Permission,
  UserAccount,
  UserAuthorizationDetail,
  UserRoleBinding,
  UserStatus,
} from '@/types/api';
import {
  createUser,
  disableUser,
  enableUser,
  freezeUser,
  getUserDetail,
  pageUsers,
  resetPassword,
  unfreezeUser,
} from '@/services/users';

const statusEnum = {
  ACTIVE: { text: '启用', status: 'Success' },
  PENDING: { text: '待激活', status: 'Warning' },
  DISABLED: { text: '禁用', status: 'Error' },
  ARCHIVED: { text: '已归档', status: 'Default' },
};

const accountTypeOptions = [
  { label: '员工', value: 'EMPLOYEE' },
  { label: '供应商', value: 'SUPPLIER' },
  { label: '客户', value: 'CUSTOMER' },
  { label: '服务账号', value: 'SERVICE' },
];

const groupTypeText: Record<string, string> = {
  ORGANIZATION: '组织',
  POSITION: '岗位',
  EXTERNAL: '外部单位',
  CUSTOM: '自定义',
};

function accountTypeText(value?: string) {
  return accountTypeOptions.find((item) => item.value === value)?.label || value || '-';
}

function formatTime(value?: string) {
  return value ? new Date(value).toLocaleString() : '-';
}

function roleBindingKey(record: UserRoleBinding, index?: number) {
  return `${record.source}-${record.role.id}-${record.sourceGroupId || 'direct'}-${index || 0}`;
}

export default function UserListPage() {
  const actionRef = useRef<ActionType>();
  const [createOpen, setCreateOpen] = useState(false);
  const [freezeUserId, setFreezeUserId] = useState<string>();
  const [resetUserId, setResetUserId] = useState<string>();
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailUser, setDetailUser] = useState<UserAccount>();
  const [authorization, setAuthorization] = useState<UserAuthorizationDetail>();
  const [hideInheritedRole, setHideInheritedRole] = useState(false);

  const reload = () => actionRef.current?.reload();

  const loadUserDetail = async (user: UserAccount) => {
    setDetailOpen(true);
    setDetailUser(user);
    setAuthorization(undefined);
    setHideInheritedRole(false);
    setDetailLoading(true);
    try {
      const [latestUser, authDetail] = await Promise.all([
        getUserDetail(user.id),
        getUserAuthorizationDetail(user.id),
      ]);
      setDetailUser(latestUser);
      setAuthorization(authDetail);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载用户详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const roleBindings = [
    ...(authorization?.directRoles || []),
    ...(authorization?.groupRoles || []),
  ];
  const visibleRoleBindings = hideInheritedRole
    ? roleBindings.filter((item) => !item.inherited)
    : roleBindings;

  const refreshDetail = async () => {
    if (detailUser) {
      await loadUserDetail(detailUser);
    }
  };

  const handleRemoveUserRole = (record: UserRoleBinding) => {
    if (!detailUser) return;
    Modal.confirm({
      title: `移除角色 ${record.role.name}`,
      content: '只会移除用户直接分配的角色，不会影响组角色配置。',
      onOk: async () => {
        await unassignUserRole(detailUser.id, record.role.id);
        message.success('角色已移除');
        await refreshDetail();
      },
    });
  };

  const handleRemoveGroup = (record: Group) => {
    if (!detailUser) return;
    Modal.confirm({
      title: `移出群组 ${record.name}`,
      content: '移出后，用户将不再继承该组及其上级组带来的角色。',
      onOk: async () => {
        await removeGroupMember(record.id, detailUser.id);
        message.success('用户已从群组移除');
        await refreshDetail();
      },
    });
  };

  const groupColumns: ColumnsType<Group> = [
    {
      title: '名称',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{record.name}</Typography.Text>
          <Typography.Text type="secondary">{record.code}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'groupType',
      width: 120,
      render: (value) => groupTypeText[String(value)] || String(value),
    },
    {
      title: '父级 ID',
      dataIndex: 'parentId',
      width: 120,
      render: (value) => value || '-',
    },
    {
      title: '路径',
      dataIndex: 'path',
      render: (value) => <span className="user-detail-path">{value}</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Button danger type="link" onClick={() => handleRemoveGroup(record)}>
          移除
        </Button>
      ),
    },
  ];

  const roleColumns: ColumnsType<UserRoleBinding> = [
    {
      title: '名称',
      dataIndex: ['role', 'name'],
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Space size={6} wrap>
            <Typography.Text strong>{record.role.name}</Typography.Text>
            {record.role.clientId && <Tag>{record.role.clientId}</Tag>}
            <Tag color={record.role.scope === 'PLATFORM' ? 'blue' : 'purple'}>
              {record.role.scope === 'PLATFORM' ? '平台角色' : '应用角色'}
            </Tag>
          </Space>
          <Typography.Text type="secondary">{record.role.code}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '继承',
      dataIndex: 'inherited',
      width: 110,
      render: (value) => (
        <Tag color={value ? 'orange' : 'green'}>{value ? '继承' : '直接'}</Tag>
      ),
    },
    {
      title: '来源',
      dataIndex: 'source',
      render: (_, record) => {
        if (record.source === 'USER') {
          return <Tag color="blue">用户直接分配</Tag>;
        }
        return (
          <Space direction="vertical" size={0}>
            <Typography.Text>{record.sourceGroupName || '-'}</Typography.Text>
            <Typography.Text type="secondary">{record.sourceGroupPath || '-'}</Typography.Text>
          </Space>
        );
      },
    },
    {
      title: '描述',
      dataIndex: ['role', 'description'],
      ellipsis: true,
      render: (value) => value || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      render: (_, record) => record.source === 'USER' ? (
        <Button danger type="link" onClick={() => handleRemoveUserRole(record)}>
          移除角色
        </Button>
      ) : (
        <Tooltip title="继承角色来自群组，请在群组管理中移除用户，或到组织分组调整组角色">
          <Button type="link" disabled>
            继承角色
          </Button>
        </Tooltip>
      ),
    },
  ];

  const permissionColumns: ColumnsType<Permission> = [
    {
      title: '应用',
      dataIndex: 'clientId',
      width: 180,
      render: (value) => <Tag>{value}</Tag>,
    },
    {
      title: '资源',
      dataIndex: 'resourceCode',
    },
    {
      title: '范围',
      dataIndex: 'scope',
      width: 160,
    },
    {
      title: '效果',
      dataIndex: 'effect',
      width: 120,
      render: (value) => <Tag color={value === 'ALLOW' ? 'green' : 'red'}>{String(value)}</Tag>,
    },
  ];

  const columns: ProColumns<UserAccount>[] = [
    {
      title: '用户',
      dataIndex: 'keyword',
      hideInTable: true,
      fieldProps: {
        placeholder: '搜索账号、姓名、邮箱、手机号',
      },
    },
    {
      title: '账号信息',
      dataIndex: 'username',
      search: false,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Button
            className="uc-text-button"
            type="link"
            onClick={() => loadUserDetail(record)}
          >
            {record.displayName}
          </Button>
          <span style={{ color: '#6b7280' }}>{record.username}</span>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statusEnum,
      width: 110,
      render: (_, record) => <StatusTag value={record.status} />,
    },
    {
      title: '账号类型',
      dataIndex: 'accountType',
      search: false,
      width: 110,
      renderText: (value) => accountTypeText(value),
    },
    {
      title: '联系方式',
      dataIndex: 'email',
      search: false,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <span>{record.email || '-'}</span>
          <span style={{ color: '#6b7280' }}>{record.phone || '-'}</span>
        </Space>
      ),
    },
    {
      title: '组织属性',
      dataIndex: 'departmentCode',
      search: false,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <span>{record.factoryCode || '-'}</span>
          <span style={{ color: '#6b7280' }}>{record.departmentCode || '-'}</span>
        </Space>
      ),
    },
    {
      title: '最后登录',
      dataIndex: 'lastLoginAt',
      valueType: 'dateTime',
      search: false,
      width: 170,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      valueType: 'dateTime',
      search: false,
      width: 170,
    },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) => [
        <Button key="detail" type="link" onClick={() => loadUserDetail(record)}>
          详情
        </Button>,
        record.status === 'ACTIVE' ? (
          <Button
            key="disable"
            type="link"
            icon={<StopOutlined />}
            onClick={() => {
              Modal.confirm({
                title: `禁用 ${record.displayName}`,
                content: '禁用后用户将不能继续登录，已有会话会被吊销。',
                onOk: async () => {
                  await disableUser(record.id);
                  message.success('已禁用');
                  reload();
                },
              });
            }}
          >
            禁用
          </Button>
        ) : (
          <Button
            key="enable"
            type="link"
            icon={<UnlockOutlined />}
            onClick={async () => {
              await enableUser(record.id);
              message.success('已启用');
              reload();
            }}
          >
            启用
          </Button>
        ),
        <Dropdown
          key="more"
          menu={{
            items: [
              { key: 'freeze', icon: <LockOutlined />, label: '冻结账号' },
              { key: 'unfreeze', icon: <UnlockOutlined />, label: '解除冻结' },
              { key: 'reset', icon: <ReloadOutlined />, label: '重置密码' },
            ],
            onClick: async ({ key }) => {
              if (key === 'freeze') setFreezeUserId(record.id);
              if (key === 'reset') setResetUserId(record.id);
              if (key === 'unfreeze') {
                await unfreezeUser(record.id);
                message.success('已解除冻结');
                reload();
              }
            },
          }}
        >
          <Button type="link">
            更多 <DownOutlined />
          </Button>
        </Dropdown>,
      ],
    },
  ];

  return (
    <PageContainer
      className="uc-page-container"
      title="用户账号"
      subTitle="统一维护员工、供应商、客户和服务账号"
      extra={(
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          新建用户
        </Button>
      )}
    >
      <div className="uc-page">

      <Card className="uc-card uc-compact-table" styles={{ body: { padding: 0 } }}>
        <ProTable<UserAccount>
          actionRef={actionRef}
          rowKey="id"
          columns={columns}
          search={{ labelWidth: 82 }}
          options={false}
          pagination={{ defaultPageSize: 10, showSizeChanger: true }}
          request={async (params) => {
            const result = await pageUsers({
              page: params.current,
              size: params.pageSize,
              keyword: params.keyword as string | undefined,
              status: params.status as UserStatus | undefined,
            });
            return {
              data: result.items,
              success: true,
              total: result.total,
            };
          }}
        />
      </Card>

      <Drawer
        className="user-detail-drawer"
        width="min(1120px, calc(100vw - 32px))"
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={null}
      >
        <div className="user-detail-header">
          <div>
            <Typography.Text type="secondary">用户管理 / 用户详细信息</Typography.Text>
            <Typography.Title level={2}>{detailUser?.username || '-'}</Typography.Title>
            <Space size={8} wrap>
              {detailUser && <StatusTag value={detailUser.status} />}
              <Tag>{accountTypeText(detailUser?.accountType)}</Tag>
              <Tag color={detailUser?.emailVerified ? 'green' : 'default'}>
                {detailUser?.emailVerified ? '邮箱已验证' : '邮箱未验证'}
              </Tag>
            </Space>
          </div>
          {detailUser && (
            <Button icon={<ReloadOutlined />} loading={detailLoading} onClick={() => loadUserDetail(detailUser)}>
              刷新
            </Button>
          )}
        </div>

        <Tabs
          className="user-detail-tabs"
          items={[
            {
              key: 'profile',
              label: '详细',
              children: (
                <Descriptions bordered column={2} size="middle">
                  <Descriptions.Item label="账号">{detailUser?.username || '-'}</Descriptions.Item>
                  <Descriptions.Item label="姓名">{detailUser?.displayName || '-'}</Descriptions.Item>
                  <Descriptions.Item label="邮箱">{detailUser?.email || '-'}</Descriptions.Item>
                  <Descriptions.Item label="手机号">{detailUser?.phone || '-'}</Descriptions.Item>
                  <Descriptions.Item label="账号类型">{accountTypeText(detailUser?.accountType)}</Descriptions.Item>
                  <Descriptions.Item label="工号">{detailUser?.employeeNo || '-'}</Descriptions.Item>
                  <Descriptions.Item label="工厂编码">{detailUser?.factoryCode || '-'}</Descriptions.Item>
                  <Descriptions.Item label="部门编码">{detailUser?.departmentCode || '-'}</Descriptions.Item>
                  <Descriptions.Item label="岗位编码">{detailUser?.positionCode || '-'}</Descriptions.Item>
                  <Descriptions.Item label="最后登录">{formatTime(detailUser?.lastLoginAt)}</Descriptions.Item>
                  <Descriptions.Item label="冻结到期">{formatTime(detailUser?.freezeUntil)}</Descriptions.Item>
                  <Descriptions.Item label="冻结原因">{detailUser?.freezeReason || '-'}</Descriptions.Item>
                </Descriptions>
              ),
            },
            {
              key: 'groups',
              label: `群组管理${authorization ? ` (${authorization.groups.length})` : ''}`,
              children: (
                <div>
                  <div className="user-detail-toolbar">
                    <Typography.Text strong>用户加入的组</Typography.Text>
                    <Typography.Text type="secondary">
                      组角色会随组织树向子组成员继承。
                    </Typography.Text>
                  </div>
                  <Table<Group>
                    loading={detailLoading}
                    rowKey="id"
                    columns={groupColumns}
                    dataSource={authorization?.groups || []}
                    pagination={false}
                    locale={{
                      emptyText: (
                        <Empty
                          image={<PlusCircleOutlined />}
                          description="没有群组"
                        />
                      ),
                    }}
                  />
                </div>
              ),
            },
            {
              key: 'roles',
              label: `角色映射${authorization ? ` (${roleBindings.length})` : ''}`,
              children: (
                <div>
                  <div className="user-detail-toolbar">
                    <Checkbox
                      checked={hideInheritedRole}
                      onChange={(event) => setHideInheritedRole(event.target.checked)}
                    >
                      隐藏继承的角色
                    </Checkbox>
                    <Typography.Text type="secondary">
                      直接角色来自用户绑定，继承角色来自用户所在组及其祖先组。
                    </Typography.Text>
                  </div>
                  <Table<UserRoleBinding>
                    loading={detailLoading}
                    rowKey={roleBindingKey}
                    columns={roleColumns}
                    dataSource={visibleRoleBindings}
                    pagination={{ defaultPageSize: 10, showSizeChanger: true }}
                  />
                </div>
              ),
            },
            {
              key: 'permissions',
              label: `权限${authorization ? ` (${authorization.permissions.length})` : ''}`,
              children: (
                <Table<Permission>
                  loading={detailLoading}
                  rowKey={(record) => `${record.roleId}-${record.resourceId}-${record.scope}`}
                  columns={permissionColumns}
                  dataSource={authorization?.permissions || []}
                  pagination={{ defaultPageSize: 10, showSizeChanger: true }}
                />
              ),
            },
          ]}
        />
      </Drawer>

      <ModalForm
        title="新建用户"
        open={createOpen}
        modalProps={{ destroyOnClose: true, onCancel: () => setCreateOpen(false) }}
        onFinish={async (values) => {
          await createUser(values as any);
          message.success('用户已创建');
          setCreateOpen(false);
          reload();
          return true;
        }}
      >
        <ProFormText name="username" label="账号" rules={[{ required: true }]} />
        <ProFormText name="displayName" label="姓名" rules={[{ required: true }]} />
        <ProFormText.Password name="password" label="初始密码" rules={[{ required: true }]} />
        <ProFormSelect name="accountType" label="账号类型" initialValue="EMPLOYEE" options={accountTypeOptions} />
        <ProFormText name="email" label="邮箱" />
        <ProFormText name="phone" label="手机号" />
        <ProFormText name="employeeNo" label="工号" />
        <ProFormText name="factoryCode" label="工厂编码" />
        <ProFormText name="departmentCode" label="部门编码" />
        <ProFormText name="positionCode" label="岗位编码" />
        <ProFormSwitch name="active" label="立即启用" initialValue />
      </ModalForm>

      <ModalForm
        title="冻结账号"
        open={Boolean(freezeUserId)}
        modalProps={{ destroyOnClose: true, onCancel: () => setFreezeUserId(undefined) }}
        onFinish={async (values) => {
          if (!freezeUserId) return false;
          await freezeUser(freezeUserId, values.freezeUntil, values.reason);
          message.success('账号已冻结');
          setFreezeUserId(undefined);
          reload();
          return true;
        }}
      >
        <ProFormDateTimePicker name="freezeUntil" label="冻结到期时间" rules={[{ required: true }]} />
        <ProFormTextArea name="reason" label="冻结原因" rules={[{ required: true }]} />
      </ModalForm>

      <ModalForm
        title="重置密码"
        open={Boolean(resetUserId)}
        modalProps={{ destroyOnClose: true, onCancel: () => setResetUserId(undefined) }}
        onFinish={async (values) => {
          if (!resetUserId) return false;
          await resetPassword(resetUserId, values.newPassword);
          message.success('密码已重置');
          setResetUserId(undefined);
          reload();
          return true;
        }}
      >
        <ProFormText.Password name="newPassword" label="新密码" rules={[{ required: true }]} />
      </ModalForm>
      </div>
    </PageContainer>
  );
}
