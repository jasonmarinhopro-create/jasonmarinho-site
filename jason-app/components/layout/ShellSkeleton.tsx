// Cadre du tableau de bord affiché tout de suite (05/12/2026, Jason : « le
// dessin de la maison fait enfantin, remplace cet écran plein par un
// affichage immédiat du cadre, menu et en-tête, avec des blocs de chargement
// sobres »). Remplace l'écran vert au logo pendant que le serveur vérifie la
// session et lit le compte (1,7 s mesurées le 05/12/2026, 3 à 6 s les jours
// d'avant). Mêmes classes que le vrai cadre (.dash-sidebar, .dash-header,
// .dash-main) : même place, même largeur, rien ne bouge à l'arrivée du vrai
// menu. Composant serveur sans donnée ni JavaScript : utilisé aussi par la
// page statique /ouverture (lancement de l'app installée).
import JmLogo from '@/components/JmLogo'
import DashboardLoading from '@/app/dashboard/loading'

// Groupes du menu : un titre puis les lignes (largeurs variées, plus naturel)
const MENU: Array<number[]> = [[72, 58, 66, 80], [64, 70, 84], [60, 74], [82, 62]]

export default function ShellSkeleton() {
  return (
    <div style={styles.layout} className="dash-layout" role="status" aria-live="polite" aria-busy="true">
      <span style={styles.srOnly}>Chargement de ton espace</span>
      <aside style={styles.sidebar} className="dash-sidebar" aria-hidden="true">
        <div style={styles.logoWrap}>
          <div style={styles.logoIcon}><JmLogo size={20} /></div>
          <span style={styles.logoText}>Jason <em style={{ color: 'var(--accent-text)', fontStyle: 'italic' }}>Marinho</em></span>
        </div>
        <div style={styles.nav}>
          {MENU.map((rows, g) => (
            <div key={g} style={{ marginBottom: 18 }}>
              <div className="jm-skel" style={{ ...styles.label, width: 34 + g * 9 }} />
              {rows.map((w, i) => (
                <div key={i} style={styles.item}>
                  <div className="jm-skel" style={styles.icon} />
                  <div className="jm-skel" style={{ height: 11, width: `${w}%`, maxWidth: 150 }} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div style={styles.user}>
          <div className="jm-skel" style={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, overflow: 'hidden' }}>
            <div className="jm-skel" style={{ height: 10, width: '70%' }} />
            <div className="jm-skel" style={{ height: 8, width: '45%' }} />
          </div>
        </div>
      </aside>
      <header style={styles.header} className="dash-header" aria-hidden="true">
        <div className="jm-skel" style={{ height: 16, width: 110 }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <div className="jm-skel" style={styles.round} />
          <div className="jm-skel" style={styles.round} />
        </div>
      </header>
      <main style={styles.main} className="dash-main" aria-hidden="true">
        <DashboardLoading />
      </main>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  layout: { display: 'flex', minHeight: '100svh' },
  srOnly: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' },
  // Mêmes réglages que Sidebar.tsx (styles.sidebar)
  sidebar: { position: 'fixed', top: 0, left: 0, width: 'var(--sidebar-w)', display: 'flex', flexDirection: 'column', zIndex: 99, overflow: 'hidden' },
  logoWrap: { display: 'flex', alignItems: 'center', gap: 10, padding: '20px 20px 16px', borderBottom: '1px solid var(--nav-border)', whiteSpace: 'nowrap' },
  logoIcon: { width: 34, height: 34, flexShrink: 0, background: 'rgba(0,76,63,0.5)', border: '1px solid var(--accent-border)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: 'var(--font-fraunces), serif', fontSize: 15, fontWeight: 600, color: 'var(--text)' },
  nav: { flex: '1 1 0', padding: '18px 16px', overflow: 'hidden' },
  label: { height: 8, marginBottom: 12, marginLeft: 4 },
  item: { display: 'flex', alignItems: 'center', gap: 12, padding: '7px 4px' },
  icon: { width: 18, height: 18, borderRadius: 6, flexShrink: 0 },
  user: { display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderTop: '1px solid var(--nav-border)' },
  // Mêmes réglages que Header.tsx (styles.header)
  header: { position: 'fixed', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 clamp(16px,3vw,32px)', zIndex: 90 },
  round: { width: 34, height: 34, borderRadius: 10 },
  main: { flex: 1, minWidth: 0, overflowX: 'hidden' },
}
