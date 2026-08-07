import { useEffect, useState } from 'react';
import { history, useParams } from 'umi';
import {
  PageContainer,
  ModalForm,
  ProFormDigit,
  ProFormList,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-components';
import {
  Button,
  Card,
  Descriptions,
  Empty,
  Alert,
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
import type { AccessApplication, RotatedSecret, SystemDomain } from '@/types/api';
import {
  getApplication,
  rotateApplicationSecret,
  updateApplication,
} from '@/services/applications';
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

const DEFAULT_OIDC_ISSUER = 'http://127.0.0.1:8081';
const OIDC_SCOPES = 'openid profile email';
const oidcScopeOptions = [
  { label: '身份标识 openid', value: 'openid' },
  { label: '基础资料 profile', value: 'profile' },
  { label: '邮箱 email', value: 'email' },
  { label: '手机号 phone', value: 'phone' },
  { label: '刷新令牌 offline_access', value: 'offline_access' },
];
const responseTypeOptions = [
  { label: '授权码模式 code', value: 'code' },
];
const grantTypeOptions = [
  { label: '授权码授权 authorization_code', value: 'authorization_code' },
  { label: '刷新令牌续期 refresh_token', value: 'refresh_token' },
];

function requiresClientSecret(appType?: string) {
  return ['SERVICE', 'THIRD_PARTY', 'CONFIDENTIAL'].includes((appType || '').toUpperCase());
}

function getOidcIssuer() {
  return (process.env.UMI_APP_UC_OIDC_ISSUER || DEFAULT_OIDC_ISSUER).replace(/\/$/, '');
}

function trimTrailingSlash(value?: string) {
  return value?.trim().replace(/\/$/, '');
}

function resolveOidcConfig(app?: AccessApplication) {
  const issuer = trimTrailingSlash(app?.oidcConfig?.issuer) || getOidcIssuer();
  return {
    issuer,
    discoveryUrl: trimTrailingSlash(app?.oidcConfig?.discoveryUrl) || `${issuer}/.well-known/openid-configuration`,
    authorizeUrl: trimTrailingSlash(app?.oidcConfig?.authorizeUrl) || `${issuer}/oauth/authorize`,
    tokenUrl: trimTrailingSlash(app?.oidcConfig?.tokenUrl) || `${issuer}/oauth/token`,
    userInfoUrl: trimTrailingSlash(app?.oidcConfig?.userInfoUrl) || `${issuer}/oauth/userinfo`,
    jwksUrl: trimTrailingSlash(app?.oidcConfig?.jwksUrl) || `${issuer}/oauth/jwks`,
    scope: app?.oidcConfig?.scope || OIDC_SCOPES,
    responseType: app?.oidcConfig?.responseType || 'code',
    grantType: app?.oidcConfig?.grantType || 'authorization_code',
  };
}

function scopeToArray(value?: string) {
  return (value || OIDC_SCOPES).split(/\s+/).map((item) => item.trim()).filter(Boolean);
}

function buildThirdPartyOidcConfig(app?: AccessApplication) {
  const config = resolveOidcConfig(app);
  return [
    `Issuer: ${config.issuer}`,
    `Discovery: ${config.discoveryUrl}`,
    `Client ID: ${app?.clientId || ''}`,
    'Client Secret: 使用新建应用或轮换密钥时弹窗展示的一次性密钥',
    `Authorize URL: ${config.authorizeUrl}`,
    `Token URL: ${config.tokenUrl}`,
    `UserInfo URL: ${config.userInfoUrl}`,
    `JWKS URL: ${config.jwksUrl}`,
    `Scope: ${config.scope}`,
    `Response Type: ${config.responseType}`,
    `Grant Type: ${config.grantType}`,
    `Redirect URI: ${(app?.redirectUris || []).join(', ')}`,
  ].join('\n');
}

function CopyableValue({ value }: { value: string }) {
  return (
    <Typography.Paragraph copyable={{ text: value }} style={{ marginBottom: 0 }}>
      <Typography.Text code>{value}</Typography.Text>
    </Typography.Paragraph>
  );
}

function OidcConfigPanel({ app, onEdit }: { app?: AccessApplication; onEdit: () => void }) {
  const config = resolveOidcConfig(app);
  const rows = [
    { label: 'Issuer', value: config.issuer },
    { label: 'Discovery', value: config.discoveryUrl },
    { label: 'Authorize URL', value: config.authorizeUrl },
    { label: 'Token URL', value: config.tokenUrl },
    { label: 'UserInfo URL', value: config.userInfoUrl },
    { label: 'JWKS URL', value: config.jwksUrl },
    { label: 'Scope', value: config.scope },
    { label: 'Response Type', value: config.responseType },
    { label: 'Grant Type', value: config.grantType },
  ];

  return (
    <Card
      className="uc-card"
      title="OIDC 协议配置"
      extra={(
        <Space>
          <Button onClick={onEdit}>编辑配置</Button>
          <Button
            onClick={async () => {
              await navigator.clipboard.writeText(buildThirdPartyOidcConfig(app));
              message.success('第三方 OIDC 配置已复制');
            }}
          >
            一键复制第三方配置
          </Button>
        </Space>
      )}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          message="第三方网站使用这些地址接入用户中台登录。Issuer 通常要和后端 user-center.security.issuer 保持一致；Docker 等特殊联调场景可以单独覆盖 Token/UserInfo/JWKS 地址。"
        />
        <Descriptions column={1} bordered size="middle">
          <Descriptions.Item label="Client ID">
            <CopyableValue value={app?.clientId || '-'} />
          </Descriptions.Item>
          <Descriptions.Item label="Client Secret">
            使用新建应用或轮换密钥时弹窗展示的一次性密钥
          </Descriptions.Item>
          {rows.map((item) => (
            <Descriptions.Item key={item.label} label={item.label}>
              <CopyableValue value={item.value} />
            </Descriptions.Item>
          ))}
          <Descriptions.Item label="Redirect URI 白名单">
            <Space wrap>
              {(app?.redirectUris || []).map((uri) => <Tag key={uri}>{uri}</Tag>)}
              {!app?.redirectUris.length && '请先在应用设置里添加第三方网站的回调地址'}
            </Space>
          </Descriptions.Item>
        </Descriptions>
        <Alert
          type="warning"
          showIcon
          message="client_secret 明文只在新建应用或轮换密钥时展示一次；token endpoint 会校验服务端应用提交的 client_secret。"
        />
      </Space>
    </Card>
  );
}

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const appId = params.id || '';
  const [app, setApp] = useState<AccessApplication>();
  const [domains, setDomains] = useState<SystemDomain[]>([]);
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [oidcEditOpen, setOidcEditOpen] = useState(false);
  const [secret, setSecret] = useState<RotatedSecret>();

  const load = async () => {
    if (!appId) return;
    setLoading(true);
    try {
      const [appData, domainData] = await Promise.all([
        getApplication(appId),
        listSystemDomains().catch(() => []),
      ]);
      setApp(appData);
      setDomains(domainData);
    } finally {
      setLoading(false);
    }
  };

  const handleRotateSecret = () => {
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
            label: '基础信息',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card className="uc-card" title="基础信息">
                  <Descriptions column={2} bordered size="middle">
                    <Descriptions.Item label="名称">{app?.name || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Client ID">{app?.clientId || '-'}</Descriptions.Item>
                    <Descriptions.Item label="类型">
                      {appTypeOptions.find((item) => item.value === app?.appType)?.label || app?.appType || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="状态">
                      {app && <StatusTag value={app.status} />}
                    </Descriptions.Item>
                    <Descriptions.Item label="所属系统域">
                      {domains.find((domain) => domain.code === app?.domainId || domain.id === app?.domainId)?.name || app?.domainId || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="归属部门">{app?.ownerDept || '-'}</Descriptions.Item>
                  </Descriptions>
                </Card>
              </Space>
            ),
          },
          {
            key: 'login',
            label: '登录接入',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card className="uc-card" title="回调地址">
                  <Descriptions column={1} bordered size="middle">
                    <Descriptions.Item label="回调地址白名单">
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
                <OidcConfigPanel app={app} onEdit={() => setOidcEditOpen(true)} />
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
            label: '安全',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card
                  className="uc-card"
                  title="密钥与 Token"
                  extra={(
                    <Button icon={<KeyOutlined />} onClick={handleRotateSecret}>
                      轮换密钥
                    </Button>
                  )}
                >
                  <Descriptions column={2} bordered size="middle">
                    <Descriptions.Item label="应用启用">
                      <Switch checked={app?.status === 'ACTIVE'} disabled />
                    </Descriptions.Item>
                    <Descriptions.Item label="密钥版本">v{app?.secretVersion || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Access Token TTL">
                      {app?.accessTokenTtlSeconds || '-'} 秒
                    </Descriptions.Item>
                    <Descriptions.Item label="Refresh Token TTL">
                      {app?.refreshTokenTtlSeconds || '-'} 秒
                    </Descriptions.Item>
                    <Descriptions.Item label="是否校验 client secret">
                      {requiresClientSecret(app?.appType) ? (
                        <Tag color="success">Token endpoint 已校验</Tag>
                      ) : (
                        <Tag color="blue">公开客户端无需 secret</Tag>
                      )}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Space>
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
          domainId: app?.domainId,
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
            domainId: values.domainId,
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
        <ProFormSelect
          name="domainId"
          label="所属系统域"
          options={domains.map((domain) => ({ label: `${domain.name} (${domain.code})`, value: domain.code }))}
          rules={[{ required: true }]}
          showSearch
          fieldProps={{ optionFilterProp: 'label' }}
        />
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

      <ModalForm
        title="编辑 OIDC 协议配置"
        open={oidcEditOpen}
        modalProps={{ destroyOnClose: true, onCancel: () => setOidcEditOpen(false) }}
        initialValues={{
          ...resolveOidcConfig(app),
          scope: scopeToArray(resolveOidcConfig(app).scope),
        }}
        onFinish={async (values) => {
          if (!app) return false;
          await updateApplication({
            id: app.id,
            oidcConfig: {
              issuer: values.issuer,
              discoveryUrl: values.discoveryUrl,
              authorizeUrl: values.authorizeUrl,
              tokenUrl: values.tokenUrl,
              userInfoUrl: values.userInfoUrl,
              jwksUrl: values.jwksUrl,
              scope: Array.isArray(values.scope) ? values.scope.join(' ') : values.scope,
              responseType: values.responseType,
              grantType: values.grantType,
            },
          });
          message.success('OIDC 配置已更新');
          setOidcEditOpen(false);
          load();
          return true;
        }}
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="只改 Issuer 时，其他地址会按 Issuer 自动生成。需要浏览器地址和服务端回调地址不同时，再单独填写下面的 URL。"
        />
        <ProFormText
          name="issuer"
          label="Issuer"
          placeholder="http://127.0.0.1:8081"
          rules={[{ required: true, message: '请输入 Issuer' }, { validator: validateHttpUrl }]}
        />
        <ProFormText name="discoveryUrl" label="Discovery URL" rules={[{ validator: validateHttpUrl }]} />
        <ProFormText name="authorizeUrl" label="Authorize URL" rules={[{ validator: validateHttpUrl }]} />
        <ProFormText name="tokenUrl" label="Token URL" rules={[{ validator: validateHttpUrl }]} />
        <ProFormText name="userInfoUrl" label="UserInfo URL" rules={[{ validator: validateHttpUrl }]} />
        <ProFormText name="jwksUrl" label="JWKS URL" rules={[{ validator: validateHttpUrl }]} />
        <ProFormSelect
          name="scope"
          label="Scope"
          options={oidcScopeOptions}
          rules={[{ required: true, message: '请选择 Scope' }]}
          fieldProps={{ mode: 'multiple', tokenSeparators: [' '] }}
        />
        <ProFormSelect
          name="responseType"
          label="Response Type"
          options={responseTypeOptions}
          rules={[{ required: true, message: '请选择 Response Type' }]}
        />
        <ProFormSelect
          name="grantType"
          label="Grant Type"
          options={grantTypeOptions}
          rules={[{ required: true, message: '请选择 Grant Type' }]}
        />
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
