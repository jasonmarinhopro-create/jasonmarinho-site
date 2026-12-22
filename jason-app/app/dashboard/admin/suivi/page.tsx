// Relances et avis (06/12/2026, refaite le 07/12/2026, Jason : « encore un
// bug dans les écartements », « un suivi un peu plus poussé sans trop abuser
// des appels »). Règle des blocs (docs/claude/conventions.md, « Trois blocs ») :
// blocs blancs à 10 px, titre Fraunces dans le 1er bloc, plus de HubHero ni de
// cartes bordées dans un bloc.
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
import { cardTitle, cardHead } from '@/lib/ui/surface'
import RelativeTime from '@/components/ui/RelativeTime'
import InlineStyle from '@/components/ui/InlineStyle'
import Moderation, { type AvisSignale } from './Moderation'

export const metadata = { title: 'Relances et avis, admin' }
export const dynamic = 'force-dynamic'

const CATEGORIE: Record<string, string> = { photographe: 'Photographes', menage: 'Ménage', depannage: 'Dépannage' }
const CONTACTS: Record<string, string> = { photographe: 'photographer_contacts', menage: 'cleaner_contacts', depannage: 'depannage_contacts' }
const METIER_KIND: Record<string, string> = { photographer: 'Photographe', cleaner: 'Ménage', depannage: 'Dépannage' }
const jour = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', year: 'numeric' }) : '-'
const pctTxt = (v: number | null) => v === null ? '-' : `${v} %`
const part = (a: number, b: number) => b ? `${Math.round((a / b) * 100)} %` : '-'
const nf = (n: number) => n.toLocaleString('fr-FR')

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
  const perte = plusGrossePerte(p.etapes)
  const [recues, envoyees, prises, relancees, repondu, trouves] = p.etapes.map(e => e.n)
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
  const refuses = d.parrainages.filter(x => x.statut === 'refuse').length
  const recompenses = d.parrainages.filter(x => x.recompense === 'accordee').length

  const aRetenir = recues === 0
    ? 'Aucune demande pour le moment : les chiffres se rempliront avec les premières demandes de Trouver un pro.'
    : perte
      ? `La plus grosse perte est entre « ${perte.de.label.toLowerCase()} » et « ${perte.vers.label.toLowerCase()} » : ${nf(perte.de.n - perte.vers.n)} sur ${nf(perte.de.n)} (${Math.round(perte.perte * 100)} %).`
      : `${nf(trouves)} hôte${trouves > 1 ? 's ont' : ' a'} trouvé son pro sur ${nf(recues)} demande${recues > 1 ? 's' : ''}.`
  const max = Math.max(1, recues)

  return (
    <div style={st.page}>
      <InlineStyle css={CSS} />
      {d.migrationAbsente && <p className="jm-block" style={st.alerte}>La migration 209 n’est pas encore appliquée : les chiffres des relances apparaîtront après son passage.</p>}

      <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <header style={st.hello}>
          <div style={{ minWidth: 0, flex: '1 1 320px' }}>
            <h1 style={st.h1}>Relances et avis</h1>
            <p style={st.sub}>Ce que deviennent les demandes de Trouver un pro : envoi aux pros, relance des hôtes à 48 h, mises en relation et avis vérifiés.</p>
          </div>
          <p style={st.maj}>Chiffres du <RelativeTime iso={d.lu} />, recalculés toutes les 10 minutes</p>
        </header>
        <div className="jm-strip">
          <div><span style={st.k}>Demandes reçues</span><span style={st.v}>{nf(recues)}</span><span style={st.s}>dont {nf(p.recues30)} en 30 jours</span></div>
          <div><span style={st.k}>Prises en charge par un pro</span><span style={st.v}>{part(prises, envoyees)}</span><span style={st.s}>{nf(prises)} sur {nf(envoyees)} envoyées</span></div>
          <div><span style={st.k}>Pro trouvé</span><span style={st.v}>{part(trouves, relancees)}</span><span style={st.s}>des hôtes relancés ({nf(trouves)} sur {nf(relancees)})</span></div>
          <div><span style={st.k}>Avis publiés</span><span style={st.v}>{nf(resume?.nombre ?? 0)}</span><span style={st.s}>{resume ? `moyenne ${noteFr(resume.moyenne)} / 5` : 'aucun pour le moment'}</span></div>
        </div>
      </section>

      <section className="jm-block">
        <div style={cardHead}><h2 style={cardTitle}>Le parcours d’une demande</h2><span style={st.s}>depuis le début (les demandes sont gardées 12 mois)</span></div>
        <ol style={st.funnel}>
          {p.etapes.map((e, i) => {
            const prev = i ? p.etapes[i - 1].n : null
            const fort = perte?.vers.cle === e.cle
            return (
              <li key={e.cle} className="sv-step">
                <span style={st.stepL}>{e.label}</span>
                <span style={st.track}><i style={{ ...st.fill, width: `${(e.n / max) * 100}%`, background: fort ? '#E0A800' : 'var(--accent-text)' }} /></span>
                <span style={st.stepN}>{nf(e.n)}</span>
                <span style={{ ...st.stepP, color: fort ? 'var(--ton-ambre)' : 'var(--text-3)' }}>{prev === null ? '' : part(e.n, prev)}</span>
              </li>
            )
          })}
        </ol>
        <p style={st.insight}><strong>À retenir :</strong> {aRetenir}</p>
        <div className="sv-facts">
          <div><span style={st.k}>Réponses à la relance</span>
            <span style={st.split}>
              {[['trouve', 'Trouvé', 'var(--accent-text)'], ['pas_encore', 'Pas encore', '#E0A800'], ['plus_besoin', 'Plus besoin', 'var(--text-3)'], ['sans_reponse', 'Sans réponse', 'var(--line-soft)']].map(([k, l, c]) => {
                const n = p.reponses[k as keyof typeof p.reponses]
                return n ? <i key={k} title={`${l} : ${n}`} style={{ flex: n, background: c }} /> : null
              })}
            </span>
            <span style={st.s}>{nf(p.reponses.trouve)} trouvé, {nf(p.reponses.pas_encore)} pas encore, {nf(p.reponses.plus_besoin)} plus besoin, {nf(p.reponses.sans_reponse)} sans réponse</span>
          </div>
          <div><span style={st.k}>Délai de réponse des hôtes</span><span style={st.fv}>{delaiTxt(p.delaiReponseH)}</span><span style={st.s}>médiane après la relance ({nf(repondu)} réponse{repondu > 1 ? 's' : ''})</span></div>
          <div><span style={st.k}>Relances à venir</span><span style={st.fv}>{nf(p.relancesAVenir)}</span><span style={st.s}>demandes de moins de 48 h encore ouvertes</span></div>
          <div><span style={st.k}>Sans pro dans la zone</span><span style={st.fv}>{nf(p.sansPro)}</span><span style={st.s}>à transmettre depuis le QG</span></div>
        </div>
      </section>

      <div className="jm-cols2">
        <section className="jm-block">
          <div style={cardHead}><h2 style={cardTitle}>Par métier et par ville</h2><span style={st.s}>hôtes relancés</span></div>
          <TableStats rows={parCategorie} titre="Métier" />
          <div style={{ height: 18 }} />
          <TableStats rows={parVille} titre="Ville" />
        </section>
        <section className="jm-block">
          <div style={cardHead}><h2 style={cardTitle}>Avis</h2>{avisSignales.length > 0 && <span style={st.badge}>{avisSignales.length} à relire</span>}</div>
          <div className="jm-secs" style={{ marginTop: 10 }}>
            <div>
              <h3 style={st.h3}>Avis signalés à relire</h3>
              <Moderation avis={avisSignales} />
            </div>
            <div>
              <h3 style={st.h3}>Des mises en relation aux avis</h3>
              <p style={st.line}>{nf(d.mer.total)} mise{d.mer.total > 1 ? 's' : ''} en relation, {nf(d.mer.avisDemandes)} avis demandé{d.mer.avisDemandes > 1 ? 's' : ''}, {nf(avisLaisses)} laissé{avisLaisses > 1 ? 's' : ''} ({part(avisLaisses, d.mer.avisDemandes)} des demandes d’avis).</p>
            </div>
            {publies.length > 0 && (
              <div>
                <h3 style={st.h3}>Notes des avis publiés</h3>
                {repartitionNotes(publies).map(r => (
                  <div key={r.note} style={st.noteRow}>
                    <span style={{ width: 26, color: 'var(--text-2)' }}>{r.note} ★</span>
                    <span style={st.track}><i style={{ ...st.fill, width: `${(r.n / publies.length) * 100}%`, background: '#E0A800' }} /></span>
                    <span style={{ width: 28, textAlign: 'right' }}>{r.n}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="jm-block">
        <div style={cardHead}><h2 style={cardTitle}>Parrainages entre pros</h2>
          <span style={st.s}>{d.parrainages.length ? `${nf(d.parrainages.length)} inscrit${d.parrainages.length > 1 ? 's' : ''}, ${nf(payes)} payé${payes > 1 ? 's' : ''}, ${nf(refuses)} refusé${refuses > 1 ? 's' : ''}, ${nf(recompenses)} réduction${recompenses > 1 ? 's' : ''} accordée${recompenses > 1 ? 's' : ''}` : ''}</span>
        </div>
        {!d.parrainages.length ? <p style={st.vide}>Aucun parrainage pour le moment.</p> : (
          <div style={st.tableWrap}>
            <table style={st.table}>
              <thead><tr>{['Parrain', 'Filleul', 'Inscrit le', 'Payé le', 'Récompense'].map(h => <th key={h} style={st.th}>{h}</th>)}</tr></thead>
              <tbody>
                {d.parrainages.map(x => (
                  <tr key={x.id}>
                    <td style={st.td}>{d.noms[x.parrain_fiche_id] ?? 'Fiche supprimée'} <span style={st.s}>({METIER_KIND[x.parrain_kind] ?? x.parrain_kind})</span></td>
                    <td style={st.td}>{d.noms[x.filleul_fiche_id] ?? 'Fiche supprimée'} <span style={st.s}>({METIER_KIND[x.filleul_kind] ?? x.filleul_kind})</span></td>
                    <td style={st.td}>{jour(x.created_at)}</td>
                    <td style={st.td}>{x.statut === 'refuse' ? <span style={st.s}>Refusé : {MOTIFS_REFUS[x.refus_motif ?? ''] ?? x.refus_motif}</span> : jour(x.paye_at)}</td>
                    <td style={st.td}>{x.recompense === 'accordee' ? `-${x.recompense_pct} % au parrain` : x.recompense === 'plafond' ? 'Plafond atteint' : x.recompense === 'refusee' ? <span style={st.s}>Refusée : {MOTIFS_REFUS[x.recompense_motif ?? ''] ?? x.recompense_motif}</span> : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function TableStats({ rows, titre }: { rows: StatRelance[]; titre: string }) {
  if (!rows.length) return <p style={st.vide}>Aucune relance envoyée pour le moment.</p>
  return (
    <div style={st.tableWrap}>
      <table style={st.table}>
        <thead><tr>{[titre, 'Relances', 'Réponses', 'Trouvé', 'Taux de réponse', 'Réussite'].map(h => <th key={h} style={st.th}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.cle}>
              <td style={st.td}>{r.cle}</td><td style={st.td}>{r.relancees}</td><td style={st.td}>{r.reponses}</td><td style={st.td}>{r.trouves}</td>
              <td style={st.td}>{pctTxt(r.tauxReponse)}</td><td style={st.td}>{pctTxt(r.tauxReussite)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Sans apostrophe ni chevron (InlineStyle)
const CSS = `
.sv-step { display: grid; grid-template-columns: minmax(0, 210px) minmax(0, 1fr) 44px 48px; align-items: center; gap: 12px; padding: 7px 0; font-size: 13.5px; }
.sv-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1px; background: var(--line-soft); border-radius: 12px; overflow: hidden; margin-top: 16px; }
.sv-facts div { background: var(--tile-bg); padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
@media (max-width: 1000px) { .sv-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .sv-step { grid-template-columns: minmax(0, 1fr) 40px 44px; row-gap: 4px; }
  .sv-step span:nth-child(2) { grid-column: 1 / -1; grid-row: 2; }
  .sv-facts { grid-template-columns: minmax(0, 1fr); }
}
`

const st: Record<string, React.CSSProperties> = {
  // Onglets admin au-dessus (déjà 10 px sous l'en-tête) : 10 px entre eux et le 1er bloc
  page: { padding: '10px var(--dash-page-px) 48px', display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 },
  alerte: { margin: 0, fontSize: 14, color: 'var(--text)' },
  hello: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px 20px' },
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px, 3vw, 30px)', lineHeight: 1.1, color: 'var(--text)' },
  sub: { margin: '6px 0 0', fontSize: 14, color: 'var(--text-2)', lineHeight: 1.5, maxWidth: 640 },
  maj: { margin: 0, fontSize: 12.5, color: 'var(--text-3)' },
  k: { fontSize: 12.5, color: 'var(--text-3)' },
  v: { fontFamily: 'var(--font-fraunces), serif', fontSize: 26, lineHeight: 1.15, color: 'var(--text)' },
  fv: { fontFamily: 'var(--font-fraunces), serif', fontSize: 20, lineHeight: 1.2, color: 'var(--text)' },
  s: { fontSize: 12.5, color: 'var(--text-3)' },
  funnel: { listStyle: 'none', margin: '10px 0 0', padding: 0 },
  stepL: { color: 'var(--text)', minWidth: 0 },
  track: { position: 'relative', height: 10, borderRadius: 99, background: 'var(--tile-bg)', overflow: 'hidden', flex: 1, minWidth: 0 },
  fill: { position: 'absolute', inset: '0 auto 0 0', borderRadius: 99, minWidth: 2 },
  stepN: { textAlign: 'right', fontWeight: 700, color: 'var(--text)', fontVariantNumeric: 'tabular-nums' },
  stepP: { textAlign: 'right', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' },
  insight: { margin: '12px 0 0', padding: '10px 14px', borderRadius: 12, background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', fontSize: 13.5, color: 'var(--text)', lineHeight: 1.5 },
  split: { display: 'flex', height: 10, borderRadius: 99, overflow: 'hidden', background: 'var(--line-soft)', gap: 2, margin: '4px 0' },
  h3: { margin: '0 0 8px', fontSize: 13.5, fontWeight: 700, color: 'var(--text)' },
  line: { margin: 0, fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.5 },
  noteRow: { display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, padding: '3px 0' },
  badge: { fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: 'rgba(255,213,107,.28)', border: '1px solid rgba(224,168,0,.45)', color: 'var(--text)' },
  vide: { margin: 0, fontSize: 14, color: 'var(--text-2)' },
  tableWrap: { overflowX: 'auto', minWidth: 0 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13.5 },
  th: { textAlign: 'left', padding: '8px 10px 8px 0', borderBottom: '1px solid var(--line-soft)', color: 'var(--text-3)', fontWeight: 600, fontSize: 12.5, whiteSpace: 'nowrap' },
  td: { padding: '9px 10px 9px 0', borderBottom: '1px solid var(--line-soft)', color: 'var(--text)', verticalAlign: 'top' },
}
