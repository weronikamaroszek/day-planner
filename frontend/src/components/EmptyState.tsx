export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol" aria-hidden="true">
        ✳
      </span>
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  )
}
