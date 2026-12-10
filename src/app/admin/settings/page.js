'use client';

import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Form, Input, Skeleton, Typography } from 'antd';
import { api } from '@/client/api';
import { useSession } from '@/client/hooks';
import { useAction } from '@/components/admin/shared';

export default function SettingsPage() {
  const { user } = useSession();
  const config = useQuery({ queryKey: ['admin', 'config'], queryFn: () => api.get('/admin/config') });
  const save = useAction((body) => api.put('/admin/config', body));
  const [form] = Form.useForm();
  const send = useAction((body) => api.post('/admin/notifications', body), {
    done: 'Notification sent',
    onSuccess: () => form.resetFields(),
  });
  const readOnly = user?.role !== 'SUPER_ADMIN';

  return (
    <>
      <Typography.Title level={3}>Configuration</Typography.Title>
      {readOnly && <Alert type="info" title="Only a super admin can change configuration." style={{ marginBottom: 16 }} />}
      <Card title="Application settings" style={{ marginBottom: 16 }}>
        {config.isPending && <Skeleton active />}
        {config.data?.map((entry) => (
          <Form key={entry.key} layout="vertical" onFinish={(v) => save.mutate({ key: entry.key, value: v.value })} initialValues={entry} disabled={readOnly}>
            <Form.Item name="value" label={entry.key} extra={entry.description}>
              <Input maxLength={2000} />
            </Form.Item>
            <Button htmlType="submit" style={{ marginBottom: 24 }}>
              Save
            </Button>
          </Form>
        ))}
      </Card>
      <Card title="Send an in-app notification to all users">
        <Form form={form} layout="vertical" onFinish={(v) => send.mutate(v)}>
          <Form.Item name="title" label="Title" rules={[{ required: true, min: 2, max: 100 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="body" label="Message" rules={[{ required: true, min: 2, max: 500 }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={send.isPending}>
            Send
          </Button>
        </Form>
      </Card>
    </>
  );
}
