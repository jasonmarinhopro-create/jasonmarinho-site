// Fondu léger du contenu à chaque changement de page du dashboard
// (30/11/2026, Jason : « des animations smooth pour que ce soit plus fluide »).
// Un template est recréé à chaque navigation, contrairement au layout :
// l'animation se rejoue donc sur chaque nouvelle page, pas sur les clics
// qui restent sur la même page. Le menu et l'en-tête (layout) ne bougent pas.
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return <div className="jm-page-in">{children}</div>
}
