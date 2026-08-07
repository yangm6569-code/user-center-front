import { history, useModel } from 'umi';
import { LockOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, PageContainer, ProFormText } from '@ant-design/pro-components';
import { Button, Card, message } from 'antd';
import { loginByPassword } from '@/services/auth';

const CONSOLE_CLIENT_ID = 'user-center-console';

function getSsoReturnTo() {
  const hashQuery = window.location.hash.includes('?')
    ? window.location.hash.slice(window.location.hash.indexOf('?') + 1)
    : '';
  const searchParams = new URLSearchParams(hashQuery || window.location.search);
  return searchParams.get('return_to');
}

function resolveLoginClientId(returnTo: string | null) {
  if (!returnTo) {
    return CONSOLE_CLIENT_ID;
  }
  try {
    return new URL(returnTo, window.location.origin).searchParams.get('client_id') || CONSOLE_CLIENT_ID;
  } catch {
    return CONSOLE_CLIENT_ID;
  }
}

function redirectToSsoReturnTo(returnTo: string) {
  window.location.href = new URL(returnTo, window.location.origin).toString();
}

export default function LoginPage() {
  const { setInitialState } = useModel('@@initialState');
  const ssoReturnTo = getSsoReturnTo();
  const loginClientId = resolveLoginClientId(ssoReturnTo);

  return (
    <PageContainer className="uc-page-container login-page-container" title={false}>
      <div className="login-shell">
      <div className="login-visual" aria-hidden="true">
        <div className="login-visual-platform">
          <SafetyCertificateOutlined />
        </div>
        <span className="login-cube login-cube-one" />
        <span className="login-cube login-cube-two" />
        <span className="login-cube login-cube-three" />
      </div>
      <Card className="login-card" variant="borderless">
        <LoginForm
          logo={<span className="login-logo"><SafetyCertificateOutlined /></span>}
          title="用户中台"
          subTitle="统一账号、角色权限、应用接入和审计管理"
          submitter={{
            searchConfig: {
              submitText: '登录',
            },
            render: () => (
              <Button key="submit" type="primary" htmlType="submit" block size="large">
                登录
              </Button>
            ),
          }}
          initialValues={{
            username: 'admin',
          }}
          onFinish={async (values) => {
            const token = await loginByPassword({
              username: values.username,
              password: values.password,
              clientId: loginClientId,
            });
            message.success('登录成功');
            if (ssoReturnTo) {
              redirectToSsoReturnTo(ssoReturnTo);
              return true;
            }
            await setInitialState({
              currentUser: {
                user: token.user,
                roles: token.roles,
                permissions: token.permissions,
              },
              fetchUserInfo: async () => ({
                user: token.user,
                roles: token.roles,
                permissions: token.permissions,
              }),
            });
            history.replace('/dashboard');
            return true;
          }}
        >
          <ProFormText
            name="username"
            fieldProps={{
              size: 'large',
              prefix: <UserOutlined />,
            }}
            placeholder="账号"
            rules={[{ required: true, message: '请输入账号' }]}
          />
          <ProFormText.Password
            name="password"
            fieldProps={{
              size: 'large',
              prefix: <LockOutlined />,
            }}
            placeholder="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          />
        </LoginForm>
      </Card>
      </div>
    </PageContainer>
  );
}
