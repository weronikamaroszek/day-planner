export function EmptyState({
  title,
  body,
  onAdd,
}: {
  title: string
  body: string
  onAdd?: () => void
}) {
  return (
    <div className="empty-state">
      <span className="empty-symbol">✳</span>
      <strong>{title}</strong>
      <p>{body}</p>
      {onAdd && (
        <button className="quiet-button" onClick={onAdd}>
          Add an item <span>↗</span>
        </button>
      )}
    </div>
  )
}
