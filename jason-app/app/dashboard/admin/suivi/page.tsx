// Résultats et avis (« Relances et avis » jusqu'au 26/12/2026, renommée car les
// relances se suivent dans le QG) : est-ce que les hôtes trouvent leur pro, et où
// ça bloque ? Maquette du 26/12/2026 validée par Jason.
// Coût : les chiffres (demandes, statuts chez les pros, mises en relation,
// avis, parrainages) sont lus une fois et gardés 10 minutes (tag admin-suivi,
// vidé par la modération) ; seuls les avis signalés sont relus à chaque fois.
import { unstable_cache } from 'next/cache'
import { requireAdmin } from '@/lib/admin/require-admin'
import { getServiceClient } from '@/lib/supabase/service'
import { allRows } from '@/lib/supabase/all-rows'
import { statsRelances, type StatRelance } from '@/lib/demandes/relance'
import { parcoursDemandes, plusGrossePerte, repartitionNotes, delaiTxt, type LigneSuivi } from '@/lib/demandes/suivi'
import { resumeAvis, noteFr } from '@/lib/avis/affichage'
import { MOTIFS_REFUS } from '@/lib/parrainage/regles'
import Link from 'next/link'
import { ArrowRight, CaretDown, Check, Clock, Hourglass, X } from '@phosphor-icons/react/dist/ssr'
import { HH_CSS } from '../../hub-css'
import { CARTES_CSS } from '../_ui/cartes-css'
import InlineStyle from '@/components/ui/InlineStyle'
import Moderation, { type AvisSignale } from './Moderation'

export const metadata = { title: 'Résultats et avis, admin' }
export const dynamic = 'force-dynamic'

const CATEGORIE: Record<string, string> = { photographe: 'Photographes', menage: 'Ménage', depannage: 'Dépannage' }
const CONTACTS: Record<string, string> = { photographe: 'photographer_contacts', menage: 'cleaner_contacts', depannage: 'depannage_contacts' }
const METIER_KIND: Record<string, string> = { photographer: 'Photographe', cleaner: 'Ménage', depannage: 'Dépannage' }
const jour = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', year: 'numeric' }) : '-'
const nf = (n: number) => n.toLocaleString('fr-FR')

const COURT: Record<string, string> = { recues: 'Reçues', envoyees: 'Envoyées à un pro', prises: 'Prises en charge', trouve: 'Pro trouvé', avis: 'Avis laissé' }
const PERDU: Record<string, string> = { envoyees: 'sans pro', prises: 'sans réponse', trouve: 'sans nouvelles', avis: 'sans avis' }

interface Fiche { id: string; full_name: string | null }
interface Parrainage { id: string; parrain_kind: string; parrain_fiche_id: string; filleul_kind: string; filleul_fiche_id: string; statut: string; refus_motif: string | null; created_at: string; paye_at: string | null; recompense: string | null; recompense_pct: number | null; recompense_motif: string | null }
type Ligne = LigneSuivi & { metier: string; ville: string }

/** Tout ce qui ne change pas d'une minute à l'autre, en une passe, gardé 10 minutes */
const chargerSuivi = unstable_cache(async () => {
  const db = getServiceClient()
  const [dem, mer, notes, parr] = await Promise.all([
    allRows<Ligne>(async (from, to) => await db.from('demandes_hotes').select('metier, ville, created_at, status, sent_to, relance_hote_at, hote_reponse, hote_reponse_at, host_closed_at').order('created_at').range(from, to)),
    allRows<{ avis_demande_at: string | null }>(async (from, to) => await db.from('mises_en_relation').select('avis_demande_at').order('confirmed_at').range(from, to)),
    allRows<{ note: number; statut: string }>(async (from, to) => await db.from('avis_pros').select('note, statut').order('created_at').range(from, to)),
    db.from('parrainages').select('id, parrain_kind, parrain_fiche_id, filleul_kind, filleul_fiche_id, statut, refus_motif, created_at, paye_at, recompense, recompense_pct, recompense_motif').order('created_at', { ascending: false }).limit(200),
  ])
  if (dem.error && !/relance_hote_at|hote_reponse|does not exist/.test(dem.error.message)) throw new Error(dem.error.message)

  // Statut de chaque demande chez les pros (lu pour « prise en charge » seulement, jamais le contenu)
  const statuts: Record<string, string> = {}
  await Promise.all(Object.entries(CONTACTS).map(async ([metier, table]) => {
    const ids = dem.rows.filter(r => r.metier === metier).flatMap(r => (r.sent_to ?? []).map(s => s.contact_id)).filter(Boolean) as string[]
    for (let i = 0; i < ids.length; i += 200) {
      const { data } = await db.from(table).select('id, status').in('id', ids.slice(i, i + 200))
      for (const x of (data ?? []) as Array<{ id: string; status: string }>) statuts[x.id] = x.status
    }
  }))

  const parrainages = (parr.data ?? []) as Parrainage[]
  const ids = [...new Set(parrainages.flatMap(p => [p.parrain_fiche_id, p.filleul_fiche_id]))]
  const noms: Record<string, string> = {}
  if (ids.length) {
    const { data } = await db.from('pros_fiches').select('id, full_name').in('id', ids)
    for (const f of (data ?? []) as Fiche[]) noms[f.id] = f.full_name || 'Sans nom'
  }
  return {
    migrationAbsente: !!dem.error,
    demandes: dem.rows,
    statuts,
    mer: { total: mer.rows.length, avisDemandes: mer.rows.filter(m => m.avis_demande_at).length },
    notes: notes.rows,
    parrainages,
    noms,
    lu: new Date().toISOString(),
  }
}, ['admin-suivi-v1'], { revalidate: 600, tags: ['admin-suivi'] })

export default async function SuiviPage() {
  await requireAdmin()
  const db = getServiceClient()
  const [d, signales] = await Promise.all([
    chargerSuivi(),
    db.from('avis_pros').select('id, note, commentaire, auteur, ville, pro_id, signalement_motif, signale_par, signale_at').eq('statut', 'signale').order('signale_at', { ascending: false }).limit(100),
  ])

  const statuts = new Map(Object.entries(d.statuts))
  const avisLaisses = d.notes.length
  const p = parcoursDemandes(d.demandes, statuts, avisLaisses, new Date())
  // Cinq étapes à l'écran : la relance et la réponse de l'hôte ne sont pas des étapes de la demande
  const etapes = p.etapes.filter(e => e.cle in COURT)
  const perte = plusGrossePerte(etapes)
  const nb = (cle: string) => p.etapes.find(e => e.cle === cle)?.n ?? 0
  const recues = nb('recues'), relancees = nb('relancees'), trouves = nb('trouve')
  const publies = d.notes.filter(n => n.statut === 'publie').map(n => n.note)
  const resume = resumeAvis(publies)
  const parVille = statsRelances(d.demandes, r => r.ville || 'Ville inconnue')
  const parCategorie = statsRelances(d.demandes, r => CATEGORIE[r.metier] ?? r.metier)

  const signIds = [...new Set((signales.data ?? []).map(a => a.pro_id as string))].filter(id => !d.noms[id])
  const nomsSign: Record<string, string> = { ...d.noms }
  if (signIds.length) {
    const { data } = await db.from('pros_fiches').select('id, full_name').in('id', signIds)
    for (const f of (data ?? []) as Fiche[]) nomsSign[f.id] = f.full_name || 'Sans nom'
  }
  const nom = (id: string) => nomsSign[id] || 'Fiche supprimée'
  const avisSignales: AvisSignale[] = (signales.data ?? []).map(a => ({
    id: a.id as string, note: a.note as number, commentaire: a.commentaire as string | null, auteur: a.auteur as string,
    pro: nom(a.pro_id as string), ville: a.ville as string, motif: a.signalement_motif as string | null, par: a.signale_par as string | null, le: jour(a.signale_at as string),
  }))

  const payes = d.parrainages.filter(x => x.paye_at).length
  const recompenses = d.parrainages.filter(x => x.recompense === 'accordee').length

  const versQg = <Link prefetch={false} className="hh-cta y" href="/dashboard/admin/qg">Voir les demandes <ArrowRight size={16} weight="bold" /></Link>
  const ouCaBloque = perte ? `Ça bloque surtout entre « ${perte.de.label.toLowerCase()} » et « ${perte.vers.label.toLowerCase()} » : ${nf(perte.de.n - perte.vers.n)} demande${perte.de.n - perte.vers.n > 1 ? 's' : ''} perdue${perte.de.n - perte.vers.n > 1 ? 's' : ''} en route.` : ''
  const n = avisSignales.length
  const hero = n
    ? { h: n > 1 ? <>{n} avis <em>à relire</em></> : <>Un avis <em>à relire</em></>, t: 'Quelqu’un conteste l’avis d’un hôte : tu le gardes ou tu le retires.', b: <a className="hh-cta y" href="#avis">Relire <ArrowRight size={16} weight="bold" /></a> }
    : trouves
      ? { h: <>{nf(trouves)} hôte{trouves > 1 ? 's' : ''} sur {nf(relancees)} {trouves > 1 ? 'ont' : 'a'} <em>trouvé {trouves > 1 ? 'leur' : 'son'} pro</em></>, t: ouCaBloque || 'Parmi les hôtes à qui j’ai demandé des nouvelles.', b: versQg }
      : recues
        ? { h: <>{nf(recues)} demande{recues > 1 ? 's' : ''} <em>reçue{recues > 1 ? 's' : ''}</em></>, t: `Aucun hôte n’a encore dit avoir trouvé son pro. ${ouCaBloque}`.trim(), b: versQg }
        : { h: <>Pas encore <em>de demande</em></>, t: 'Dès les premières demandes, tu verras ici combien d’hôtes trouvent leur pro, et où ça bloque.', b: null }
  // Jamais de zéro seul : un chiffre s'affiche quand il dit quelque chose
  const chiffres = ([
    p.delaiReponseH !== null && ['Réponse des hôtes', delaiTxt(p.delaiReponseH), 'en général'],
    resume && ['Avis publiés', nf(resume.nombre), `moyenne ${noteFr(resume.moyenne)}`],
    p.relancesAVenir > 0 && ['Relances', nf(p.relancesAVenir), 'partent sous 48 h'],
    p.recues30 > 0 && ['Demandes', nf(p.recues30), 'sur 30 jours'],
  ].filter(Boolean) as string[][]).slice(0, 3)
  const montreAvis = n > 0 || avisLaisses > 0
  const reps = ([['trouve', 'Trouvé', Check], ['pas_encore', 'Pas encore', Clock], ['plus_besoin', 'Plus besoin', X], ['sans_reponse', 'Sans réponse', Hourglass]] as const).filter(([k]) => p.reponses[k] > 0)

  return (
    <div className="ac ac-page">
      <InlineStyle css={HH_CSS + CARTES_CSS} />
      <div className="ac-g">
        <section className="hh-c hh-hero lo">
          <div className="hh-hero-top"><h1 className="hh-h1">{hero.h}</h1><p className="hh-lead">{hero.t}</p>{hero.b}</div>
          {chiffres.length > 0 && <div className="hh-hstats" style={{ gridTemplateColumns: `repeat(${chiffres.length},minmax(0,1fr))` }}>{chiffres.map(c => <div key={c[0]}><small>{c[0]}</small><b>{c[1]}</b><i>{c[2]}</i></div>)}</div>}
        </section>

        {recues > 0 && (
          <section className={`hh-c${montreAvis ? ' s2' : ''}`}>
            <h2 className="ac-t">Le chemin d’une demande</h2>
            <div className="ac-fu">
              {etapes.map((e, i) => {
                const perdu = i ? etapes[i - 1].n - e.n : 0
                return (
                  <div key={e.cle} className={perte?.vers.cle === e.cle ? 'lk' : undefined}>
                    <span>{COURT[e.cle] ?? e.label}</span>
                    <span className="ba"><i style={{ width: `${(e.n / recues) * 100}%` }} /></span>
                    <b>{nf(e.n)}</b>
                    <span className="p">{perdu > 0 ? `${nf(perdu)} ${PERDU[e.cle]}` : ''}</span>
                  </div>
                )
              })}
            </div>
            {perte && <p className="ac-n push">En jaune, l’endroit où tu en perds le plus.</p>}
          </section>
        )}

        {montreAvis && (
          <section id="avis" className={`hh-c${recues > 0 ? ' s2' : ''}`} style={{ scrollMarginTop: 80 }}>
            <h2 className="ac-t">Avis des hôtes</h2>
            {resume && <div className="hh-big">{noteFr(resume.moyenne)}<small>sur 5, {nf(resume.nombre)} avis publié{resume.nombre > 1 ? 's' : ''}</small></div>}
            {n ? <Moderation avis={avisSignales} /> : <p className="ac-n" style={{ marginTop: 10 }}>Aucun avis contesté.</p>}
          </section>
        )}

        {reps.length > 0 && (
          <section className={`hh-c${d.parrainages.length ? ' s2' : ''}`}>
            <h2 className="ac-t">Réponses à tes relances</h2>
            <div style={{ marginTop: 6 }}>{reps.map(([k, l, Icon]) => <div key={k} className="ac-r"><span className="ac-ic"><Icon size={17} /></span><span className="x"><b>{l}</b></span><span className="ac-tag">{nf(p.reponses[k])} hôte{p.reponses[k] > 1 ? 's' : ''}</span></div>)}</div>
          </section>
        )}

        {d.parrainages.length > 0 && (
          <section className={`hh-c${reps.length ? ' s2' : ''}`}>
            <h2 className="ac-t">Parrainages entre pros</h2>
            <div className="hh-big">{nf(d.parrainages.length)}<small>pro{d.parrainages.length > 1 ? 's' : ''} parrainé{d.parrainages.length > 1 ? 's' : ''}</small></div>
            <p className="ac-n push">{[payes && `${nf(payes)} ${payes > 1 ? 'ont' : 'a'} payé sa fiche`.replace('ont payé sa', 'ont payé leur'), recompenses && `${nf(recompenses)} réduction${recompenses > 1 ? 's' : ''} accordée${recompenses > 1 ? 's' : ''}`].filter(Boolean).join(', ') || 'Aucun n’a encore payé sa fiche.'}</p>
          </section>
        )}

        {d.parrainages.length > 0 && (
          <details className="ac-f">
            <summary><span>Le détail des parrainages</span><small>qui a parrainé qui</small><CaretDown className="car" size={16} /></summary>
            <div>
              {d.parrainages.map(x => (
                <div key={x.id} className="ac-r">
                  <span className="x"><b>{d.noms[x.parrain_fiche_id] ?? 'Fiche supprimée'} a parrainé {d.noms[x.filleul_fiche_id] ?? 'une fiche supprimée'}</b>
                    <small>{METIER_KIND[x.filleul_kind] ?? x.filleul_kind}, inscrit le {jour(x.created_at)}{x.statut === 'refuse' ? `, refusé : ${MOTIFS_REFUS[x.refus_motif ?? ''] ?? x.refus_motif}` : x.paye_at ? `, payé le ${jour(x.paye_at)}` : ''}{x.recompense === 'refusee' ? `, réduction refusée : ${MOTIFS_REFUS[x.recompense_motif ?? ''] ?? x.recompense_motif}` : ''}</small></span>
                  {x.recompense === 'accordee' ? <span className="ac-tag">{x.recompense_pct} % de réduction</span> : x.recompense === 'plafond' ? <span className="ac-tag">plafond atteint</span> : null}
                </div>
              ))}
            </div>
          </details>
        )}

        {parCategorie.length > 0 && (
          <details className="ac-f">
            <summary><span>Par ville et par métier</span><small>combien d’hôtes relancés ont trouvé</small><CaretDown className="car" size={16} /></summary>
            <div><TableStats rows={[...parCategorie, ...parVille]} /></div>
          </details>
        )}
      </div>
    </div>
  )
}

function TableStats({ rows }: { rows: StatRelance[] }) {
  return (
    <table className="ac-table"><tbody>
      {rows.map(r => <tr key={r.cle}><td>{r.cle}</td><td>{r.trouves ? `${r.trouves} trouvé${r.trouves > 1 ? 's' : ''}` : 'aucun trouvé'} sur {r.relancees}{r.reponses < r.relancees ? `, ${r.relancees - r.reponses} sans réponse` : ''}</td></tr>)}
    </tbody></table>
  )
}
