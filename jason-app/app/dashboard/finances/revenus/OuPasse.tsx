'use client'

// « Où passe ton argent » (25/12/2026) : de ce qu'ont payé les voyageurs à ce
// qui est vraiment à l'hôte. Chaque ligne s'ouvre pour son détail.
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr'
import { Tete } from '@/components/mf/mf'
import { CANAL_LABEL } from '@/lib/finances/engine'
import { chargeCategory } from '@/lib/finances/categories'
import { impotsSur, type Argent } from '@/lib/finances/reste'
import { reglerLogement, reglerTaux } from '../reglages-actions'
import Montant from '../_ui/Montant'
import { eur, signe } from '../_ui/ui'
import { useTranche } from './petits'

const pc = (n: number) => `${String(Math.round(n * 10) / 10).replace('.', ',')} %`

export interface Impot { base: number | null; pourquoi: string; micro: boolean }

/** Grand chiffre du bloc vert : la tranche d'impôt est gardée dans le téléphone */
export function VraiReste({ avant, base, plus, periode }: { avant: number; base: number | null; plus: number; periode: string }) {
  const [tmi] = useTranche()
  const n = avant + plus - (base === null ? 0 : impotsSur(base, tmi))
  return (
    <>
      <div className="mf-lab">{periode}, {n < 0 ? 'il te manque' : base === null ? 'il te reste avant impôts' : 'il te reste vraiment'}</div>
      <div className="mf-xl">{eur(Math.abs(n))}</div>
    </>
  )
}

export default function OuPasse({ a, impot, honoraires, taux, aEncaisser, menages, logement, journal, creditId }: {
  a: Argent; impot: Impot; honoraires: number
  taux: Partial<Record<string, number>>
  aEncaisser: number
  /** Ménages pas notés, comptés au coût écrit une fois */
  menages: { nb: number; montant: number }
  /** Logement affiché : sa rentabilité sur 12 mois */
  logement: { id: string; achat: number | null; rapport12: number; complet: boolean } | null
  journal: string
  /** Crédit dont le capital manque */
  creditId: string | null
}) {
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [tmi] = useTranche()
  const t = impot.base === null ? 0 : impotsSur(impot.base, tmi)
  const fin = a.avantImpots - t + honoraires

  const renta = logement && (
    <div style={{ display: 'grid', gap: 8 }}>
      {logement.achat && logement.rapport12 > 0 && <span><b style={{ fontWeight: 600, color: 'var(--text)' }}>{pc(logement.rapport12 / logement.achat * 100)} du prix d&apos;achat</b> rapporté {logement.complet ? 'en 12 mois' : 'depuis tes premiers séjours notés'}, avant crédit et impôts.</span>}
      <Montant label="Prix d’achat du logement" valeur={logement.achat} placeholder="150 000" suffixe="€" largeur={130} bouton={logement.achat ? 'Changer' : 'Voir la rentabilité'} enregistrer={n => reglerLogement(logement.id, { achat: n })} />
    </div>
  )

  let v = 0
  const lignes: Array<{ k: string; nom: string; de: number; a: number; montant: number; cls?: string; detail: React.ReactNode }> = []
  const pousser = (k: string, nom: string, montant: number, detail: React.ReactNode, cls?: string) => {
    lignes.push({ k, nom, montant, de: v, a: v + montant, detail, cls }); v += montant
  }
  pousser('recu', 'Payé par tes voyageurs', a.recu, (
    <>
      <div className="mf-dt">{a.parCanal.map(c => <div key={c.canal}><b>{eur(c.brut)}</b>{c.canal === 'direct' ? 'en direct' : c.canal === 'autre' ? 'notés à la main' : `par ${CANAL_LABEL[c.canal]}`}</div>)}</div>
      {aEncaisser > 0 && <Link prefetch={false} href="/dashboard/contrats?onglet=paiements" className="mf-lk">Dont {eur(aEncaisser)} de paiements en ligne attendus<ArrowRight size={15} /></Link>}
    </>
  ), 'deb')
  const plateformes = a.parCanal.filter(c => ['airbnb', 'booking', 'vrbo'].includes(c.canal))
  if (a.plateformes > 0 || plateformes.some(c => c.inconnue > 0)) pousser('plat', 'Plateformes', -a.plateformes, (
    <>
      {plateformes.map(c => (
        <div key={c.canal} style={{ display: 'grid', gap: 8 }}>
          <span>{c.inconnue > 0
            ? `${CANAL_LABEL[c.canal]} : je ne connais pas son taux. Écris-le une fois, je le compte partout.`
            : c.estimee ? `${CANAL_LABEL[c.canal]} garde ${pc(taux[c.canal] ?? 0)} de ce que paie le voyageur. Je le calcule tout seul, tu n’as rien à écrire.`
            : `${CANAL_LABEL[c.canal]} : la commission vient de ce que tu as écrit ou importé.`}</span>
          {(c.estimee || c.inconnue > 0) && <Montant label="Le taux de ton relevé" valeur={taux[c.canal] ?? null} placeholder="15" suffixe="%" largeur={84} bouton={c.inconnue > 0 ? 'Garder' : 'Changer mon taux'} zeroOk enregistrer={n => reglerTaux(c.canal as 'airbnb' | 'booking' | 'vrbo', n)} />}
        </div>
      ))}
      <span>Un montant écrit ou importé remplace toujours le calcul. En direct, tout est pour toi.</span>
    </>
  ))
  if (a.depenses > 0) pousser('dep', 'Dépenses', -a.depenses, (
    <>
      <div className="mf-dt">{a.parCategorie.map(c => <div key={c.categorie}><b>{eur(c.montant)}</b>{chargeCategory(c.categorie).label.toLowerCase()}</div>)}</div>
      {menages.nb > 0 && <span>Dont {eur(menages.montant)} pour {menages.nb} ménage{menages.nb > 1 ? 's' : ''} que tu n&apos;as pas noté{menages.nb > 1 ? 's' : ''}, au prix que tu m&apos;as donné. Une dépense notée le remplace.</span>}
      <Link prefetch={false} href={journal} className="mf-lk">Voir mes dépenses<ArrowRight size={15} /></Link>
      {a.credit === 0 && renta}
    </>
  ))
  if (a.credit > 0) pousser('credit', 'Crédit', -a.credit, (
    <>
      <div className="mf-dt">
        {a.interets > 0 && <div><b>{eur(a.interets)}</b>{a.capital > 0 || a.capitalInconnu ? 'd’intérêts, perdus pour toi' : 'de mensualités'}</div>}
        {a.capital > 0 && <div><b>{eur(a.capital)}</b>de capital, ton logement qui se paie</div>}
      </div>
      {a.capitalInconnu && <span>Il manque le capital que tu rembourses : il te reste donc un peu moins que ce chiffre. {creditId && <Link prefetch={false} href={`/dashboard/finances/journal?ouvrir=${creditId}`} style={{ color: 'var(--accent-text)', fontWeight: 600 }}>L’ajouter</Link>}</span>}
      {renta}
    </>
  ))
  if (t > 0) pousser('impots', 'Impôts à garder', -t, (
    <>
      <span>{impot.pourquoi} Le reste compte à {Math.round(tmi * 100)} % d&apos;impôt et 18,6 % de prélèvements sociaux, sur ce que tu as déjà reçu. C&apos;est une estimation.</span>
      <Link prefetch={false} href="/dashboard/finances/fiscalite" className="mf-lk">Changer ma tranche<ArrowRight size={15} /></Link>
    </>
  ))
  if (honoraires > 0) pousser('hono', 'Tes honoraires', honoraires, <span>Ce que tu gagnes en gérant les logements de tes propriétaires. Leur impôt n&apos;est pas compté ici : c&apos;est une autre activité, déclarée à part.</span>, 'deb')

  const bornes = [0, fin, ...lignes.flatMap(l => [l.de, l.a])]
  const min = Math.min(...bornes), max = Math.max(1, ...bornes), P = (x: number) => ((x - min) / (max - min)) * 100
  const barre = (x: number, y: number) => <span className="t" aria-hidden><i style={{ left: `${P(Math.min(x, y))}%`, width: `${Math.max(0.8, Math.abs(P(x) - P(y)))}%` }} /></span>
  return (
    <section className="mf-c">
      <Tete t="Où passe ton argent" />
      <div className="mf-ca">
        {lignes.map(l => [
          <button key={l.k} type="button" className={l.cls} aria-expanded={ouvert === l.k} onClick={() => setOuvert(ouvert === l.k ? null : l.k)}>
            <span>{l.nom}</span>{barre(l.de, l.a)}<b>{signe(l.montant)}</b>{ouvert === l.k ? <CaretUp size={15} /> : <CaretDown size={15} />}
          </button>,
          ouvert === l.k && <div key={`${l.k}-d`} className="de">{l.detail}</div>,
        ])}
        <div className="fin"><span style={{ fontWeight: 600 }}>{impot.base === null ? 'À toi, avant impôts' : 'Vraiment à toi'}</span>{barre(0, fin)}<b>{signe(fin)}</b></div>
      </div>
      {impot.base === null && <small>{impot.pourquoi}</small>}
    </section>
  )
}
