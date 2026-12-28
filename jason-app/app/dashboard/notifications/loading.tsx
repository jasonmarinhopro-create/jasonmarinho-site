export default function Loading() {
  const bloc = (h: number, wide = false): React.CSSProperties => ({ minHeight: h, borderRadius: 20, background: 'var(--panel-bg)', border: '1px solid var(--panel-border)', ...(wide ? { gridColumn: '1 / -1' } : {}) })
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%', display: 'grid', gap: 10, gridTemplateColumns: 'minmax(0,1fr)' }} aria-label="Chargement">
      <div style={{ ...bloc(240), border: 'none', background: 'linear-gradient(155deg,#0A5A4A 0%,#004C3F 45%,#00261F 100%)' }} />
      <div style={bloc(200)} />
      <div style={bloc(220)} />
    </div>
  )
}
