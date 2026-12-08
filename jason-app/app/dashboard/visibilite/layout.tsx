import VisibiliteTabBar from './VisibiliteTabBar'

// Titre du hub affiché par l'en-tête du dashboard (Header.tsx) : ici seulement
// les onglets, chaque page garde sa propre introduction. Le bandeau Guide LCD
// est rendu par chaque page, dans ses blocs (08/12/2026 : dans le layout, il
// apparaissait seul pendant le chargement de la page).
export default function VisibiliteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <VisibiliteTabBar />
      {children}
    </div>
  )
}
