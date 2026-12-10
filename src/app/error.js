'use client';

import { ErrorState } from '@/components/States';

export default function Error({ error, reset }) {
  return <ErrorState error={error} onRetry={reset} />;
}
