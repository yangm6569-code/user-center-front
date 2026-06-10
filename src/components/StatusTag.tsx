import { Badge, Tag } from 'antd';
import type {
  ApplicationStatus,
  AuditResult,
  PermissionEffect,
  SessionStatus,
  UserStatus,
} from '@/types/api';

type StatusValue = UserStatus | ApplicationStatus | SessionStatus | PermissionEffect | AuditResult | string | undefined;

const statusMap: Record<string, { text: string; color: string; badge?: 'success' | 'error' | 'warning' | 'default' | 'processing' }> = {
  ACTIVE: { text: '启用', color: 'green', badge: 'success' },
  PENDING: { text: '待激活', color: 'gold', badge: 'warning' },
  DISABLED: { text: '禁用', color: 'red', badge: 'error' },
  ARCHIVED: { text: '已归档', color: 'default', badge: 'default' },
  REVOKED: { text: '已吊销', color: 'red', badge: 'error' },
  EXPIRED: { text: '已过期', color: 'default', badge: 'default' },
  ALLOW: { text: '允许', color: 'green', badge: 'success' },
  DENY: { text: '拒绝', color: 'red', badge: 'error' },
  SUCCESS: { text: '成功', color: 'green', badge: 'success' },
  FAILURE: { text: '失败', color: 'red', badge: 'error' },
};

export default function StatusTag({ value, badge = false }: { value: StatusValue; badge?: boolean }) {
  const meta = statusMap[value || ''] || { text: value || '-', color: 'default' };
  if (badge) {
    return <Badge status={meta.badge || 'default'} text={meta.text} />;
  }
  return <Tag color={meta.color}>{meta.text}</Tag>;
}
