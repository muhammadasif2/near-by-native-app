'use client';

import {
  AppstoreOutlined, BarChartOutlined, DashboardOutlined, FlagOutlined, SettingOutlined,
  ShopOutlined, StarOutlined, TeamOutlined,
} from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { Alert, App, Button, Card, ConfigProvider, Form, Input, Layout, Menu, Result, Spin } from 'antd';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from '@/client/api';
import { useAuthActions, useSession } from '@/client/hooks';
import { ADMIN_ROLES, STAFF_ROLES } from '@/lib/constants';

const PAGES = [
  ['/admin', 'Dashboard', DashboardOutlined, STAFF_ROLES],
  ['/admin/users', 'Users', TeamOutlined, ADMIN_ROLES],
  ['/admin/categories', 'Categories', AppstoreOutlined, ADMIN_ROLES],
  ['/admin/businesses', 'Businesses', ShopOutlined, ADMIN_ROLES],
  ['/admin/reviews', 'Reviews', StarOutlined, STAFF_ROLES],
  ['/admin/reports', 'Reports', FlagOutlined, STAFF_ROLES],
  ['/admin/analytics', 'Search analytics', BarChartOutlined, ADMIN_ROLES],
  ['/admin/settings', 'Configuration', SettingOutlined, ADMIN_ROLES],
];

function Login() {
  const { signedIn } = useAuthActions();
  const login = useMutation({ mutationFn: (v) => api.post('/auth/login', v), onSuccess: signedIn });
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#f5f7fa' }}>
      <Card title="NearbyNow admin" style={{ width: 340 }}>
        <Form layout="vertical" onFinish={(v) => login.mutate(v)}>
          <Form.Item label="Email" name="email" rules={[{ required: true, type: 'email' }]}>
            <Input autoComplete="email" />
          </Form.Item>
          <Form.Item label="Password" name="password" rules={[{ required: true }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          {login.error && <Alert type="error" title={login.error.message} style={{ marginBottom: 12 }} />}
          <Button type="primary" htmlType="submit" block loading={login.isPending}>
            Sign in
          </Button>
        </Form>
      </Card>
    </div>
  );
}

/** Hiding pages here is convenience only; every admin API checks the role itself. */
export default function AdminShell({ children }) {
  const { user, loading } = useSession();
  const { signedOut } = useAuthActions();
  const pathname = usePathname();
  const logout = useMutation({ mutationFn: () => api.post('/auth/logout'), onSuccess: signedOut });

  let body;
  if (loading) body = <Spin fullscreen />;
  else if (!user) body = <Login />;
  else if (!STAFF_ROLES.includes(user.role)) {
    body = (
      <Result
        status="403"
        title="This account has no admin access"
        extra={<Button onClick={() => logout.mutate()}>Sign in with another account</Button>}
      />
    );
  } else {
    const allowed = PAGES.filter((page) => page[3].includes(user.role));
    const page = PAGES.find((p) => p[0] === pathname);
    body = (
      <Layout style={{ minHeight: '100dvh' }}>
        <Layout.Sider breakpoint="lg" collapsedWidth="0">
          <div style={{ color: '#fff', fontWeight: 700, padding: 20 }}>NearbyNow admin</div>
          <Menu
            theme="dark"
            selectedKeys={[pathname]}
            items={allowed.map(([href, label, Icon]) => ({ key: href, icon: <Icon />, label: <Link href={href}>{label}</Link> }))}
          />
        </Layout.Sider>
        <Layout>
          <Layout.Header style={{ background: '#fff', display: 'flex', justifyContent: 'flex-end', gap: 16, alignItems: 'center' }}>
            <Link href="/">View site</Link>
            <span>
              {user.displayName} ({user.role.replace('_', ' ').toLowerCase()})
            </span>
            <Button onClick={() => logout.mutate()}>Sign out</Button>
          </Layout.Header>
          <Layout.Content style={{ padding: 24 }}>
            {page && !page[3].includes(user.role) ? <Result status="403" title="Not allowed for your role" /> : children}
          </Layout.Content>
        </Layout>
      </Layout>
    );
  }

  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#0b63e5' } }}>
      <App>{body}</App>
    </ConfigProvider>
  );
}
