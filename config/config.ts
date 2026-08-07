import { defineConfig } from 'umi';
import routes from './routes';

export default defineConfig({
  plugins: [
    '@umijs/plugins/dist/antd',
    '@umijs/plugins/dist/access',
    '@umijs/plugins/dist/initial-state',
    '@umijs/plugins/dist/model',
    '@umijs/plugins/dist/request',
    '@umijs/plugins/dist/layout',
  ],
  antd: {},
  access: {},
  model: {},
  initialState: {},
  request: {},
  layout: {},
  routes,
  npmClient: 'npm',
  hash: true,
  history: {
    type: 'hash',
  },
  title: '用户中台',
  proxy: {
    '/api': {
      target: process.env.UC_API_BASE_URL || 'http://127.0.0.1:8081',
      changeOrigin: true,
      secure: false,
    },
    '/oauth': {
      target: process.env.UC_API_BASE_URL || 'http://127.0.0.1:8081',
      changeOrigin: true,
      secure: false,
    },
    '/.well-known': {
      target: process.env.UC_API_BASE_URL || 'http://127.0.0.1:8081',
      changeOrigin: true,
      secure: false,
    },
  },
  theme: {
    token: {
      colorPrimary: '#1677ff',
      colorInfo: '#1677ff',
      colorSuccess: '#52c41a',
      colorWarning: '#faad14',
      colorError: '#ff4d4f',
      colorTextBase: '#0b1b44',
      colorTextSecondary: '#5f6f8f',
      colorBorder: '#e5eaf0',
      colorBgLayout: '#f5f7fa',
      colorBgContainer: '#ffffff',
      borderRadius: 8,
      borderRadiusLG: 12,
      boxShadow: '0 2px 8px rgba(23, 119, 255, 0.08)',
      fontFamily: '"Source Han Sans SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    },
    components: {
      Layout: {
        headerBg: '#ffffff',
        siderBg: '#ffffff',
      },
      Card: {
        borderRadiusLG: 12,
        paddingLG: 20,
      },
      Button: {
        borderRadius: 8,
      },
      Table: {
        headerBg: '#f8fbff',
        headerColor: '#5f6f8f',
        rowHoverBg: '#f5f9ff',
      },
    },
  },
});
