# 用户中台前端

基于 Umi、React、TypeScript、Ant Design、Ant Design Pro Components 实现的用户中台管理端。界面风格参考 `https://design.ai.source.ts.scysn.cn`，采用左侧导航、顶部工具栏、灰白工作区、紫色主色的中后台布局。

## 技术栈

- Umi 4
- @umijs/plugins
- React 18
- TypeScript
- Ant Design 5
- Ant Design Pro Components

## 本地启动

后端默认运行在 `http://localhost:8081`，前端通过 Umi proxy 转发 `/api` 请求。

```bash
npm install
npm run dev
```

访问地址：

- 前端入口：`http://localhost:5173`
- 登录页：`http://localhost:5173/#/login`

默认登录信息与后端 bootstrap 配置保持一致：

- 用户名：`admin`
- 客户端：`user-center-console`
- 密码：后端 `application.yml` 中的 `bootstrap.admin-password`

## 模块划分

```text
config
├── config.ts               # Umi 配置入口
└── routes.ts               # 路由、菜单名称和图标配置
src
├── app.tsx                 # Umi 运行时配置、请求拦截、布局配置
├── access.ts               # 页面访问控制
├── global.less             # 全局主题与布局样式
├── components              # 通用组件
├── pages                   # 页面与路由组件
│   ├── login
│   ├── dashboard
│   ├── identity
│   ├── applications
│   ├── authorization
│   ├── audit
│   └── 404.tsx
├── services                # 后端接口服务
│   ├── http.ts             # 后端 Result<T> 统一解包
│   ├── auth.ts
│   ├── users.ts
│   ├── groups.ts
│   ├── applications.ts
│   ├── authorization.ts
│   └── audit.ts
├── types
│   └── api.ts              # 后端接口类型定义
└── utils
    └── token.ts            # token 本地存储
```

## 已接入页面

- 工作台：用户、应用、角色、审计概览
- 用户账号：分页查询、创建用户、启用/禁用、冻结、解冻、重置密码
- 组织分组：分组查询、创建、成员维护
- 应用接入：应用查询、创建、启停
- 角色管理：平台角色/应用角色查询与创建、用户授权
- 资源权限：用户有效权限查询、资源授权、策略授权
- 审计中心：审计日志分页查询

## 常用命令

```bash
npm run dev        # 启动开发服务
npm run build      # 生产构建
npm run typecheck  # 类型检查
```
