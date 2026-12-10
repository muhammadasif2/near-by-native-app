'use client';

import { useQuery } from '@tanstack/react-query';
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { api } from '@/client/api';
import { useAction } from '@/components/admin/shared';

export default function CategoriesPage() {
  const list = useQuery({ queryKey: ['admin', 'categories'], queryFn: () => api.get('/admin/categories') });
  const [editing, setEditing] = useState(null);
  const save = useAction(
    (values) => (editing.id ? api.put(`/admin/categories/${editing.id}`, values) : api.post('/admin/categories', values)),
    { onSuccess: () => setEditing(null) },
  );
  const remove = useAction((id) => api.delete(`/admin/categories/${id}`), { done: 'Deleted' });

  return (
    <>
      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={3}>Categories</Typography.Title>
        <Button
          type="primary"
          onClick={() => setEditing({ color: '#0b63e5', icon: 'map-pin', sortOrder: 100, active: true, keywords: [], osmTags: [] })}
        >
          Add category
        </Button>
      </Space>
      <Table
        rowKey="id"
        loading={list.isPending}
        dataSource={list.data}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Name', dataIndex: 'name', render: (name, row) => <Tag color={row.color}>{name}</Tag> },
          { title: 'Slug', dataIndex: 'slug' },
          { title: 'OpenStreetMap tags', dataIndex: 'osmTags', render: (tags) => tags.join(', ') },
          { title: 'Active', dataIndex: 'active', render: (v) => (v ? 'Yes' : 'No') },
          {
            title: '',
            render: (_, row) => (
              <Space>
                <Button onClick={() => setEditing(row)}>Edit</Button>
                <Popconfirm title="Delete this category?" onConfirm={() => remove.mutate(row.id)}>
                  <Button danger>Delete</Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
      <Modal
        title={editing?.id ? 'Edit category' : 'New category'}
        open={Boolean(editing)}
        onCancel={() => setEditing(null)}
        okButtonProps={{ htmlType: 'submit', form: 'category', loading: save.isPending }}
        destroyOnHidden
      >
        {editing && (
          <Form id="category" layout="vertical" initialValues={editing} onFinish={(v) => save.mutate(v)}>
            <Form.Item name="name" label="Name" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="slug" label="Slug" rules={[{ required: true, pattern: /^[a-z0-9-]{2,60}$/ }]}>
              <Input />
            </Form.Item>
            <Space>
              <Form.Item name="icon" label="Icon name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="color" label="Colour" rules={[{ required: true, pattern: /^#[0-9a-fA-F]{6}$/ }]}>
                <Input />
              </Form.Item>
              <Form.Item name="sortOrder" label="Order">
                <InputNumber min={0} />
              </Form.Item>
            </Space>
            <Form.Item name="keywords" label="Search keywords">
              <Select mode="tags" open={false} />
            </Form.Item>
            <Form.Item name="osmTags" label="OpenStreetMap tags" extra="For example amenity=fuel">
              <Select mode="tags" open={false} />
            </Form.Item>
            <Form.Item name="active" label="Active" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </>
  );
}
