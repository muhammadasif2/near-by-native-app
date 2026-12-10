'use client';

import { Button, Popconfirm, Select, Tag } from 'antd';
import { api } from '@/client/api';
import { useSession } from '@/client/hooks';
import { AdminTable, date, useAction } from '@/components/admin/shared';
import { USER_ROLES } from '@/lib/constants';

export default function UsersPage() {
  const { user } = useSession();
  const update = useAction(({ id, ...body }) => api.patch(`/admin/users/${id}`, body));
  const isSuper = user?.role === 'SUPER_ADMIN';

  const columns = [
    { title: 'Name', dataIndex: 'displayName' },
    { title: 'Email', dataIndex: 'email' },
    {
      title: 'Role',
      dataIndex: 'role',
      render: (role, row) =>
        isSuper && row.id !== user.id ? (
          <Select
            aria-label="Role"
            value={role}
            style={{ width: 160 }}
            options={USER_ROLES.map((value) => ({ value, label: value.replace('_', ' ') }))}
            onChange={(value) => update.mutate({ id: row.id, role: value })}
          />
        ) : (
          <Tag>{role}</Tag>
        ),
    },
    { title: 'Verified', dataIndex: 'emailVerified', render: (v) => (v ? 'Yes' : 'No') },
    { title: 'Joined', dataIndex: 'createdAt', render: date },
    {
      title: 'Status',
      dataIndex: 'active',
      render: (active, row) =>
        row.id === user?.id ? (
          'You'
        ) : (
          <Popconfirm
            title={active ? 'Deactivate this account?' : 'Reactivate this account?'}
            onConfirm={() => update.mutate({ id: row.id, active: !active })}
          >
            <Button danger={active}>{active ? 'Deactivate' : 'Activate'}</Button>
          </Popconfirm>
        ),
    },
  ];
  return <AdminTable title="Users" path="/admin/users" columns={columns} />;
}
