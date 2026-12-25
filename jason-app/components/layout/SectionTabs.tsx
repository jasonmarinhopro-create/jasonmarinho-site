'use client'

/**
 * Onglets à l'intérieur d'une page (25/12/2026) : même allure que ceux de
 * l'en-tête (HubTabBar), pastille verte à icône jaune. Sur téléphone : tous
 * visibles, une ligne jusqu'à quatre (deux si les mots sont longs), sinon
 * trois par ligne ; rien à faire
 * défiler. Pour filtrer une liste, garder les pastilles `.hh-tabs`.
 */
export interface SectionTab<K extends string> {
  key: K
  label: string
  /** Nom plus court sur téléphone */
  court?: string
  Icon: React.ElementType
  /** Petit nombre à côté du nom (rien si 0) */
  n?: number
}

export default function SectionTabs<K extends string>({ tabs, value, onChange, label, style }: {
  tabs: SectionTab<K>[]; value: K; onChange: (k: K) => void; label: string; style?: React.CSSProperties
}) {
  // Quatre mots longs ne tiennent pas sur une ligne : deux par ligne, icône à côté
  const longs = tabs.length === 4 && tabs.some(t => (t.court ?? t.label).length > 10)
  const duo = tabs.length < 3 || longs
  const parLigne = duo ? 2 : Math.min(tabs.length, tabs.length === 4 ? 4 : 3)
  return (
    <div role="tablist" aria-label={label} className={`jm-stabs${duo ? ' duo' : ''}`} style={{ '--par-ligne': parLigne, ...style } as React.CSSProperties}>
      {tabs.map(({ key, label: l, court, Icon, n }) => {
        const on = key === value
        return (
          <button key={key} type="button" role="tab" aria-selected={on} onClick={() => onChange(key)} className={`jm-tab${on ? ' on' : ''}`}>
            <Icon size={20} weight={on ? 'fill' : 'regular'} />
            {court ? <><span className="jm-tab-long">{l}</span><span className="jm-tab-court">{court}</span></> : <span>{l}</span>}
            {!!n && <em>{n}</em>}
          </button>
        )
      })}
    </div>
  )
}
