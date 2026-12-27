import Link from 'next/link'
import { WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { RUB_NOM, rubHref, type RubKey, type TraficData } from '@/lib/visibility/trafic'
import { DUREES, periodeEnClair } from '@/lib/visibility/semaines'
import Menu, { type MenuItem } from './Menu'
import { TF_CSS } from './trafic-css'

/** Cadre commun des 3 pages (visibilite, provenance, indexation) : menu, période, alertes. */
export default function Cadre({ d, rub, children }: { d: TraficData; rub: RubKey; children: React.ReactNode }) {
  const items = Object.fromEntries((Object.keys(RUB_NOM) as RubKey[]).map((k): [RubKey, MenuItem] => {
    const m = d.rubriques[k]?.menu
    const texte = k === 'conseils' ? (d.conseils.length ? `${d.conseils.length} à faire` : 'rien à faire') : k === 'direct' ? 'maintenant et aujourd’hui' : k === 'ensemble' ? 'ça monte, ça descend' : m?.texte
    return [k, { href: rubHref(k, d.duree), texte, gain: m?.gain }]
  })) as Record<RubKey, MenuItem>
  const p = d.periode
  return (
    <>
      <InlineStyle css={TF_CSS} />
      <div className="tf">
        <Menu actif={rub} items={items} />
        <div className="tf-main">
          {rub !== 'direct' && (
            <div className="tf-bar tf-12">
              <p>{p.days === 7 ? 'Semaine' : 'Quatre semaines,'} {periodeEnClair(p)}, comparée{p.days === 7 ? '' : 's'} à {p.days === 7 ? 'celle' : 'celles'} d’avant</p>
              <div className="tf-du" role="group" aria-label="Durée">
                {DUREES.map(x => (
                  <Link key={x.key} href={rubHref(rub, x.key)} prefetch={false} scroll={false} className={`tf-ch${x.key === d.duree ? ' on' : ''}`} aria-current={x.key === d.duree ? 'true' : undefined}>{x.label}</Link>
                ))}
              </div>
            </div>
          )}
          {d.alertes.google && rub !== 'controle' && (
            <Alerte>{d.alertes.google.reconnecter
              ? <>La connexion à Google a expiré : les chiffres de Google manquent. <Link href="/dashboard/admin/indexation">La refaire</Link></>
              : <>Google ne répond pas pour l’instant : ses chiffres manquent, le reste est à jour.</>}</Alerte>
          )}
          {d.alertes.visites && <Alerte>Mes mesures de visites ne répondent pas. Réessaie dans quelques minutes.</Alerte>}
          {d.alertes.autres.map(a => <Alerte key={a}>{a}</Alerte>)}
          {children}
        </div>
      </div>
    </>
  )
}

export function Alerte({ children }: { children: React.ReactNode }) {
  return <div role="status" className="tf-al tf-12"><WarningCircle size={20} weight="fill" style={{ flexShrink: 0, color: 'var(--ton-ambre)' }} /><span>{children}</span></div>
}
