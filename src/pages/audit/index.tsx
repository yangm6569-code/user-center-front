import { Tabs } from 'antd';
import type { ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import StatusTag from '@/components/StatusTag';
import type { AuditEvent } from '@/types/api';
import { pageAdminEvents, pageLoginEvents, pagePermissionEvents, pageTokenEvents } from '@/services/audit';

const columns: ProColumns<AuditEvent>[] = [
  { title: '事件类型', dataIndex: 'eventType', width: 180 },
  { title: '结果', dataIndex: 'result', width: 100, render: (_, record) => <StatusTag value={record.result} /> },
  { title: '操作人', dataIndex: 'actorId', width: 110, renderText: (value) => value || '-' },
  { title: '目标', dataIndex: 'targetId', width: 110, renderText: (value) => value || '-' },
  { title: 'Client ID', dataIndex: 'clientId', width: 180, renderText: (value) => value || '-' },
  { title: 'IP', dataIndex: 'ip', width: 130, renderText: (value) => value || '-' },
  { title: '原因', dataIndex: 'reason', ellipsis: true, renderText: (value) => value || '-' },
  { title: 'Trace ID', dataIndex: 'traceId', ellipsis: true },
  { title: '发生时间', dataIndex: 'createTime', valueType: 'dateTime', width: 170 },
];

function AuditTable({ loader }: { loader: typeof pageLoginEvents }) {
  return (
    <ProTable<AuditEvent>
      rowKey="id"
      columns={columns}
      search={false}
      options={false}
      pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      request={async (params) => {
        const result = await loader({ page: params.current, size: params.pageSize });
        return {
          data: result.items,
          success: true,
          total: result.total,
        };
      }}
      expandable={{
        expandedRowRender: (record) => (
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#4b5563' }}>
            {JSON.stringify(record.payload || {}, null, 2)}
          </pre>
        ),
      }}
    />
  );
}

export default function AuditPage() {
  return (
    <PageContainer
      className="uc-page-container"
      title="审计中心"
      subTitle="查看登录、Token、后台管理和权限变更事件"
    >
      <div className="uc-page">
      <Tabs
        className="uc-card"
        style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}
        items={[
          { key: 'login', label: '鐧诲綍瀹¤', children: <AuditTable loader={pageLoginEvents} /> },
          { key: 'token', label: 'Token 瀹¤', children: <AuditTable loader={pageTokenEvents} /> },
          { key: 'admin', label: '绠＄悊瀹¤', children: <AuditTable loader={pageAdminEvents} /> },
          { key: 'permission', label: '鏉冮檺瀹¤', children: <AuditTable loader={pagePermissionEvents} /> },
        ]}
      />
      </div>
    </PageContainer>
  );
}
