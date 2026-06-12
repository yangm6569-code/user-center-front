import { history, RequestConfig, RunTimeLayoutConfig } from 'umi';
import { Avatar, Badge, Dropdown, message, Space, Tooltip } from 'antd';
import {
  BellOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { CurrentUser } from '@/types/api';
import { clearLoginToken, getAccessToken } from '@/utils/token';
import { currentUser, logout } from '@/services/auth';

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
  logo: (
    <span className="uc-brand-mark">
      <SafetyCertificateOutlined />
    </span>
  ),
  menu: {
    locale: false,
  },
  layout: 'side',
  splitMenus: false,
  fixedHeader: true,
  fixSiderbar: true,
  siderWidth: 220,
  contentStyle: {
    padding: 0,
    background: '#f5f7fa',
  },
  className: 'uc-pro-layout',
  token: {
    header: {
      colorBgHeader: '#ffffff',
      colorHeaderTitle: '#0b1b44',
      colorTextMenu: '#5f6f8f',
      colorTextMenuSelected: '#1677ff',
      colorBgMenuItemSelected: '#eef5ff',
      heightLayoutHeader: 64,
    },
    sider: {
      colorMenuBackground: '#ffffff',
      colorTextMenu: '#0b1b44',
      colorTextMenuSelected: '#1677ff',
      colorBgMenuItemSelected: '#eef5ff',
    },
  },
  actionsRender: () => [
    <Tooltip title="搜索" key="search">
      <SearchOutlined className="uc-header-action" />
    </Tooltip>,
    <Tooltip title="通知" key="notice">
      <Badge count={12} size="small">
        <BellOutlined className="uc-header-action" />
      </Badge>
    </Tooltip>,
  ],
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
