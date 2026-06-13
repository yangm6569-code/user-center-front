import { useEffect, useState } from 'react';
import { history, useParams } from 'umi';
import {
  PageContainer,
  ModalForm,
  ProFormDigit,
  ProFormList,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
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
  ReloadOutlined,
} from '@ant-design/icons';
import StatusTag from '@/components/StatusTag';
import type { AccessApplication, RotatedSecret } from '@/types/api';
import {
  getApplication,
  rotateApplicationSecret,
  updateApplication,
} from '@/services/applications';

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

function toUriItems(values?: string[]) {
  return (values || []).map((value) => ({ value }));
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

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const appId = params.id || '';
  const [app, setApp] = useState<AccessApplication>();
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [secret, setSecret] = useState<RotatedSecret>();

  const load = async () => {
    if (!appId) return;
    setLoading(true);
    try {
      const appData = await getApplication(appId);
      setApp(appData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [appId]);

  if (!loading && !app) {
    return (
      <PageContainer
        className="uc-page-container"
        title="应用详情"
        subTitle="当前应用不存在或已被删除"
      >
        <div className="uc-page">
        <Button icon={<ArrowLeftOutlined />} onClick={() => history.push('/applications')}>
          返回应用列表
        </Button>
        <div className="group-empty-panel">
          <Empty description="应用不存在" />
        </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      className="uc-page-container"
      title={app?.name || '应用详情'}
      subTitle={app?.clientId || '-'}
      extra={(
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
      )}
    >
      <div className="app-detail-page">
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
          redirectUris: toUriItems(app?.redirectUris),
          logoutUris: toUriItems(app?.logoutUris),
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
            redirectUris: normalizeUriList(values.redirectUris),
            logoutUris: normalizeUriList(values.logoutUris),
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
        <ProFormDigit name="accessTokenTtlSeconds" label="Access Token TTL" min={60} fieldProps={{ precision: 0 }} />
        <ProFormDigit name="refreshTokenTtlSeconds" label="Refresh Token TTL" min={600} fieldProps={{ precision: 0 }} />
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
