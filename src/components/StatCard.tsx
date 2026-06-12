import type { ReactNode } from 'react';
import { Card } from 'antd';
import {
  AppstoreOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';

type StatCardProps = {
  label: string;
  value: ReactNode;
  trend?: ReactNode;
  tone?: 'default' | 'green' | 'red' | 'orange' | 'purple' | 'blue';
  icon?: ReactNode;
};

const toneColor: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: '#111827',
  green: '#16a34a',
  red: '#dc2626',
  orange: '#ea580c',
  purple: '#7c3aed',
  blue: '#2563eb',
};

const fallbackIcon: Record<NonNullable<StatCardProps['tone']>, ReactNode> = {
  default: <AppstoreOutlined />,
  green: <SafetyCertificateOutlined />,
  red: <SafetyCertificateOutlined />,
  orange: <AppstoreOutlined />,
  purple: <UserOutlined />,
  blue: <TeamOutlined />,
};

export default function StatCard({ label, value, trend, tone = 'default', icon }: StatCardProps) {
  return (
    <Card className="uc-stat-card" styles={{ body: { padding: 18 } }}>
      <div className="uc-stat-head">
        <div>
          <div className="uc-stat-label">{label}</div>
          <div className="uc-stat-value" style={{ color: toneColor[tone] }}>
            {value}
          </div>
        </div>
        <div className="uc-stat-icon" style={{ color: toneColor[tone] }}>
          {icon || fallbackIcon[tone]}
        </div>
      </div>
      {trend ? <div className="uc-stat-trend">{trend}</div> : null}
    </Card>
  );
}
