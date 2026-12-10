'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/client/api';
import { useRequireSignIn, useSession } from '@/client/hooks';
import { REPORT_REASONS } from '@/lib/constants';
import { ErrorState, Skeletons } from './States';

function Stars({ value, onChange }) {
  return (
    <span className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={onChange ? 'Rating' : `${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = <Star size={onChange ? 26 : 15} aria-hidden="true" fill={n <= value ? 'currentColor' : 'none'} />;
        if (!onChange) return <span key={n}>{star}</span>;
        return (
          <button type="button" key={n} role="radio" aria-checked={n === value} aria-label={`${n} stars`} onClick={() => onChange(n)}>
            {star}
          </button>
        );
      })}
    </span>
  );
}

function ReviewForm({ placeRef, mine, onDone }) {
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [comment, setComment] = useState(mine?.comment ?? '');
  const requireSignIn = useRequireSignIn();
  const save = useMutation({
    mutationFn: () =>
      mine
        ? api.patch(`/reviews/${mine.id}`, { rating, comment })
        : api.post('/reviews', { ref: placeRef, rating, comment }),
    onSuccess: onDone,
  });

  function submit(event) {
    event.preventDefault();
    if (requireSignIn()) save.mutate();
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <strong>{mine ? 'Edit your review' : 'Write a review'}</strong>
      <Stars value={rating} onChange={setRating} />
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3} aria-label="Your review" placeholder="What was it like? (optional)" />
      {save.error && <p className="field-error">{save.error.message}</p>}
      <button type="submit" className="button primary" disabled={!rating || save.isPending}>
        {mine ? 'Update review' : 'Post review'}
      </button>
    </form>
  );
}

function Report({ reviewId }) {
  const requireSignIn = useRequireSignIn();
  const report = useMutation({ mutationFn: (reason) => api.post(`/reviews/${reviewId}/report`, { reason }) });
  if (report.isSuccess) return <span className="muted">Reported. Thank you.</span>;
  return (
    <>
      <select
        aria-label="Report this review"
        value=""
        onChange={(e) => requireSignIn() && report.mutate(e.target.value)}
      >
        <option value="" disabled>
          Report…
        </option>
        {REPORT_REASONS.map((reason) => (
          <option key={reason} value={reason}>
            {reason.replace('_', ' ').toLowerCase()}
          </option>
        ))}
      </select>
      {report.error && <span className="field-error">{report.error.message}</span>}
    </>
  );
}

export default function Reviews({ placeRef }) {
  const { user } = useSession();
  const client = useQueryClient();
  const [pageSize, setPageSize] = useState(10);
  const reviews = useQuery({
    queryKey: ['reviews', placeRef, user?.id, pageSize],
    queryFn: () => api.get('/reviews', { ref: placeRef, pageSize }),
    placeholderData: (previous) => previous,
  });
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['reviews', placeRef] });
    client.invalidateQueries({ queryKey: ['place', placeRef] });
  };
  const remove = useMutation({ mutationFn: (id) => api.delete(`/reviews/${id}`), onSuccess: refresh });

  return (
    <section aria-labelledby="reviews-title">
      <h2 id="reviews-title">Reviews</h2>
      {reviews.isPending && <Skeletons count={2} />}
      {reviews.isError && <ErrorState error={reviews.error} onRetry={reviews.refetch} />}
      {reviews.data && (
        <>
          <ReviewForm key={reviews.data.mine?.id ?? 'new'} placeRef={placeRef} mine={reviews.data.mine} onDone={refresh} />
          {!reviews.data.items.length && <p className="muted">No reviews yet.</p>}
          {reviews.data.items.map((review) => (
            <article key={review.id} className="card stack">
              <div className="meta">
                <strong>{review.authorName}</strong>
                <Stars value={review.rating} />
                <time dateTime={review.createdAt} className="muted">
                  {new Date(review.createdAt).toLocaleDateString()}
                </time>
              </div>
              {review.comment && <p>{review.comment}</p>}
              <div className="meta">
                {review.authorId === user?.id ? (
                  <button type="button" className="link" onClick={() => window.confirm('Delete your review?') && remove.mutate(review.id)}>
                    Delete
                  </button>
                ) : (
                  <Report reviewId={review.id} />
                )}
              </div>
            </article>
          ))}
          {reviews.data.meta.hasMore && (
            <button type="button" className="button" onClick={() => setPageSize(Math.min(50, pageSize + 10))}>
              More reviews
            </button>
          )}
        </>
      )}
    </section>
  );
}
