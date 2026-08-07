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
import { clearLoginToken, getAccessToken, getAccessTokenRemainingMs, LOGIN_TOKEN_CHANGED_EVENT } from '@/utils/token';
import { currentUser, logout, refreshAccessToken } from '@/services/auth';

const loginPath = '/login';
let accessTokenExpiryTimer: ReturnType<typeof setTimeout> | undefined;
let lastActivityRefreshAt = 0;

function clearAccessTokenExpiryTimer() {
  if (accessTokenExpiryTimer) {
    clearTimeout(accessTokenExpiryTimer);
    accessTokenExpiryTimer = undefined;
  }
}

function redirectToLoginWhenExpired() {
  if (history.location.pathname === loginPath) {
    return;
  }
  clearLoginToken();
  message.warning('登录已过期，请重新登录');
  history.push(loginPath);
}

function scheduleAccessTokenExpiryRedirect() {
  clearAccessTokenExpiryTimer();
  const remainingMs = getAccessTokenRemainingMs();
  if (remainingMs <= 0) {
    return;
  }
  accessTokenExpiryTimer = setTimeout(redirectToLoginWhenExpired, remainingMs + 100);
}

if (typeof window !== 'undefined') {
  window.addEventListener(LOGIN_TOKEN_CHANGED_EVENT, scheduleAccessTokenExpiryRedirect);
}

function shouldRefreshAccessToken(url: string) {
  return ![
    '/api/v1/auth/login',
    '/api/v1/auth/refresh',
    '/api/v1/auth/logout',
    '/api/v1/auth/logout-all',
  ].some((path) => url.startsWith(path));
}

async function refreshTokenForUserActivity() {
  if (history.location.pathname === loginPath || !getAccessToken()) {
    return;
  }
  const now = Date.now();
  if (now - lastActivityRefreshAt < 5000) {
    return;
  }
  lastActivityRefreshAt = now;
  clearAccessTokenExpiryTimer();
  const token = await refreshAccessToken();
  if (!token && history.location.pathname !== loginPath) {
    history.push(loginPath);
  }
}

if (typeof window !== 'undefined') {
  ['click', 'keydown', 'scroll', 'touchstart'].forEach((eventName) => {
    window.addEventListener(eventName, () => {
      refreshTokenForUserActivity().catch(() => undefined);
    }, { passive: true });
  });
}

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
    if (user) {
      scheduleAccessTokenExpiryRedirect();
    }
    return { currentUser: user, fetchUserInfo };
  }

  return { fetchUserInfo };
}

export const request: RequestConfig = {
  timeout: 15000,
  requestInterceptors: [
    async (url, options) => {
      let token = getAccessToken();
      if (token && shouldRefreshAccessToken(url)) {
        clearAccessTokenExpiryTimer();
        token = await refreshAccessToken();
        if (!token && history.location.pathname !== loginPath) {
          history.push(loginPath);
        }
      }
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
          clearAccessTokenExpiryTimer();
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
    } else if (initialState?.currentUser) {
      scheduleAccessTokenExpiryRedirect();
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
                clearAccessTokenExpiryTimer();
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
