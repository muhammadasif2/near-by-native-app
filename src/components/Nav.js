'use client';

import { Bell, Heart, LifeBuoy, Map, MapPin, Search, Settings, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSession } from '@/client/hooks';

function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return offline ? <p className="offline" role="alert">You are offline.</p> : null;
}

export default function Nav() {
  const pathname = usePathname();
  const { user } = useSession();
  const links = [
    ['/', 'Explore', Map],
    ['/search', 'Search', Search],
    ['/help', 'Help', LifeBuoy],
    ['/favorites', 'Saved', Heart],
    user ? ['/notifications', 'Alerts', Bell] : null,
    ['/settings', 'Settings', Settings],
    user ? ['/profile', 'Profile', User] : ['/login', 'Sign in', User],
  ].filter(Boolean);

  return (
    <>
      <header className="nav">
        <Link href="/" className="brand">
          <MapPin aria-hidden="true" /> NearbyNow
        </Link>
        <nav aria-label="Main">
          {links.map(([href, label, Icon]) => (
            <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </header>
      <OfflineBanner />
    </>
  );
}
