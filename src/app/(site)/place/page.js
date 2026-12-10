import { Suspense } from 'react';
import PlaceScreen from '@/components/PlaceScreen';

export const metadata = { title: 'Place details' };

export default function PlacePage() {
  return (
    <Suspense>
      <PlaceScreen />
    </Suspense>
  );
}
