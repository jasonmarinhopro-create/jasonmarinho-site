import Link from 'next/link'
import { ArrowUp, ArrowDown } from '@phosphor-icons/react/dist/ssr'
import { rubHref, type Chiffre, type Mouvement, type TraficData } from '@/lib/visibility/trafic'
import { fmtInt } from '@/lib/visibility/admin-rules'
import { Conseils, Nombre } from './parts'

const RIEN: Record<string, string> = { visiteurs: 'Personne encore', inscrits: 'Aucun cette fois', pagespros: 'Aucune cette fois', partenaires: 'Aucun cette fois' }
const comparer = (c: Chiffre) => {
  if (c.n === null || c.avant === null) return ''
  const g = c.n - c.avant
  return g > 0 ? `${fmtInt(g)} de plus` : g < 0 ? `${fmtInt(-g)} de moins` : 'pareil qu’avant'
}

export default function Accueil({ d }: { d: TraficData }) {
  // Deux cartes côte à côte de hauteur proche : pas de grand vide quand un sens a peu de lignes
  const max = Math.max(3, Math.min(d.monte.length, d.descend.length) + 1)
  return (
    <>
      <div className="tf-4k tf-12">
        {d.chiffres.map((c, i) => (
          <Link key={c.key} href={rubHref(c.key, d.duree)} prefetch={false} className={`tf-c tf-k${i ? '' : ' tf-hero'}`}>
            <span>{c.nom}</span>
            {c.n ? <b>{fmtInt(c.n)}</b> : <b className="rien">{c.n === null ? 'Pas de réponse' : RIEN[c.key]}</b>}
            <small>{comparer(c)}</small>
          </Link>
        ))}
      </div>
      <Liste titre="Ça monte" sens="u" l={d.monte.slice(0, max)} d={d} vide="Rien n’a vraiment monté. Les écarts de une ou deux personnes ne sont pas montrés." />
      <Liste titre="Ça descend" sens="b" l={d.descend.slice(0, max)} d={d} vide="Rien n’a vraiment baissé. Bonne nouvelle." />
      {d.conseils.length > 0 && (
        <section className="tf-c tf-12 tf-court">
          <h2 className="tf-h">Mes conseils{d.conseils.length > 3 && <Link href={rubHref('conseils', d.duree)} prefetch={false}>Voir les {d.conseils.length}</Link>}</h2>
          <Conseils l={d.conseils.slice(0, 3)} />
        </section>
      )}
    </>
  )
}

function Liste({ titre, sens, l, d, vide }: { titre: string; sens: 'u' | 'b'; l: Mouvement[]; d: TraficData; vide: string }) {
  return (
    <section className="tf-c tf-6 tf-court">
      <h2 className="tf-h"><i className={sens}>{sens === 'u' ? <ArrowUp size={16} weight="bold" /> : <ArrowDown size={16} weight="bold" />}</i>{titre}</h2>
      {l.length ? l.map(x => (
        <Link key={`${x.rub}-${x.id}`} href={rubHref(x.rub, d.duree)} prefetch={false} className="tf-l"><b>{x.nom}</b><small>{x.type}</small><Nombre l={x} /></Link>
      )) : <p className="tf-txt">{vide}</p>}
    </section>
  )
}
