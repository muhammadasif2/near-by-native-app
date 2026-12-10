'use client';

import { Button, Segmented, Space } from 'antd';
import { useState } from 'react';
import { api } from '@/client/api';
import { AdminTable, date, useAction } from '@/components/admin/shared';

export default function ReportsPage() {
  const [status, setStatus] = useState('OPEN');
  const resolve = useAction(({ id, ...body }) => api.patch(`/admin/reports/${id}`, body));
  const columns = [
    { title: 'Business', dataIndex: 'businessName' },
    { title: 'Reason', dataIndex: 'reason' },
    { title: 'Reported review', dataIndex: 'reviewComment', width: 320, render: (c, row) => `${row.reviewRating}★ ${c ?? ''}` },
    { title: 'Note', dataIndex: 'note' },
    { title: 'Reporter', dataIndex: 'reporterEmail' },
    { title: 'Date', dataIndex: 'createdAt', render: date },
    status === 'OPEN' && {
      title: '',
      render: (_, row) => (
        <Space>
          <Button danger onClick={() => resolve.mutate({ id: row.id, status: 'RESOLVED', hideReview: true })}>
            Hide review
          </Button>
          <Button onClick={() => resolve.mutate({ id: row.id, status: 'DISMISSED' })}>Dismiss</Button>
        </Space>
      ),
    },
  ].filter(Boolean);
  return (
    <AdminTable
      title="Reported content"
      path="/admin/reports"
      columns={columns}
      query={{ status }}
      search={false}
      extra={<Segmented value={status} onChange={setStatus} options={['OPEN', 'RESOLVED', 'DISMISSED']} />}
    />
  );
}
