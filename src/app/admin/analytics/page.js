'use client';

import { useQuery } from '@tanstack/react-query';
import { Alert, Card, Col, Row, Skeleton, Table, Typography } from 'antd';
import { api } from '@/client/api';

function Ranking({ title, rows, field }) {
  return (
    <Col xs={24} md={8}>
      <Card title={title}>
        <Table
          rowKey={field}
          size="small"
          pagination={false}
          dataSource={rows}
          columns={[
            { title: 'Term', dataIndex: field },
            { title: 'Searches', dataIndex: 'count', align: 'right' },
          ]}
        />
      </Card>
    </Col>
  );
}

export default function AnalyticsPage() {
  const data = useQuery({ queryKey: ['admin', 'analytics'], queryFn: () => api.get('/admin/analytics') });
  if (data.isPending) return <Skeleton active />;
  if (data.isError) return <Alert type="error" title={data.error.message} />;
  return (
    <>
      <Typography.Title level={3}>Search analytics</Typography.Title>
      <Row gutter={[16, 16]}>
        <Ranking title="Top searches" field="query" rows={data.data.topQueries} />
        <Ranking title="Top categories" field="categorySlug" rows={data.data.topCategories} />
        <Ranking title="Searches with no results" field="query" rows={data.data.zeroResultQueries} />
      </Row>
    </>
  );
}
