// Un clic dans la liste ouvre directement la fiche : la place des blocs
// s'affiche tout de suite.
export default function Loading() {
  const bloc = (h: number): React.CSSProperties => ({ height: h, borderRadius: 20, background: 'var(--surface-2)', animation: 'shimmer 1.6s infinite', backgroundSize: '200% 100%' })
  return (
    <div aria-busy="true" aria-label="Chargement de la fiche" style={{ display: 'grid', gap: 10, padding: '20px var(--dash-page-px) 48px' }}>
      <div style={{ height: 34 }} /><div style={bloc(300)} /><div style={bloc(380)} /><div style={bloc(180)} />
    </div>
  )
}
