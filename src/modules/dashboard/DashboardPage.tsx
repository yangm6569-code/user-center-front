import { useModel } from '@umijs/max';
import { Card, Col, List, Progress, Row, Space, Tag, Typography } from 'antd';
import {
  ApiOutlined,
  AppstoreOutlined,
  AuditOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';

export default function DashboardPage() {
  const { initialState } = useModel('@@initialState');
  const roles = initialState?.currentUser?.roles || [];
  const permissions = initialState?.currentUser?.permissions || [];

  const modules = [
    { title: '用户账号', desc: '账号创建、冻结、重置密码、会话终止', icon: <UserOutlined />, color: '#7c3aed' },
    { title: '组织分组', desc: '组织、岗位、外部单位和自定义分组', icon: <TeamOutlined />, color: '#2563eb' },
    { title: '应用接入', desc: '客户端、回调地址、密钥轮换和 Token TTL', icon: <AppstoreOutlined />, color: '#16a34a' },
    { title: '角色权限', desc: '平台角色、应用角色、资源、策略和授权', icon: <SafetyCertificateOutlined />, color: '#ea580c' },
    { title: '接口资源', desc: '菜单、API、数据、报表资源统一授权', icon: <ApiOutlined />, color: '#0891b2' },
    { title: '审计追踪', desc: '登录、Token、管理和权限变更审计', icon: <AuditOutlined />, color: '#dc2626' },
  ];

  return (
    <div className="uc-page">
      <PageHeader
        title="工作台"
        description="用户、应用、角色权限和审计状态总览"
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard label="当前角色" value={roles.length} trend="来自直接授权与继承授权" tone="purple" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard label="有效权限" value={permissions.length} trend="可访问资源范围" tone="blue" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard label="接入应用" value="1+" trend="管理端已内置初始化" tone="green" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard label="审计链路" value="4类" trend="登录 / Token / 管理 / 权限" tone="orange" />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card className="uc-card" title="能力模块" styles={{ body: { padding: 16 } }}>
            <Row gutter={[12, 12]}>
              {modules.map((item) => (
                <Col xs={24} md={12} key={item.title}>
                  <div className="dashboard-module">
                    <div className="dashboard-module-icon" style={{ color: item.color, background: `${item.color}14` }}>
                      {item.icon}
                    </div>
                    <div>
                      <Typography.Text strong>{item.title}</Typography.Text>
                      <div className="dashboard-module-desc">{item.desc}</div>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card className="uc-card" title="当前登录信息" styles={{ body: { padding: 16 } }}>
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <div>
                <div className="uc-stat-label">登录用户</div>
                <Typography.Text strong>{initialState?.currentUser?.user.displayName || '-'}</Typography.Text>
              </div>
              <div>
                <div className="uc-stat-label">账号</div>
                <Typography.Text>{initialState?.currentUser?.user.username || '-'}</Typography.Text>
              </div>
              <div>
                <div className="uc-stat-label">角色</div>
                <Space wrap>
                  {roles.length ? roles.map((role) => <Tag key={role.id} color="purple">{role.name}</Tag>) : <Tag>暂无</Tag>}
                </Space>
              </div>
              <div>
                <div className="uc-stat-label">权限覆盖</div>
                <Progress percent={Math.min(100, permissions.length * 8)} strokeColor="#7c3aed" />
              </div>
            </Space>
          </Card>
        </Col>
        <Col span={24}>
          <Card className="uc-card" title="操作提示" styles={{ body: { padding: 0 } }}>
            <List
              dataSource={[
                '后台创建用户、禁用用户、重置密码需要管理员权限。',
                '应用密钥轮换后，明文密钥只在当次响应返回一次。',
                '用户最终权限由直接角色和分组继承角色合并计算。',
                '权限、登录和 Token 操作都会写入审计事件。',
              ]}
              renderItem={(item) => <List.Item style={{ paddingInline: 16 }}>{item}</List.Item>}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
