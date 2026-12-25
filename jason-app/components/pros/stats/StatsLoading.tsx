// Squelette de « Mes statistiques » : le chemin et ses quatre étapes, puis les conseils.
export default function StatsLoading() {
  const bloc: React.CSSProperties = { background: 'var(--panel-bg)', border: '1px solid var(--panel-border)', borderRadius: 20, padding: 26 }
  const gris = (width: string | number, height: number, borderRadius = 8): React.CSSProperties => ({ background: 'var(--tile-bg)', borderRadius, width, height, maxWidth: '100%' })
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', display: 'flex', flexDirection: 'column', gap: 10 }} aria-busy="true" aria-label="Chargement des statistiques">
      <div style={bloc}>
        <div style={gris(320, 28)} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, margin: '26px 0 18px' }}>
          {[1, 2, 3, 4].map(i => <div key={i} style={gris('100%', 92, 18)} />)}
        </div>
        <div style={gris('100%', 300, 18)} />
      </div>
      <div style={{ ...bloc, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {[1, 2, 3].map(i => <div key={i} style={gris('100%', 240, 18)} />)}
      </div>
    </div>
  )
}
