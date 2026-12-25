// Squelette de « Trouver des voyageurs » : la carte verte et trois cartes blanches
const bloc: React.CSSProperties = { background: 'var(--panel-bg)', border: '1px solid var(--panel-border)', borderRadius: 20, minHeight: 200 }
export default function Loading() {
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px' }} aria-busy="true" data-page-skel="">
      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))' }}>
        <div style={{ ...bloc, minHeight: 440, border: 0, background: 'linear-gradient(155deg,#0A5A4A,#004C3F 45%,#00261F)' }} />
        <div style={{ ...bloc, minHeight: 440 }} /><div style={bloc} /><div style={bloc} />
      </div>
    </div>
  )
}
