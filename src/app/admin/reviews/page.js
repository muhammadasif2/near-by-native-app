'use client';

import { Button, Popconfirm, Space, Tag } from 'antd';
import { api } from '@/client/api';
import { AdminTable, date, useAction } from '@/components/admin/shared';

export default function ReviewsPage() {
  const toggle = useAction(({ id, hidden }) => api.patch(`/admin/reviews/${id}`, { hidden }));
  const remove = useAction((id) => api.delete(`/admin/reviews/${id}`), { done: 'Deleted' });
  const columns = [
    { title: 'Business', dataIndex: 'businessName' },
    { title: 'Author', dataIndex: 'authorEmail' },
    { title: 'Rating', dataIndex: 'rating' },
    { title: 'Comment', dataIndex: 'comment', width: 320 },
    { title: 'Reports', dataIndex: 'reportCount' },
    { title: 'Date', dataIndex: 'createdAt', render: date },
    { title: 'State', dataIndex: 'hidden', render: (h) => (h ? <Tag color="red">Hidden</Tag> : <Tag color="green">Visible</Tag>) },
    {
      title: '',
      render: (_, row) => (
        <Space>
          <Button onClick={() => toggle.mutate({ id: row.id, hidden: !row.hidden })}>{row.hidden ? 'Show' : 'Hide'}</Button>
          <Popconfirm title="Delete this review permanently?" onConfirm={() => remove.mutate(row.id)}>
            <Button danger>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];
  return <AdminTable title="Reviews" path="/admin/reviews" columns={columns} />;
}
