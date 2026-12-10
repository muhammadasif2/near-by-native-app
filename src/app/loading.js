import { MapPin } from 'lucide-react';

export default function Loading() {
  return (
    <div className="splash" role="status">
      <MapPin size={48} aria-hidden="true" />
      <strong>NearbyNow</strong>
    </div>
  );
}
