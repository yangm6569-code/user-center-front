import { defineConfig } from '@umijs/max';
import routes from './routes';

export default defineConfig({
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
      target: 'http://localhost:8081',
      changeOrigin: true,
    },
  },
  theme: {
    token: {
      colorPrimary: '#7c3aed',
      borderRadius: 8,
      colorBgLayout: '#f6f7fb',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif',
    },
    components: {
      Layout: {
        headerBg: '#ffffff',
        siderBg: '#ffffff',
      },
      Card: {
        borderRadiusLG: 8,
      },
      Button: {
        borderRadius: 8,
      },
    },
  },
});
