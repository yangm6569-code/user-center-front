const routes = [
  {
    path: '/login',
    layout: false,
    component: '@/pages/login',
  },
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    name: '工作台',
    path: '/dashboard',
    icon: 'DashboardOutlined',
    component: '@/pages/dashboard',
  },
  {
    name: '身份管理',
    path: '/identity',
    icon: 'TeamOutlined',
    routes: [
      {
        name: '用户账号',
        path: '/identity/users',
        component: '@/pages/identity/users',
      },
      {
        name: '组织分组',
        path: '/identity/groups',
        component: '@/pages/identity/groups',
      },
    ],
  },
  {
    path: '/applications',
    redirect: '/applications/list',
  },
  {
    name: '应用接入',
    path: '/applications',
    icon: 'AppstoreOutlined',
    routes: [
      {
        name: '接入应用',
        path: '/applications/list',
        component: '@/pages/applications',
      },
      {
        name: '系统域管理',
        path: '/applications/permissions',
        component: '@/pages/authorization/permissions',
      },
    ],
  },
  {
    path: '/applications/:id',
    hideInMenu: true,
    component: '@/pages/applications/[id]',
  },
  {
    name: '授权中心',
    path: '/authorization',
    icon: 'SafetyCertificateOutlined',
    routes: [
      {
        name: '平台角色',
        path: '/authorization/roles',
        component: '@/pages/authorization/roles',
      },
      {
        path: '/authorization/roles/:id',
        hideInMenu: true,
        component: '@/pages/authorization/roles/[id]',
      },
    ],
  },
  {
    path: '/authorization/permissions',
    redirect: '/applications/permissions',
  },
  {
    name: '审计中心',
    path: '/audit',
    icon: 'AuditOutlined',
    component: '@/pages/audit',
  },
  {
    path: '*',
    component: '@/pages/404',
  },
];

export default routes;
