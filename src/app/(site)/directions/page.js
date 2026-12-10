import { Suspense } from 'react';
import DirectionsScreen from '@/components/DirectionsScreen';

export const metadata = { title: 'Directions' };

export default function DirectionsPage() {
  return (
    <Suspense>
      <DirectionsScreen />
    </Suspense>
  );
}
