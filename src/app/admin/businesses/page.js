'use client';

import { useQuery } from '@tanstack/react-query';
import { Button, Popconfirm, Space, Tag } from 'antd';
import { useState } from 'react';
import { api } from '@/client/api';
import BusinessForm from '@/components/admin/BusinessForm';
import { AdminTable, useAction } from '@/components/admin/shared';

export default function BusinessesPage() {
  const [editing, setEditing] = useState(null);
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: () => api.get('/admin/categories') });
  const remove = useAction((id) => api.delete(`/admin/businesses/${id}`), { done: 'Deleted' });
  const feature = useAction((row) => api.put(`/admin/businesses/${row.id}`, { ...row, featured: !row.featured }));

  const columns = [
    { title: 'Name', dataIndex: 'name', render: (name, row) => <Space>{name}{row.featured && <Tag color="gold">Featured</Tag>}</Space> },
    { title: 'Category', dataIndex: 'categoryName' },
    { title: 'City', dataIndex: 'city' },
    { title: 'Location', render: (_, row) => `${row.latitude?.toFixed(4)}, ${row.longitude?.toFixed(4)}` },
    { title: 'Rating', render: (_, row) => (row.ratingCount ? `${row.ratingAverage.toFixed(1)} (${row.ratingCount})` : '—') },
    { title: 'Active', dataIndex: 'active', render: (v) => (v ? 'Yes' : 'No') },
    {
      title: '',
      render: (_, row) => (
        <Space>
          <Button onClick={() => setEditing(row)}>Edit</Button>
          <Button onClick={() => feature.mutate(row)}>{row.featured ? 'Unfeature' : 'Feature'}</Button>
          <Popconfirm title="Delete this business?" onConfirm={() => remove.mutate(row.id)}>
            <Button danger>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <AdminTable
        title="Businesses"
        path="/admin/businesses"
        columns={columns}
        extra={
          <Button type="primary" onClick={() => setEditing({})}>
            Add business
          </Button>
        }
      />
      {editing && <BusinessForm business={editing} categories={categories.data ?? []} onClose={() => setEditing(null)} />}
    </>
  );
}
