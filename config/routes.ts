const routes = [
  {
    path: '/login',
    layout: false,
    component: '@/modules/auth/LoginPage',
  },
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    name: '工作台',
    path: '/dashboard',
    icon: 'DashboardOutlined',
    component: '@/modules/dashboard/DashboardPage',
  },
  {
    name: '身份管理',
    path: '/identity',
    icon: 'TeamOutlined',
    routes: [
      {
        name: '用户账号',
        path: '/identity/users',
        component: '@/modules/users/UserListPage',
      },
      {
        name: '组织分组',
        path: '/identity/groups',
        component: '@/modules/groups/GroupListPage',
      },
    ],
  },
  {
    name: '应用接入',
    path: '/applications',
    icon: 'AppstoreOutlined',
    component: '@/modules/applications/ApplicationListPage',
  },
  {
    path: '/applications/:id',
    hideInMenu: true,
    component: '@/modules/applications/ApplicationDetailPage',
  },
  {
    name: '授权中心',
    path: '/authorization',
    icon: 'SafetyCertificateOutlined',
    routes: [
      {
        name: '平台角色',
        path: '/authorization/roles',
        component: '@/modules/authorization/RoleListPage',
      },
      {
        name: '资源权限',
        path: '/authorization/permissions',
        component: '@/modules/authorization/PermissionPage',
      },
    ],
  },
  {
    name: '审计中心',
    path: '/audit',
    icon: 'AuditOutlined',
    component: '@/modules/audit/AuditPage',
  },
  {
    path: '*',
    component: '@/components/NotFoundPage',
  },
];

export default routes;
