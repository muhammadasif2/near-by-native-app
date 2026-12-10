'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/client/api';
import { useSession } from '@/client/hooks';
import { Empty, ErrorState, Skeletons } from '@/components/States';

export default function NotificationsPage() {
  const { user, loading } = useSession();
  const client = useQueryClient();
  const list = useQuery({ queryKey: ['notifications'], queryFn: () => api.get('/notifications'), enabled: Boolean(user) });
  const read = useMutation({
    mutationFn: () => api.post('/notifications'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="page">
      <h1>Notifications</h1>
      {loading && <Skeletons />}
      {!loading && !user && (
        <p>
          <Link href="/login?next=/notifications">Sign in</Link> to see notifications.
        </p>
      )}
      {user && list.isPending && <Skeletons />}
      {list.isError && <ErrorState error={list.error} onRetry={list.refetch} />}
      {user && list.data?.length === 0 && <Empty title="No notifications" icon={Bell} />}
      {user && list.data?.some((n) => !n.readAt) && (
        <button type="button" className="link" onClick={() => read.mutate()}>
          Mark all as read
        </button>
      )}
      {user &&
        list.data?.map((n) => (
          <article key={n.id} className={`card stack${n.readAt ? '' : ' unread'}`}>
            <strong>{n.title}</strong>
            <p>{n.body}</p>
            <time className="muted" dateTime={n.createdAt}>
              {new Date(n.createdAt).toLocaleString()}
            </time>
          </article>
        ))}
    </div>
  );
}
