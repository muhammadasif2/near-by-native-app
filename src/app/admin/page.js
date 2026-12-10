'use client';

import { useQuery } from '@tanstack/react-query';
import { Alert, Card, Col, Row, Skeleton, Statistic, Typography } from 'antd';
import { api } from '@/client/api';

export default function DashboardPage() {
  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api.get('/admin/stats') });
  if (stats.isPending) return <Skeleton active />;
  if (stats.isError) return <Alert type="error" title={stats.error.message} />;
  const s = stats.data;
  const max = Math.max(1, ...s.searchesByDay.map((d) => d.count));
  return (
    <>
      <Typography.Title level={3}>Dashboard</Typography.Title>
      <Row gutter={[16, 16]}>
        {[
          ['Users', s.users],
          ['Businesses', s.businesses],
          ['Categories', s.categories],
          ['Reviews', s.reviews],
          ['Open reports', s.openReports],
          ['Searches (7 days)', s.searchesLast7Days],
        ].map(([title, value]) => (
          <Col xs={12} md={8} key={title}>
            <Card>
              <Statistic title={title} value={value} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card title="Searches per day (UTC)" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 180 }}>
          {s.searchesByDay.map((d) => (
            <div key={d.day} style={{ flex: 1, textAlign: 'center' }}>
              <div>{d.count}</div>
              <div style={{ height: (d.count / max) * 120 + 2, background: '#0b63e5', borderRadius: 4 }} />
              <div style={{ fontSize: 12 }}>{d.day.slice(5)}</div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
