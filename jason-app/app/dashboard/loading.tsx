export default function DashboardLoading() {
  return (
    <div style={styles.page} data-page-skel="">
      {/* Header skeleton */}
      <div className="jm-skel" style={styles.headerSkel} />

      {/* Hero skeleton */}
      <div style={styles.hero}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="jm-skel" style={{ ...styles.bar, width: '120px', height: '13px' }} />
          <div className="jm-skel" style={{ ...styles.bar, width: '280px', height: '36px' }} />
          <div className="jm-skel" style={{ ...styles.bar, width: '380px', maxWidth: '100%', height: '14px', opacity: 0.6 }} />
        </div>
      </div>

      {/* Grid skeleton */}
      <div style={styles.grid}>
        {[1, 2, 3].map(i => (
          <div key={i} style={{ ...styles.card, animationDelay: `${i * 60}ms` }}>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '20px' }}>
              <div className="jm-skel" style={{ ...styles.circle, width: '44px', height: '44px' }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="jm-skel" style={{ ...styles.bar, width: '60%', height: '15px' }} />
                <div className="jm-skel" style={{ ...styles.bar, width: '40%', height: '12px', opacity: 0.6 }} />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="jm-skel" style={{ ...styles.bar, width: '100%', height: '12px' }} />
              <div className="jm-skel" style={{ ...styles.bar, width: '85%', height: '12px' }} />
              <div className="jm-skel" style={{ ...styles.bar, width: '70%', height: '12px', opacity: 0.6 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Gris animé : classe .jm-skel (globals.css, « Squelettes de chargement »,
// 05/12/2026). Avant : dégradé --surface / --surface-2, presque invisible
// sur le fond clair.
const pulse: React.CSSProperties = { borderRadius: 'var(--r-sm)' }

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: '20px var(--dash-page-px) 48px',
    width: '100%',
    animation: 'fadeIn var(--d-base) var(--ease-smooth)',
  },
  headerSkel: {
    ...pulse,
    height: '44px',
    width: '240px',
    borderRadius: 'var(--r-md)',
    marginBottom: 'var(--s-8)',
  },
  // Blocs bordés, lignes grises dedans (pas de gris sur gris)
  hero: {
    border: '1px solid var(--panel-border)',
    background: 'var(--surface)',
    borderRadius: 'var(--r-xl)',
    padding: 'clamp(24px,3vw,40px) clamp(24px,4vw,48px)',
    marginBottom: 'var(--s-8)',
    minHeight: '140px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))',
    gap: 'var(--s-4)',
  },
  card: {
    border: '1px solid var(--panel-border)',
    background: 'var(--surface)',
    borderRadius: 'var(--r-xl)',
    padding: 'var(--s-7)',
    minHeight: '180px',
  },
  bar: {
    ...pulse,
    borderRadius: 'var(--r-sm)',
  },
  circle: {
    ...pulse,
    borderRadius: '50%',
    flexShrink: 0,
  },
}
