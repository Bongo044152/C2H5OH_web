export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand" aria-label="CleverOS">
      <img src="/cleveros.svg" width="38" height="38" alt="" />
      {!compact && (
        <span>
          Clever<span className="brand-os">OS</span>
        </span>
      )}
    </div>
  )
}
