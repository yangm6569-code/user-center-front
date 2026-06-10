import { history, RequestConfig, RunTimeLayoutConfig } from '@umijs/max';
import { Avatar, Dropdown, message, Space } from 'antd';
import {
  LogoutOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { CurrentUser } from '@/types/api';
import { clearLoginToken, getAccessToken } from '@/services/token';
import { currentUser, logout } from '@/modules/auth/service';

const loginPath = '/login';

export async function getInitialState(): Promise<{
  currentUser?: CurrentUser;
  fetchUserInfo: () => Promise<CurrentUser | undefined>;
}> {
  const fetchUserInfo = async () => {
    if (!getAccessToken()) {
      return undefined;
    }
    try {
      return await currentUser();
    } catch {
      clearLoginToken();
      return undefined;
    }
  };

  if (history.location.pathname !== loginPath) {
    const user = await fetchUserInfo();
    return { currentUser: user, fetchUserInfo };
  }

  return { fetchUserInfo };
}

export const request: RequestConfig = {
  timeout: 15000,
  requestInterceptors: [
    (url, options) => {
      const token = getAccessToken();
      const headers = {
        ...(options.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      return { url, options: { ...options, headers } };
    },
  ],
  responseInterceptors: [
    async (response) => {
      if (response.status === 401 || response.status === 403) {
        if (history.location.pathname !== loginPath) {
          clearLoginToken();
          history.push(loginPath);
        }
      }
      return response;
    },
  ],
  errorConfig: {
    errorHandler(error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        message.warning('登录已失效或权限不足');
        return;
      }
      message.error(error?.message || '请求失败');
    },
  },
};

export const layout: RunTimeLayoutConfig = ({ initialState }) => ({
  title: '用户中台',
  logo: <SafetyCertificateOutlined style={{ color: '#7c3aed', fontSize: 22 }} />,
  menu: {
    locale: false,
  },
  layout: 'mix',
  splitMenus: false,
  fixedHeader: true,
  fixSiderbar: true,
  siderWidth: 248,
  contentStyle: {
    padding: 0,
    background: '#f6f7fb',
  },
  token: {
    header: {
      colorBgHeader: '#ffffff',
      colorHeaderTitle: '#111827',
      colorTextMenu: '#4b5563',
      colorTextMenuSelected: '#7c3aed',
      colorBgMenuItemSelected: '#f3e8ff',
      heightLayoutHeader: 56,
    },
    sider: {
      colorMenuBackground: '#ffffff',
      colorTextMenu: '#4b5563',
      colorTextMenuSelected: '#7c3aed',
      colorBgMenuItemSelected: '#f3e8ff',
    },
  },
  onPageChange: () => {
    if (!initialState?.currentUser && !getAccessToken() && history.location.pathname !== loginPath) {
      history.push(loginPath);
    }
  },
  avatarProps: {
    src: undefined,
    title: initialState?.currentUser?.user.displayName || '未登录',
    render: (_, dom) => (
      <Dropdown
        menu={{
          items: [
            {
              key: 'settings',
              icon: <SettingOutlined />,
              label: '账号设置',
            },
            {
              type: 'divider',
            },
            {
              key: 'logout',
              icon: <LogoutOutlined />,
              label: '退出登录',
              onClick: async () => {
                await logout().catch(() => undefined);
                clearLoginToken();
                history.push(loginPath);
              },
            },
          ],
        }}
      >
        <Space className="uc-avatar-entry">
          <Avatar size={28} icon={<UserOutlined />} />
          {dom}
        </Space>
      </Dropdown>
    ),
  },
});
