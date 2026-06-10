import type { ReactNode } from 'react';
import { Card } from 'antd';

type StatCardProps = {
  label: string;
  value: ReactNode;
  trend?: ReactNode;
  tone?: 'default' | 'green' | 'red' | 'orange' | 'purple' | 'blue';
};

const toneColor: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: '#111827',
  green: '#16a34a',
  red: '#dc2626',
  orange: '#ea580c',
  purple: '#7c3aed',
  blue: '#2563eb',
};

export default function StatCard({ label, value, trend, tone = 'default' }: StatCardProps) {
  return (
    <Card className="uc-stat-card" styles={{ body: { padding: 16 } }}>
      <div className="uc-stat-label">{label}</div>
      <div className="uc-stat-value" style={{ color: toneColor[tone] }}>
        {value}
      </div>
      {trend ? <div style={{ color: '#6b7280', fontSize: 12, marginTop: 6 }}>{trend}</div> : null}
    </Card>
  );
}
