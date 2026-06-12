import { useEffect, useState } from 'react';
import {
  PageContainer,
  ProForm,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { Card, Col, Row, Tabs, message } from 'antd';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import type { AccessApplication, Permission, Role } from '@/types/api';
import { listApplications } from '@/services/applications';
import {
  createPermission,
  createPolicy,
  createResource,
  getCurrentEffectivePermission,
  getUserEffectivePermission,
  listRoles,
} from '@/services/authorization';

const resourceTypeOptions = [
  { label: '菜单', value: 'MENU' },
  { label: 'API', value: 'API' },
  { label: '数据', value: 'DATA' },
  { label: '报表', value: 'REPORT' },
];

const policyTypeOptions = [
  { label: 'ABAC', value: 'ABAC' },
  { label: '时间', value: 'TIME' },
  { label: 'IP', value: 'IP' },
  { label: '组合策略', value: 'COMPOSITE' },
];

function parseJson(value?: string) {
  if (!value?.trim()) return {};
  return JSON.parse(value);
}

export default function PermissionPage() {
  const [apps, setApps] = useState<AccessApplication[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [effectiveUserId, setEffectiveUserId] = useState<number>();

  useEffect(() => {
    Promise.all([listApplications().catch(() => []), listRoles().catch(() => []), getCurrentEffectivePermission().catch(() => undefined)])
      .then(([appData, roleData, effective]) => {
        setApps(appData);
        setRoles(roleData);
        setPermissions(effective?.permissions || []);
        setEffectiveUserId(effective?.userId);
      });
  }, []);

  const appOptions = apps.map((app) => ({ label: `${app.name}（${app.clientId}）`, value: app.id }));
  const roleOptions = roles.map((role) => ({ label: `${role.name}（${role.code}）`, value: role.id }));

  const columns: ProColumns<Permission>[] = [
    { title: '角色', dataIndex: 'roleCode' },
    { title: '客户端', dataIndex: 'clientId' },
    { title: '资源', dataIndex: 'resourceCode' },
    { title: '范围', dataIndex: 'scope' },
    { title: '策略 ID', dataIndex: 'policyId', renderText: (value) => value || '-' },
    { title: '效果', dataIndex: 'effect', render: (_, record) => <StatusTag value={record.effect} /> },
  ];

  return (
    <PageContainer
      className="uc-page-container"
      title="资源权限"
      subTitle="维护资源、策略和角色权限，并查看用户最终权限"
    >
      <div className="uc-page">

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12} lg={6}><StatCard label="接入应用" value={apps.length} tone="blue" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard label="可选角色" value={roles.length} tone="purple" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard label="当前权限" value={permissions.length} tone="green" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard label="当前用户" value={effectiveUserId || '-'} /></Col>
      </Row>

      <Card className="uc-card">
        <Tabs
          items={[
            {
              key: 'effective',
              label: '有效权限',
              children: (
                <>
                  <ProForm
                    layout="inline"
                    submitter={{ searchConfig: { submitText: '查询' }, resetButtonProps: false }}
                    onFinish={async (values) => {
                      const result = values.userId
                        ? await getUserEffectivePermission(values.userId)
                        : await getCurrentEffectivePermission();
                      setEffectiveUserId(result.userId);
                      setPermissions(result.permissions);
                      return true;
                    }}
                    style={{ marginBottom: 16 }}
                  >
                    <ProFormDigit name="userId" label="用户 ID" min={1} fieldProps={{ precision: 0 }} />
                  </ProForm>
                  <ProTable<Permission>
                    rowKey="id"
                    columns={columns}
                    dataSource={permissions}
                    search={false}
                    options={false}
                    pagination={{ pageSize: 10 }}
                  />
                </>
              ),
            },
            {
              key: 'resource',
              label: '创建资源',
              children: (
                <ProForm
                  grid
                  onFinish={async (values) => {
                    await createResource({
                      applicationId: values.applicationId,
                      resourceCode: values.resourceCode,
                      resourceType: values.resourceType,
                      name: values.name,
                      parentId: values.parentId,
                      attributes: parseJson(values.attributes),
                    });
                    message.success('资源已创建');
                    return true;
                  }}
                >
                  <ProFormSelect colProps={{ span: 12 }} name="applicationId" label="所属应用" options={appOptions} rules={[{ required: true }]} />
                  <ProFormSelect colProps={{ span: 12 }} name="resourceType" label="资源类型" options={resourceTypeOptions} initialValue="API" />
                  <ProFormText colProps={{ span: 12 }} name="resourceCode" label="资源编码" rules={[{ required: true }]} />
                  <ProFormText colProps={{ span: 12 }} name="name" label="资源名称" rules={[{ required: true }]} />
                  <ProFormDigit colProps={{ span: 12 }} name="parentId" label="父级资源 ID" min={1} fieldProps={{ precision: 0 }} />
                  <ProFormTextArea colProps={{ span: 24 }} name="attributes" label="资源属性 JSON" />
                </ProForm>
              ),
            },
            {
              key: 'policy',
              label: '创建策略',
              children: (
                <ProForm
                  grid
                  onFinish={async (values) => {
                    await createPolicy({
                      applicationId: values.applicationId,
                      code: values.code,
                      name: values.name,
                      policyType: values.policyType,
                      rule: parseJson(values.rule),
                    });
                    message.success('策略已创建');
                    return true;
                  }}
                >
                  <ProFormSelect colProps={{ span: 12 }} name="applicationId" label="所属应用" options={appOptions} rules={[{ required: true }]} />
                  <ProFormSelect colProps={{ span: 12 }} name="policyType" label="策略类型" options={policyTypeOptions} initialValue="ABAC" />
                  <ProFormText colProps={{ span: 12 }} name="code" label="策略编码" rules={[{ required: true }]} />
                  <ProFormText colProps={{ span: 12 }} name="name" label="策略名称" rules={[{ required: true }]} />
                  <ProFormTextArea colProps={{ span: 24 }} name="rule" label="规则 JSON" />
                </ProForm>
              ),
            },
            {
              key: 'permission',
              label: '创建授权',
              children: (
                <ProForm
                  grid
                  onFinish={async (values) => {
                    await createPermission({
                      roleId: values.roleId,
                      resourceId: values.resourceId,
                      scope: values.scope,
                      policyId: values.policyId,
                      effect: values.effect,
                    });
                    message.success('权限已创建');
                    return true;
                  }}
                >
                  <ProFormSelect colProps={{ span: 12 }} name="roleId" label="角色" options={roleOptions} rules={[{ required: true }]} />
                  <ProFormDigit colProps={{ span: 12 }} name="resourceId" label="资源 ID" min={1} fieldProps={{ precision: 0 }} rules={[{ required: true }]} />
                  <ProFormText colProps={{ span: 12 }} name="scope" label="权限范围" placeholder="read/write/manage" rules={[{ required: true }]} />
                  <ProFormDigit colProps={{ span: 12 }} name="policyId" label="策略 ID" min={1} fieldProps={{ precision: 0 }} />
                  <ProFormSelect
                    colProps={{ span: 12 }}
                    name="effect"
                    label="授权效果"
                    initialValue="ALLOW"
                    options={[
                      { label: '允许', value: 'ALLOW' },
                      { label: '拒绝', value: 'DENY' },
                    ]}
                  />
                </ProForm>
              ),
            },
          ]}
        />
      </Card>
      </div>
    </PageContainer>
  );
}
