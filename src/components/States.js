import { AlertTriangle, SearchX } from 'lucide-react';

export function Skeletons({ count = 5 }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card skeleton-card">
          <span className="skeleton skeleton-avatar" />
          <span className="skeleton-lines">
            <span className="skeleton" />
            <span className="skeleton short" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function Empty({ title, children, icon: Glyph = SearchX }) {
  return (
    <div className="state">
      <Glyph size={36} aria-hidden="true" />
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state" role="alert">
      <AlertTriangle size={36} aria-hidden="true" />
      <h3>Something went wrong</h3>
      <p>{error?.message}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
