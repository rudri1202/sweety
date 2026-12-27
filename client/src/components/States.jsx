export const Loading = () => (
  <p className="loading" role="status">
    Loading…
  </p>
);

export function LoadError({ error, onRetry }) {
  return (
    <div className="notice" role="alert">
      <p>{error.message}</p>
      <button type="button" className="button button-quiet" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty">
      <span className="empty-strip" aria-hidden="true" />
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
