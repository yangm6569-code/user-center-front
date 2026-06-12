import { useEffect, useState } from 'react';
import { history } from 'umi';
import { ModalForm, PageContainer, ProFormDigit, ProFormSelect, ProFormText, ProTable } from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { Button, Card, Col, Modal, Row, Space, Tag, Typography, message } from 'antd';
import { FileSearchOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import type { AccessApplication, RotatedSecret } from '@/types/api';
import { createApplication, listApplications, rotateApplicationSecret } from '@/services/applications';

const appTypeOptions = [
  { label: 'Web', value: 'WEB' },
  { label: '移动端', value: 'MOBILE' },
  { label: '服务账号', value: 'SERVICE' },
  { label: '第三方', value: 'THIRD_PARTY' },
];

function splitLines(value?: string) {
  return value?.split(/\n|,/).map((item) => item.trim()).filter(Boolean) || [];
}

export default function ApplicationListPage() {
  const [apps, setApps] = useState<AccessApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [secret, setSecret] = useState<RotatedSecret>();

  const load = async () => {
    setLoading(true);
    try {
      setApps(await listApplications());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const columns: ProColumns<AccessApplication>[] = [
    {
      title: '应用',
      dataIndex: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Button
            className="uc-text-button"
            type="link"
            onClick={() => history.push(`/applications/${record.id}`)}
          >
            {record.name}
          </Button>
          <Typography.Text type="secondary">{record.clientId}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'appType',
      width: 110,
      renderText: (value) => appTypeOptions.find((item) => item.value === value)?.label || value,
    },
    { title: '归属部门', dataIndex: 'ownerDept', width: 130, renderText: (value) => value || '-' },
    { title: '状态', dataIndex: 'status', width: 100, render: (_, record) => <StatusTag value={record.status} /> },
    { title: '密钥版本', dataIndex: 'secretVersion', width: 110, renderText: (value) => `v${value}` },
    {
      title: 'Scope',
      dataIndex: 'allowedScopes',
      render: (_, record) => (
        <Space wrap>
          {record.allowedScopes.map((scope) => <Tag key={scope}>{scope}</Tag>)}
        </Space>
      ),
    },
    {
      title: 'Token TTL',
      search: false,
      width: 180,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <span>Access: {record.accessTokenTtlSeconds}s</span>
          <span style={{ color: '#6b7280' }}>Refresh: {record.refreshTokenTtlSeconds}s</span>
        </Space>
      ),
    },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) => [
        <Button
          key="detail"
          type="link"
          icon={<FileSearchOutlined />}
          onClick={() => history.push(`/applications/${record.id}`)}
        >
          详情
        </Button>,
        <Button
          key="rotate"
          type="link"
          icon={<KeyOutlined />}
          onClick={() => {
            Modal.confirm({
              title: `轮换 ${record.name} 的密钥`,
              content: '新密钥明文只会在本次响应中返回一次。',
              onOk: async () => {
                const rotated = await rotateApplicationSecret(record.id);
                setSecret(rotated);
                message.success('密钥已轮换');
                load();
              },
            });
          }}
        >
          轮换密钥
        </Button>,
      ],
    },
  ];

  return (
    <PageContainer
      className="uc-page-container"
      title="应用接入"
      subTitle="维护接入应用、客户端标识、回调地址和密钥生命周期"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>新建应用</Button>}
    >
      <div className="uc-page">

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12} lg={6}><StatCard label="接入应用" value={apps.length} tone="purple" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard label="启用应用" value={apps.filter((item) => item.status === 'ACTIVE').length} tone="green" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard label="Web 应用" value={apps.filter((item) => item.appType === 'WEB').length} tone="blue" /></Col>
        <Col xs={24} sm={12} lg={6}><StatCard label="密钥轮换" value="一次可见" tone="orange" /></Col>
      </Row>

      <Card className="uc-card uc-compact-table" styles={{ body: { padding: 0 } }}>
        <ProTable<AccessApplication>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={apps}
          search={false}
          options={false}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <ModalForm
        title="新建接入应用"
        open={createOpen}
        modalProps={{ destroyOnClose: true, onCancel: () => setCreateOpen(false) }}
        onFinish={async (values) => {
          await createApplication({
            clientId: values.clientId,
            name: values.name,
            appType: values.appType,
            ownerDept: values.ownerDept,
            redirectUris: splitLines(values.redirectUris),
            logoutUris: splitLines(values.logoutUris),
            allowedScopes: splitLines(values.allowedScopes),
            accessTokenTtlSeconds: values.accessTokenTtlSeconds || 900,
            refreshTokenTtlSeconds: values.refreshTokenTtlSeconds || 604800,
          });
          message.success('应用已创建');
          setCreateOpen(false);
          load();
          return true;
        }}
      >
        <ProFormText name="clientId" label="Client ID" rules={[{ required: true }]} />
        <ProFormText name="name" label="应用名称" rules={[{ required: true }]} />
        <ProFormSelect name="appType" label="应用类型" initialValue="WEB" options={appTypeOptions} />
        <ProFormText name="ownerDept" label="归属部门" />
        <ProFormText name="redirectUris" label="回调地址" placeholder="多项用换行或逗号分隔" />
        <ProFormText name="logoutUris" label="退出回调" placeholder="多项用换行或逗号分隔" />
        <ProFormText name="allowedScopes" label="允许 Scope" placeholder="profile,user-center" />
        <ProFormDigit name="accessTokenTtlSeconds" label="Access Token TTL" initialValue={900} min={60} fieldProps={{ precision: 0 }} />
        <ProFormDigit name="refreshTokenTtlSeconds" label="Refresh Token TTL" initialValue={604800} min={600} fieldProps={{ precision: 0 }} />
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
    </PageContainer>
  );
}
