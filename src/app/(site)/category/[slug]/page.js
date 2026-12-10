import { Suspense } from 'react';
import Explore from '@/components/Explore';

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  return (
    <Suspense>
      <Explore categorySlug={slug} />
    </Suspense>
  );
}
