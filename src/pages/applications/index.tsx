import { useEffect, useState } from 'react';
import { history } from 'umi';
import { ModalForm, PageContainer, ProFormDigit, ProFormList, ProFormSelect, ProFormText, ProTable } from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { Button, Card, Col, Modal, Row, Space, Tooltip, Typography, message } from 'antd';
import { DeleteOutlined, FileSearchOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import type { AccessApplication, RotatedSecret, SystemDomain } from '@/types/api';
import { createApplication, deleteApplication, listApplications, rotateApplicationSecret } from '@/services/applications';
import { listSystemDomains } from '@/services/systemDomains';

const appTypeOptions = [
  { label: 'Web', value: 'WEB' },
  { label: '移动端', value: 'MOBILE' },
  { label: '服务账号', value: 'SERVICE' },
  { label: '第三方', value: 'THIRD_PARTY' },
];

type UriFormItem = string | { value?: string };

function normalizeUriList(value?: string | UriFormItem[]) {
  const items = Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item : item?.value))
    : value?.split(/\n|,/);
  return Array.from(new Set((items || []).map((item) => item?.trim()).filter(Boolean))) as string[];
}

async function validateHttpUrl(_: unknown, value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error();
    }
  } catch {
    throw new Error('请输入 http 或 https 开头的完整地址');
  }
}

export default function ApplicationListPage() {
  const [apps, setApps] = useState<AccessApplication[]>([]);
  const [domains, setDomains] = useState<SystemDomain[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [secret, setSecret] = useState<RotatedSecret>();

  const load = async () => {
    setLoading(true);
    try {
      const [appData, domainData] = await Promise.all([
        listApplications(),
        listSystemDomains().catch(() => []),
      ]);
      setApps(appData);
      setDomains(domainData);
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
    {
      title: '系统域',
      dataIndex: 'domainId',
      width: 130,
      renderText: (value) => domains.find((domain) => domain.code === value || domain.id === value)?.name || value || '-',
    },
    { title: '归属部门', dataIndex: 'ownerDept', width: 130, renderText: (value) => value || '-' },
    { title: '状态', dataIndex: 'status', width: 100, render: (_, record) => <StatusTag value={record.status} /> },
    { title: '密钥版本', dataIndex: 'secretVersion', width: 110, renderText: (value) => `v${value}` },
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
        <Tooltip key="delete" title={'\u5220\u9664'}>
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            aria-label={'\u5220\u9664'}
            onClick={() => {
              Modal.confirm({
                title: `${'\u786e\u8ba4\u5220\u9664\u5e94\u7528'} ${record.name}`,
                content: '\u5220\u9664\u540e\u8be5\u63a5\u5165\u5e94\u7528\u5c06\u4e0d\u518d\u53ef\u7528\uff0c\u56de\u8c03\u767d\u540d\u5355\u548c\u767b\u5f55\u63a5\u5165\u914d\u7f6e\u4e5f\u4f1a\u5931\u6548\u3002',
                okText: '\u5220\u9664',
                cancelText: '\u53d6\u6d88',
                okButtonProps: { danger: true },
                onOk: async () => {
                  await deleteApplication(record.id);
                  message.success('\u5e94\u7528\u5df2\u5220\u9664');
                  await load();
                },
              });
            }}
          />
        </Tooltip>,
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
            domainId: values.domainId,
            clientId: values.clientId,
            name: values.name,
            appType: values.appType,
            ownerDept: values.ownerDept,
            redirectUris: normalizeUriList(values.redirectUris),
            logoutUris: normalizeUriList(values.logoutUris),
            accessTokenTtlSeconds: values.accessTokenTtlSeconds || 900,
            refreshTokenTtlSeconds: values.refreshTokenTtlSeconds || 604800,
          });
          message.success('应用已创建');
          setCreateOpen(false);
          load();
          return true;
        }}
      >
        <ProFormSelect
          name="domainId"
          label="所属系统域"
          initialValue={domains.find((domain) => domain.code === 'mes')?.code || domains[0]?.code}
          options={domains.map((domain) => ({ label: `${domain.name} (${domain.code})`, value: domain.code }))}
          rules={[{ required: true }]}
          showSearch
          optionFilterProp="label"
        />
        <ProFormText name="clientId" label="Client ID" rules={[{ required: true }]} />
        <ProFormText name="name" label="应用名称" rules={[{ required: true }]} />
        <ProFormSelect name="appType" label="应用类型" initialValue="WEB" options={appTypeOptions} />
        <ProFormText name="ownerDept" label="归属部门" />
        <ProFormList
          name="redirectUris"
          label="回调地址"
          creatorButtonProps={{ creatorButtonText: '添加回调地址' }}
          copyIconProps={false}
          min={0}
        >
          <ProFormText
            name="value"
            placeholder="http://localhost:8000/sso/callback"
            rules={[{ required: true, message: '请输入回调地址' }, { validator: validateHttpUrl }]}
          />
        </ProFormList>
        <ProFormList
          name="logoutUris"
          label="退出回调"
          creatorButtonProps={{ creatorButtonText: '添加退出回调' }}
          copyIconProps={false}
          min={0}
        >
          <ProFormText
            name="value"
            placeholder="http://localhost:8000/logout/callback"
            rules={[{ validator: validateHttpUrl }]}
          />
        </ProFormList>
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
