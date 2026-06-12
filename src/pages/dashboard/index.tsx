import { history, useModel } from 'umi';
import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Col, List, Row, Space, Tag, Typography } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import {
  AppstoreOutlined,
  AuditOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import StatCard from '@/components/StatCard';
import type { AccessApplication, AuditEvent, GroupTree, Role, UserAccount } from '@/types/api';
import { pageUsers } from '@/services/users';
import { listGroupTree } from '@/services/groups';
import { listRoles } from '@/services/authorization';
import { listApplications } from '@/services/applications';
import { pageAdminEvents, pageLoginEvents, pagePermissionEvents, pageTokenEvents } from '@/services/audit';

function countGroups(tree: GroupTree[]): number {
  return tree.reduce((sum, item) => sum + 1 + countGroups(item.children || []), 0);
}

function formatTime(value?: string) {
  return value ? new Date(value).toLocaleString() : '-';
}

export default function DashboardPage() {
  const { initialState } = useModel('@@initialState');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [groups, setGroups] = useState<GroupTree[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [apps, setApps] = useState<AccessApplication[]>([]);
  const [events, setEvents] = useState<AuditEvent[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [userPage, groupTree, roleData, appData, loginEvents, adminEvents, tokenEvents, permissionEvents] = await Promise.all([
          pageUsers({ page: 1, size: 6 }),
          listGroupTree(),
          listRoles(),
          listApplications(),
          pageLoginEvents({ page: 1, size: 4 }).catch(() => ({ items: [], total: 0 })),
          pageAdminEvents({ page: 1, size: 4 }).catch(() => ({ items: [], total: 0 })),
          pageTokenEvents({ page: 1, size: 4 }).catch(() => ({ items: [], total: 0 })),
          pagePermissionEvents({ page: 1, size: 4 }).catch(() => ({ items: [], total: 0 })),
        ]);
        setUsers(userPage.items);
        setUserTotal(userPage.total);
        setGroups(groupTree);
        setRoles(roleData);
        setApps(appData);
        setEvents([
          ...loginEvents.items,
          ...adminEvents.items,
          ...tokenEvents.items,
          ...permissionEvents.items,
        ].slice(0, 6));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const groupTotal = useMemo(() => countGroups(groups), [groups]);
  const activeUsers = users.filter((item) => item.status === 'ACTIVE').length;
  const activeApps = apps.filter((item) => item.status === 'ACTIVE').length;

  const modules = [
    { title: '用户管理', desc: `${userTotal} 个账号`, icon: <UserOutlined />, path: '/identity/users' },
    { title: '组织管理', desc: `${groupTotal} 个组织节点`, icon: <TeamOutlined />, path: '/identity/groups' },
    { title: '角色管理', desc: `${roles.length} 个角色`, icon: <SafetyCertificateOutlined />, path: '/authorization/roles' },
    { title: '权限管理', desc: '资源与策略授权', icon: <LockOutlined />, path: '/authorization/permissions' },
    { title: '应用管理', desc: `${apps.length} 个接入应用`, icon: <AppstoreOutlined />, path: '/applications' },
    { title: '审计日志', desc: `${events.length} 条最近事件`, icon: <AuditOutlined />, path: '/audit' },
    { title: '安全中心', desc: '登录与会话风险', icon: <SafetyCertificateOutlined />, path: '/audit' },
    { title: '系统设置', desc: '基础参数配置', icon: <SettingOutlined />, path: '/dashboard' },
  ];

  return (
    <PageContainer
      className="uc-page-container"
      title="工作台"
      subTitle="集中查看用户、组织、角色、应用与审计数据"
    >
      <div className="uc-page uc-dashboard-page">
      <div className="uc-dashboard-hero">
        <div>
          <Typography.Title level={1}>上午好，{initialState?.currentUser?.user.displayName || '管理员'}</Typography.Title>
          <Typography.Paragraph>
            欢迎使用用户中台，以下数据来自当前后端接口，按用户、组织、角色、应用与审计平铺展示。
          </Typography.Paragraph>
        </div>
        <div className="uc-hero-visual" aria-hidden="true">
          <div className="uc-hero-platform">
            <SafetyCertificateOutlined />
          </div>
          <span className="uc-hero-cube uc-hero-cube-one" />
          <span className="uc-hero-cube uc-hero-cube-two" />
          <span className="uc-hero-cube uc-hero-cube-three" />
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12} xl={6}>
          <StatCard label="用户总数" value={loading ? '-' : userTotal} trend={`当前页启用 ${activeUsers} 个`} tone="blue" icon={<UserOutlined />} />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard label="组织节点" value={loading ? '-' : groupTotal} trend="来自组织树接口" tone="blue" icon={<TeamOutlined />} />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard label="角色总数" value={loading ? '-' : roles.length} trend="平台角色与应用角色" tone="blue" icon={<SafetyCertificateOutlined />} />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard label="接入应用" value={loading ? '-' : apps.length} trend={`启用 ${activeApps} 个`} tone="blue" icon={<AppstoreOutlined />} />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card className="uc-card" title="用户列表" extra={<Button type="link" onClick={() => history.push('/identity/users')}>查看全部</Button>} styles={{ body: { padding: 0 } }}>
            <List
              className="uc-flat-list"
              loading={loading}
              dataSource={users}
              renderItem={(item) => (
                <List.Item>
                  <Space size={12}>
                    <span className="uc-user-avatar">{item.displayName.slice(0, 1).toUpperCase()}</span>
                    <div>
                      <Typography.Text strong>{item.displayName}</Typography.Text>
                      <div className="dashboard-module-desc">{item.username} · {item.employeeNo || '无工号'}</div>
                    </div>
                  </Space>
                  <Space size={18}>
                    <Typography.Text type="secondary">{item.departmentCode || item.factoryCode || '未设置组织'}</Typography.Text>
                    <Tag color={item.status === 'ACTIVE' ? 'green' : 'default'}>{item.status}</Tag>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card className="uc-card" title="接入应用" extra={<Button type="link" onClick={() => history.push('/applications')}>查看全部</Button>} styles={{ body: { padding: 0 } }}>
            <List
              className="uc-flat-list"
              loading={loading}
              dataSource={apps.slice(0, 5)}
              renderItem={(item) => (
                <List.Item>
                  <Space size={12}>
                    <span className="uc-app-icon"><AppstoreOutlined /></span>
                    <div>
                      <Typography.Text strong>{item.name}</Typography.Text>
                      <div className="dashboard-module-desc">{item.clientId}</div>
                    </div>
                  </Space>
                  <Tag color={item.status === 'ACTIVE' ? 'blue' : 'default'}>{item.appType}</Tag>
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col span={24}>
          <Card className="uc-card uc-module-card" title="模块入口" styles={{ body: { padding: 18 } }}>
            <div className="uc-quick-grid">
              {modules.map((item) => (
                <Button key={item.title} className="uc-quick-action" type="text" onClick={() => history.push(item.path)}>
                  <span className="uc-quick-icon">{item.icon}</span>
                  <span className="uc-quick-copy">
                    <strong>{item.title}</strong>
                    <em>{item.desc}</em>
                  </span>
                </Button>
              ))}
            </div>
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card className="uc-card" title="组织节点" extra={<Button type="link" onClick={() => history.push('/identity/groups')}>查看全部</Button>} styles={{ body: { padding: 0 } }}>
            <List
              className="uc-flat-list"
              loading={loading}
              dataSource={groups.slice(0, 6)}
              renderItem={(item) => (
                <List.Item>
                  <Space>
                    <span className="uc-list-dot uc-list-dot-blue" />
                    <div>
                      <Typography.Text strong>{item.name}</Typography.Text>
                      <div className="dashboard-module-desc">{item.code}</div>
                    </div>
                  </Space>
                  <Tag color="blue">{item.groupType}</Tag>
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card className="uc-card" title="最近审计事件" extra={<Button type="link" onClick={() => history.push('/audit')}>查看全部</Button>} styles={{ body: { padding: 0 } }}>
            <List
              className="uc-flat-list"
              loading={loading}
              dataSource={events}
              renderItem={(item) => (
                <List.Item>
                  <Space>
                    <span className={item.result === 'SUCCESS' ? 'uc-list-dot uc-list-dot-blue' : 'uc-list-dot uc-list-dot-orange'} />
                    <div>
                      <Typography.Text strong>{item.eventType}</Typography.Text>
                      <div className="dashboard-module-desc">{item.reason || item.clientId || item.traceId}</div>
                    </div>
                  </Space>
                  <Typography.Text type="secondary">{formatTime(item.createTime)}</Typography.Text>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
      </div>
    </PageContainer>
  );
}
