import Providers from '@/components/Providers';
import './globals.css';

export const metadata = {
  title: { default: 'NearbyNow — find places around you', template: '%s · NearbyNow' },
  description: 'Discover petrol pumps, restaurants, hospitals and more near you, with directions.',
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0f6fff' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
