// Écran d'attente au logo seul (05/12/2026, Jason : « si un écran d'attente
// reste nécessaire, garde seulement le logo, avec une animation discrète »).
// Ne sert plus qu'au passage mode admin / mode hôte (Sidebar.tsx), quand la
// page d'arrivée tarde plus de 0,45 s. L'ouverture de l'app et le premier
// chargement montrent maintenant le cadre du tableau de bord avec des blocs
// gris (ShellSkeleton.tsx). Avant : plein écran vert, dessin de maison et
// messages « Encore un instant… », retiré à la demande de Jason.
// Composant serveur compatible, sans JavaScript (animations CSS seulement).
import InlineStyle from '@/components/ui/InlineStyle'

const CSS = `
.jm-splash{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:var(--bg)}
.jm-splash>img{width:56px;height:56px;border-radius:14px;animation:jmBreath 1.8s ease-in-out infinite}
@keyframes jmBreath{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.96)}}
.jm-splash--out{pointer-events:none;animation:jmVanish .3s ease forwards}
@keyframes jmVanish{to{opacity:0;visibility:hidden}}
.jm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion: reduce){.jm-splash>img{animation:none}}
`

export type SplashVariant = 'instant' | 'out'

export default function ShellFallback({
  message = 'Chargement…',
  variant = 'instant',
}: { message?: string; variant?: SplashVariant } = {}) {
  const out = variant === 'out'
  return (
    <div className={`jm-splash${out ? ' jm-splash--out' : ''}`} role={out ? undefined : 'status'} aria-live={out ? undefined : 'polite'} aria-hidden={out ? true : undefined}>
      <InlineStyle css={CSS} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon-192.png" alt="" width={56} height={56} />
      <span className="jm-sr">{message}</span>
    </div>
  )
}
