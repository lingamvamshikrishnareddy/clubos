"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card empty-state">
      <h2 className="section-title">Unable to load ClubOS view</h2>
      <p className="muted">
        Please verify that the database connection is available and try again.
      </p>
      <button type="button" className="button" onClick={reset}>
        Retry
      </button>
    </div>
  );
}
