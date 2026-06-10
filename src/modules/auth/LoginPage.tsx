import { history, useModel } from '@umijs/max';
import { LockOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, ProFormText } from '@ant-design/pro-components';
import { Alert, Button, Card, Typography, message } from 'antd';
import { loginByPassword } from './service';

const CONSOLE_CLIENT_ID = 'user-center-console';

export default function LoginPage() {
  const { setInitialState } = useModel('@@initialState');

  return (
    <div className="login-shell">
      <Card className="login-card" bordered={false}>
        <LoginForm
          logo={<SafetyCertificateOutlined style={{ color: '#7c3aed', fontSize: 34 }} />}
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
              clientId: CONSOLE_CLIENT_ID,
            });
            message.success('登录成功');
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
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 18 }}
            message={
              <Typography.Text>
                默认管理员：<Typography.Text code>admin / Admin@123456</Typography.Text>
              </Typography.Text>
            }
          />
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
  );
}
