// Fondu léger à chaque changement d'onglet de cet espace (30/11/2026) : le
// template est recréé à chaque page, le layout (et ses onglets) reste en place.
export default function HubTemplate({ children }: { children: React.ReactNode }) {
  return <div className="jm-page-in">{children}</div>
}
