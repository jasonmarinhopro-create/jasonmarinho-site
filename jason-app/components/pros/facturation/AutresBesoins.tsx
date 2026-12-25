// « Et pour le reste de ton activité ? » (25/12/2026) : trois partenaires utiles
// à un pro, sous l'outil de facturation. Pas d'assurance : aucun partenaire.
import { ArrowUpRight, Lightbulb } from '@phosphor-icons/react/dist/ssr'
import { CONSEILS } from '@/lib/ecosysteme/besoins'

const LIGNES: Array<[string, string, string]> = [
  ['shine', 'Séparer ton argent', 'Un compte pro dès 0 €, pour démarrer sans frais fixes'],
  ['legalplace', 'Passer en société', 'Tes statuts en ligne, réduction avec JASON15'],
  ['tricolores', 'Garder ton adresse privée', 'Une adresse pour ta société, -11 % avec GUIDHOTE11'],
]

export default function AutresBesoins() {
  return (
    <section className="jr-c">
      <h2>Et pour le reste de ton activité&nbsp;?</h2>
      <div style={{ marginTop: 8 }}>
        {LIGNES.map(([k, titre, texte]) => {
          const c = CONSEILS[k]
          return (
            <a key={k} className="sx-pt" href={c.href} target="_blank" rel="sponsored noopener">
              <i style={{ background: c.couleur }} aria-hidden="true">{c.nom.replace(/^Les /, '')[0]}</i>
              <span className="sx-x">{titre}<small>{c.nom}. {texte}</small></span>
              <ArrowUpRight size={17} />
            </a>
          )
        })}
      </div>
      <p className="sx-su" style={{ fontSize: 13 }}>Liens affiliés : je peux toucher une commission, tu ne paies pas plus cher.</p>
      <p className="sx-su" style={{ display: 'flex', gap: 10, marginTop: 12 }}><Lightbulb size={18} color="var(--accent-text)" style={{ flexShrink: 0 }} /><span>Tu te lances en micro-entreprise ? L&apos;inscription est gratuite sur le <a href="https://formalites.entreprises.gouv.fr" target="_blank" rel="noopener" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>site officiel</a>.</span></p>
    </section>
  )
}
