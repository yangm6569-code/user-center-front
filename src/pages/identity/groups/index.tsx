import { useEffect, useMemo, useState } from 'react';
import type { Key } from 'react';
import { ModalForm, PageContainer, ProFormSelect, ProFormText, ProTable } from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import {
  Button,
  Checkbox,
  Dropdown,
  Empty,
  Input,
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
import type { DataNode } from 'antd/es/tree';
import { Tree } from 'antd';
import {
  DownOutlined,
  EditOutlined,
  MoreOutlined,
  PlusCircleFilled,
  PlusOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import StatusTag from '@/components/StatusTag';
import type {
  AuditEvent,
  Group,
  GroupRoleBinding,
  GroupRoleSummary,
  GroupTree,
  GroupType,
  Role,
  UserAccount,
} from '@/types/api';
import { listRoles } from '@/services/authorization';
import { pageUsers } from '@/services/users';
import { pageAdminEvents } from '@/services/audit';
import {
  addGroupMember,
  assignGroupRole,
  createGroup,
  getGroupRoles,
  listGroupMembers,
  listGroupTree,
  removeGroupMember,
  unassignGroupRole,
  updateGroup,
} from '@/services/groups';

const groupTypeOptions: { label: string; value: GroupType }[] = [
  { label: '组织', value: 'ORGANIZATION' },
  { label: '岗位', value: 'POSITION' },
  { label: '外部单位', value: 'EXTERNAL' },
  { label: '自定义', value: 'CUSTOM' },
];

const groupTypeColor: Record<GroupType, string> = {
  ORGANIZATION: 'blue',
  POSITION: 'green',
  EXTERNAL: 'orange',
  CUSTOM: 'purple',
};

const recordDash = '-';

function groupTypeLabel(type: GroupType) {
  return groupTypeOptions.find((item) => item.value === type)?.label || type;
}

function flattenGroups(groups: GroupTree[]): GroupTree[] {
  return groups.flatMap((group) => [group, ...flattenGroups(group.children || [])]);
}

function findGroup(groups: GroupTree[], id?: string): GroupTree | undefined {
  if (!id) return undefined;
  for (const group of groups) {
    if (group.id === id) return group;
    const child = findGroup(group.children || [], id);
    if (child) return child;
  }
  return undefined;
}

function filterGroups(groups: GroupTree[], keyword: string, exact: boolean): GroupTree[] {
  const value = keyword.trim().toLowerCase();
  if (!value) return groups;

  return groups
    .map((group) => {
      const name = group.name.toLowerCase();
      const code = group.code.toLowerCase();
      const matched = exact ? name === value || code === value : name.includes(value) || code.includes(value);
      const children = filterGroups(group.children || [], keyword, exact);
      return matched || children.length ? { ...group, children } : undefined;
    })
    .filter(Boolean) as GroupTree[];
}

export default function GroupListPage() {
  const [groupTree, setGroupTree] = useState<GroupTree[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>();
  const [activeTab, setActiveTab] = useState('children');
  const [keyword, setKeyword] = useState('');
  const [exactSearch, setExactSearch] = useState(false);
  const [loading, setLoading] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createParent, setCreateParent] = useState<Group | undefined>();
  const [editOpen, setEditOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [roleSummary, setRoleSummary] = useState<GroupRoleSummary>();
  const [roleLoading, setRoleLoading] = useState(false);
  const [roleKeyword, setRoleKeyword] = useState('');
  const [hideInheritedRoles, setHideInheritedRoles] = useState(false);

  const [members, setMembers] = useState<UserAccount[]>([]);
  const [memberLoading, setMemberLoading] = useState(false);
  const [includeSubgroups, setIncludeSubgroups] = useState(true);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [candidateKeyword, setCandidateKeyword] = useState('');
  const [candidateUsers, setCandidateUsers] = useState<UserAccount[]>([]);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<Key[]>([]);

  const groups = useMemo(() => flattenGroups(groupTree), [groupTree]);
  const selectedGroup = useMemo(() => findGroup(groupTree, selectedGroupId), [groupTree, selectedGroupId]);
  const filteredTree = useMemo(() => filterGroups(groupTree, keyword, exactSearch), [groupTree, keyword, exactSearch]);
  const roleOptions = useMemo(
    () => roles.map((role) => ({ label: `${role.name} (${role.code})`, value: role.id })),
    [roles],
  );

  const openCreate = (parent?: Group) => {
    setCreateParent(parent);
    setCreateOpen(true);
  };

  const loadTree = async () => {
    setLoading(true);
    try {
      const data = await listGroupTree();
      const flat = flattenGroups(data);
      setGroupTree(data);
      setSelectedGroupId((current) => {
        if (current && flat.some((group) => group.id === current)) return current;
        return flat[0]?.id;
      });
    } finally {
      setLoading(false);
    }
  };

  const loadRoleSummary = async (groupId: string) => {
    setRoleLoading(true);
    try {
      setRoleSummary(await getGroupRoles(groupId));
    } finally {
      setRoleLoading(false);
    }
  };

  const loadMembers = async (groupId: string) => {
    setMemberLoading(true);
    try {
      setMembers(await listGroupMembers(groupId, includeSubgroups));
    } finally {
      setMemberLoading(false);
    }
  };

  const loadCandidates = async (search = candidateKeyword) => {
    setCandidateLoading(true);
    try {
      const result = await pageUsers({ page: 1, size: 50, keyword: search || undefined });
      setCandidateUsers(result.items);
    } finally {
      setCandidateLoading(false);
    }
  };

  useEffect(() => {
    loadTree();
    listRoles().then(setRoles).catch(() => setRoles([]));
  }, []);

  useEffect(() => {
    if (selectedGroupId) {
      loadRoleSummary(selectedGroupId);
      loadMembers(selectedGroupId);
    } else {
      setRoleSummary(undefined);
      setMembers([]);
    }
  }, [selectedGroupId, includeSubgroups]);

  useEffect(() => {
    if (addMemberOpen) {
      setSelectedCandidateIds([]);
      loadCandidates('');
    }
  }, [addMemberOpen]);

  const treeData: DataNode[] = useMemo(() => {
    const build = (items: GroupTree[]): DataNode[] =>
      items.map((group) => ({
        key: String(group.id),
        title: (
          <div className="group-tree-row">
            <span className="group-tree-name">{group.name}</span>
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  { key: 'child', label: '创建子组', icon: <PlusOutlined /> },
                  { key: 'role', label: '绑定角色', icon: <SafetyCertificateOutlined /> },
                  { key: 'member', label: '添加成员', icon: <UserAddOutlined /> },
                ],
                onClick: ({ key, domEvent }) => {
                  domEvent.stopPropagation();
                  setSelectedGroupId(group.id);
                  if (key === 'child') openCreate(group);
                  if (key === 'role') setRoleOpen(true);
                  if (key === 'member') setAddMemberOpen(true);
                },
              }}
            >
              <Button
                type="text"
                size="small"
                icon={<MoreOutlined />}
                onClick={(event) => event.stopPropagation()}
              />
            </Dropdown>
          </div>
        ),
        children: build(group.children || []),
      }));
    return build(filteredTree);
  }, [filteredTree]);

  const memberColumns: ColumnsType<UserAccount> = [
    { title: '用户名', dataIndex: 'username', width: 180 },
    { title: '电子邮件', dataIndex: 'email', render: (value) => value || '-' },
    { title: '姓名', dataIndex: 'displayName', width: 180 },
    { title: '状态', dataIndex: 'status', width: 120, render: (value) => <StatusTag value={value} /> },
    {
      title: '操作',
      width: 90,
      render: (_, record) => (
        <Button
          type="link"
          danger
          onClick={async () => {
            if (!selectedGroup) return;
            await removeGroupMember(selectedGroup.id, record.id);
            message.success('成员已移除');
            loadMembers(selectedGroup.id);
          }}
        >
          移除
        </Button>
      ),
    },
  ];

  const candidateColumns: ColumnsType<UserAccount> = [
    { title: '用户名', dataIndex: 'username', width: 180 },
    { title: '电子邮件', dataIndex: 'email', render: (value) => value || '-' },
    { title: '姓名', dataIndex: 'displayName', width: 180 },
    { title: '状态', dataIndex: 'status', width: 120, render: (value) => <StatusTag value={value} /> },
  ];

  const roleRows = useMemo(() => {
    const rows = [
      ...(roleSummary?.directRoles || []),
      ...(hideInheritedRoles ? [] : roleSummary?.inheritedRoles || []),
    ];
    const value = roleKeyword.trim().toLowerCase();
    if (!value) return rows;
    return rows.filter((item) => (
      item.role.name.toLowerCase().includes(value) ||
      item.role.code.toLowerCase().includes(value) ||
      item.sourceGroupName.toLowerCase().includes(value)
    ));
  }, [roleSummary, hideInheritedRoles, roleKeyword]);

  const roleColumns: ColumnsType<GroupRoleBinding> = [
    {
      title: '名称',
      render: (_, record) => (
        <Space>
          {record.role.clientId ? <Tag>{record.role.clientId}</Tag> : null}
          <Typography.Text>{record.role.code}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '继承',
      width: 110,
      render: (_, record) => String(record.inherited),
    },
    { title: '描述', dataIndex: ['role', 'description'], render: (value) => value || recordDash },
    {
      title: '来源',
      width: 180,
      render: (_, record) => (
        <Tooltip title={record.sourceGroupPath}>
          <Tag color={record.inherited ? 'geekblue' : 'green'}>{record.sourceGroupName}</Tag>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      width: 90,
      render: (_, record) => record.inherited ? (
        <Typography.Text type="secondary">继承</Typography.Text>
      ) : (
        <Button
          type="link"
          danger
          onClick={async () => {
            if (!selectedGroup) return;
            await unassignGroupRole(selectedGroup.id, record.role.id);
            message.success('角色已取消分配');
            loadRoleSummary(selectedGroup.id);
          }}
        >
          取消
        </Button>
      ),
    },
  ];

  const eventColumns: ProColumns<AuditEvent>[] = [
    { title: '事件类型', dataIndex: 'eventType', width: 180 },
    { title: '结果', dataIndex: 'result', width: 100, render: (_, record) => <StatusTag value={record.result} /> },
    { title: '操作人', dataIndex: 'actorId', width: 100, renderText: (value) => value || '-' },
    { title: '原因', dataIndex: 'reason', ellipsis: true, renderText: (value) => value || '-' },
    { title: '发生时间', dataIndex: 'createTime', valueType: 'dateTime', width: 170 },
  ];

  const childColumns: ColumnsType<GroupTree> = [
    {
      title: '名称',
      render: (_, record) => (
        <Button type="link" onClick={() => setSelectedGroupId(record.id)}>
          {record.name}
        </Button>
      ),
    },
    { title: '编码', dataIndex: 'code', width: 180 },
    {
      title: '类型',
      dataIndex: 'groupType',
      width: 120,
      render: (value: GroupType) => <Tag color={groupTypeColor[value]}>{groupTypeLabel(value)}</Tag>,
    },
    { title: '路径', dataIndex: 'path', ellipsis: true },
  ];

  return (
    <PageContainer
      className="uc-page-container uc-page-container-full"
      title="组织分组"
      subTitle="维护组织树、成员关系和分组角色映射"
    >
      <div className="group-console">
      <aside className="group-console-sidebar">
        <div className="group-search">
          <Input.Search
            allowClear
            prefix={<SearchOutlined />}
            placeholder="搜索群组"
            enterButton
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onSearch={setKeyword}
          />
          <Checkbox checked={exactSearch} onChange={(event) => setExactSearch(event.target.checked)}>
            精确搜索
          </Checkbox>
        </div>

        <div className="group-tree-meta">
          <span>{groups.length ? `1 - ${groups.length}` : '0 - 0'}</span>
          <Button type="text" icon={<ReloadOutlined />} onClick={loadTree} loading={loading} />
        </div>

        <div className="group-tree-shell">
          {treeData.length ? (
            <Tree
              blockNode
              defaultExpandAll
              selectedKeys={selectedGroupId ? [String(selectedGroupId)] : []}
              treeData={treeData}
              onSelect={(keys) => keys.length && setSelectedGroupId(String(keys[0]))}
            />
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={keyword ? '未找到群组' : '暂无群组'}
            >
              {!keyword ? <Button type="primary" onClick={() => openCreate(undefined)}>创建根群组</Button> : null}
            </Empty>
          )}
        </div>
      </aside>

      <main className="group-console-detail">
        {selectedGroup ? (
          <>
            <div className="group-detail-header">
              <div>
                <div className="group-breadcrumb">群组管理 &gt; 群组详细信息</div>
                <Typography.Title level={2}>{selectedGroup.name}</Typography.Title>
                <Typography.Text>{selectedGroup.name} · {groupTypeLabel(selectedGroup.groupType)}</Typography.Text>
              </div>
              <Dropdown
                menu={{
                  items: [
                    { key: 'child', label: '创建子组', icon: <PlusOutlined /> },
                    { key: 'edit', label: '编辑属性', icon: <EditOutlined /> },
                    { key: 'role', label: '分配角色', icon: <SafetyCertificateOutlined /> },
                    { key: 'member', label: '添加成员', icon: <UserAddOutlined /> },
                  ],
                  onClick: ({ key }) => {
                    if (key === 'child') openCreate(selectedGroup);
                    if (key === 'edit') setEditOpen(true);
                    if (key === 'role') setRoleOpen(true);
                    if (key === 'member') setAddMemberOpen(true);
                  },
                }}
              >
                <Button>
                  操作 <DownOutlined />
                </Button>
              </Dropdown>
            </div>

            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={[
                {
                  key: 'children',
                  label: '子组',
                  children: selectedGroup.children?.length ? (
                    <Table<GroupTree>
                      rowKey="id"
                      columns={childColumns}
                      dataSource={selectedGroup.children}
                      pagination={false}
                    />
                  ) : (
                    <div className="group-empty-panel">
                      <PlusCircleFilled />
                      <Typography.Title level={4}>此子组中没有群组</Typography.Title>
                      <Typography.Text type="secondary">尚未在此子组中创建任何群组。</Typography.Text>
                      <Button type="primary" onClick={() => openCreate(selectedGroup)}>创建群组</Button>
                    </div>
                  ),
                },
                {
                  key: 'members',
                  label: '成员',
                  children: (
                    <>
                      <div className="group-tab-toolbar">
                        <Button type="primary" icon={<UserAddOutlined />} onClick={() => setAddMemberOpen(true)}>添加成员</Button>
                        <Checkbox checked={includeSubgroups} onChange={(event) => setIncludeSubgroups(event.target.checked)}>
                          包含子组用户
                        </Checkbox>
                        <Button icon={<ReloadOutlined />} onClick={() => loadMembers(selectedGroup.id)}>刷新</Button>
                        <span className="group-toolbar-count">1 - {members.length}</span>
                      </div>
                      <Table<UserAccount>
                        rowKey="id"
                        loading={memberLoading}
                        columns={memberColumns}
                        dataSource={members}
                        pagination={false}
                      />
                    </>
                  ),
                },
                {
                  key: 'attributes',
                  label: '属性',
                  children: (
                    <div className="group-attributes">
                      <div><span>编码</span><Typography.Text copyable>{selectedGroup.code}</Typography.Text></div>
                      <div><span>名称</span><Typography.Text>{selectedGroup.name}</Typography.Text></div>
                      <div><span>类型</span><Tag color={groupTypeColor[selectedGroup.groupType]}>{groupTypeLabel(selectedGroup.groupType)}</Tag></div>
                      <div><span>父级</span><Typography.Text>{selectedGroup.parentId || '根群组'}</Typography.Text></div>
                      <div><span>路径</span><Typography.Text copyable>{selectedGroup.path}</Typography.Text></div>
                      <Button icon={<EditOutlined />} onClick={() => setEditOpen(true)}>编辑属性</Button>
                    </div>
                  ),
                },
                {
                  key: 'roles',
                  label: '角色映射',
                  children: (
                    <>
                      <div className="group-tab-toolbar">
                        <Input.Search
                          allowClear
                          prefix={<SearchOutlined />}
                          placeholder="按名称搜索"
                          style={{ width: 320 }}
                          value={roleKeyword}
                          onChange={(event) => setRoleKeyword(event.target.value)}
                          onSearch={setRoleKeyword}
                        />
                        <Checkbox checked={hideInheritedRoles} onChange={(event) => setHideInheritedRoles(event.target.checked)}>
                          隐藏继承的角色
                        </Checkbox>
                        <Button type="primary" icon={<SafetyCertificateOutlined />} onClick={() => setRoleOpen(true)}>
                          分配角色
                        </Button>
                        <Button icon={<ReloadOutlined />} onClick={() => loadRoleSummary(selectedGroup.id)}>刷新</Button>
                      </div>
                      <Table<GroupRoleBinding>
                        rowKey={(record) => `${record.sourceGroupId}-${record.role.id}-${record.inherited}`}
                        loading={roleLoading}
                        columns={roleColumns}
                        dataSource={roleRows}
                        pagination={false}
                      />
                    </>
                  ),
                },
                {
                  key: 'events',
                  label: '管理员事件',
                  children: (
                    <ProTable<AuditEvent>
                      rowKey="id"
                      columns={eventColumns}
                      search={false}
                      options={false}
                      pagination={{ defaultPageSize: 10 }}
                      request={async (params) => {
                        const result = await pageAdminEvents({
                          page: params.current,
                          size: params.pageSize,
                          targetId: selectedGroup.id,
                        });
                        return { data: result.items, success: true, total: result.total };
                      }}
                    />
                  ),
                },
              ]}
            />
          </>
        ) : (
          <div className="group-empty-panel group-empty-root">
            <PlusCircleFilled />
            <Typography.Title level={4}>还没有群组</Typography.Title>
            <Typography.Text type="secondary">先创建一个根群组，再在其下维护子组、成员和角色映射。</Typography.Text>
            <Button type="primary" onClick={() => openCreate(undefined)}>创建根群组</Button>
          </div>
        )}
      </main>

      <ModalForm
        title={createParent ? '创建子组' : '创建根群组'}
        open={createOpen}
        initialValues={{ groupType: 'ORGANIZATION' }}
        modalProps={{
          destroyOnClose: true,
          onCancel: () => {
            setCreateOpen(false);
            setCreateParent(undefined);
          },
        }}
        onFinish={async (values) => {
          const id = await createGroup({
            ...(values as any),
            parentId: createParent?.id,
          });
          message.success('群组已创建');
          setCreateOpen(false);
          setCreateParent(undefined);
          await loadTree();
          setSelectedGroupId(id);
          setActiveTab('children');
          return true;
        }}
      >
        {createParent ? (
          <div className="group-fixed-parent">
            父级群组：<Typography.Text strong>{createParent.name}</Typography.Text>
          </div>
        ) : null}
        <ProFormText name="code" label="群组编码" rules={[{ required: true }]} />
        <ProFormText name="name" label="群组名称" rules={[{ required: true }]} />
        <ProFormSelect name="groupType" label="群组类型" options={groupTypeOptions} rules={[{ required: true }]} />
      </ModalForm>

      <ModalForm
        title="编辑属性"
        open={editOpen}
        initialValues={selectedGroup}
        modalProps={{ destroyOnClose: true, onCancel: () => setEditOpen(false) }}
        onFinish={async (values) => {
          if (!selectedGroup) return false;
          await updateGroup({
            id: selectedGroup.id,
            name: values.name,
            groupType: values.groupType,
          });
          message.success('属性已保存');
          setEditOpen(false);
          await loadTree();
          return true;
        }}
      >
        <ProFormText name="code" label="群组编码" disabled />
        <ProFormText name="name" label="群组名称" rules={[{ required: true }]} />
        <ProFormSelect name="groupType" label="群组类型" options={groupTypeOptions} rules={[{ required: true }]} />
      </ModalForm>

      <ModalForm
        title={selectedGroup ? `给 ${selectedGroup.name} 分配角色` : '分配角色'}
        open={roleOpen}
        modalProps={{ destroyOnClose: true, onCancel: () => setRoleOpen(false) }}
        onFinish={async (values) => {
          if (!selectedGroup) return false;
          await assignGroupRole(selectedGroup.id, values.roleId);
          message.success('角色已分配');
          setRoleOpen(false);
          await loadRoleSummary(selectedGroup.id);
          setActiveTab('roles');
          return true;
        }}
      >
        <ProFormSelect
          name="roleId"
          label="角色"
          options={roleOptions}
          rules={[{ required: true }]}
          fieldProps={{ showSearch: true, optionFilterProp: 'label' }}
        />
      </ModalForm>

      <Modal
        title="添加成员"
        open={addMemberOpen}
        width={980}
        destroyOnHidden
        onCancel={() => setAddMemberOpen(false)}
        okText="添加"
        okButtonProps={{ disabled: selectedCandidateIds.length === 0 }}
        onOk={async () => {
          if (!selectedGroup) return;
          await Promise.all(selectedCandidateIds.map((id) => addGroupMember(selectedGroup.id, String(id))));
          message.success('成员已添加');
          setAddMemberOpen(false);
          await loadMembers(selectedGroup.id);
          setActiveTab('members');
        }}
      >
        <div className="group-add-member-toolbar">
          <Input.Search
            allowClear
            prefix={<SearchOutlined />}
            placeholder="用户搜索"
            enterButton
            value={candidateKeyword}
            onChange={(event) => setCandidateKeyword(event.target.value)}
            onSearch={loadCandidates}
          />
          <Button icon={<ReloadOutlined />} onClick={() => loadCandidates()}>刷新</Button>
        </div>
        <Table<UserAccount>
          rowKey="id"
          loading={candidateLoading}
          columns={candidateColumns}
          dataSource={candidateUsers}
          pagination={false}
          rowSelection={{
            selectedRowKeys: selectedCandidateIds,
            onChange: setSelectedCandidateIds,
          }}
        />
      </Modal>
      </div>
    </PageContainer>
  );
}

