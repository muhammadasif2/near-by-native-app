'use client';

import { Compass, LocateFixed, Navigation } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useLocate } from '@/client/hooks';

const STEPS = [
  [Compass, 'Find what is around you', 'Petrol pumps, tyre shops, hospitals, restaurants and more, on one map.'],
  [Navigation, 'Get there', 'See route, distance and time, then start turn-by-turn navigation.'],
  [LocateFixed, 'Share your location', 'We ask your browser once, only while you use the site. You can also search any city instead.'],
];

export default function WelcomePage() {
  const [step, setStep] = useState(0);
  const router = useRouter();
  const locate = useLocate();
  const [Icon, title, text] = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="page narrow onboarding">
      <Icon size={56} aria-hidden="true" />
      <h1>{title}</h1>
      <p>{text}</p>
      <p className="muted">
        Step {step + 1} of {STEPS.length}
      </p>
      <button
        type="button"
        className="button primary block"
        onClick={() => {
          if (!last) return setStep(step + 1);
          locate();
          router.push('/');
        }}
      >
        {last ? 'Allow location' : 'Next'}
      </button>
      <button type="button" className="link" onClick={() => router.push('/search')}>
        {last ? 'Search a city instead' : 'Skip'}
      </button>
    </div>
  );
}
