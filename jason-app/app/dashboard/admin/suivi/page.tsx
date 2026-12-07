// Relances et avis (06/12/2026, Jason) : relance des hôtes à 48 h (taux de
// réponse et de mises en relation réussies, par ville et par catégorie),
// modération des avis signalés, suivi du parrainage entre pros.
// Admin seulement (requireAdmin), lectures en service role filtrées.
import { requireAdmin } from '@/lib/admin/require-admin'
import { getServiceClient } from '@/lib/supabase/service'
import { allRows } from '@/lib/supabase/all-rows'
import { statsRelances, type LigneStat, type StatRelance } from '@/lib/demandes/relance'
import { resumeAvis, noteFr } from '@/lib/avis/affichage'
import { MOTIFS_REFUS } from '@/lib/parrainage/regles'
import AdminHero from '../_ui/AdminHero'
import Moderation, { type AvisSignale } from './Moderation'

export const metadata = { title: 'Relances et avis, admin' }
export const dynamic = 'force-dynamic'

const CATEGORIE: Record<string, string> = { photographe: 'Photographes', menage: 'Ménage', depannage: 'Dépannage' }
const METIER_KIND: Record<string, string> = { photographer: 'Photographe', cleaner: 'Ménage', depannage: 'Dépannage' }
const jour = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', year: 'numeric' }) : '-'
const pctTxt = (v: number | null) => v === null ? '-' : `${Math.round(v * 100)} %`

interface Fiche { kind: string; id: string; full_name: string | null; ville: string | null }
interface Parrainage { id: string; parrain_kind: string; parrain_fiche_id: string; filleul_kind: string; filleul_fiche_id: string; statut: string; refus_motif: string | null; created_at: string; paye_at: string | null; recompense: string | null; recompense_pct: number | null; recompense_motif: string | null }

export default async function SuiviPage() {
  await requireAdmin()
  const db = getServiceClient()
  const [relances, signales, publies, mer, parr] = await Promise.all([
    allRows<LigneStat>(async (from, to) => await db.from('demandes_hotes').select('metier, ville, relance_hote_at, hote_reponse').not('relance_hote_at', 'is', null).order('created_at').range(from, to)),
    db.from('avis_pros').select('id, note, commentaire, auteur, ville, pro_kind, pro_id, signalement_motif, signale_par, signale_at').eq('statut', 'signale').order('signale_at', { ascending: false }).limit(100),
    allRows<{ note: number }>(async (from, to) => await db.from('avis_pros').select('note').eq('statut', 'publie').range(from, to)),
    db.from('mises_en_relation').select('id', { count: 'exact', head: true }),
    db.from('parrainages').select('id, parrain_kind, parrain_fiche_id, filleul_kind, filleul_fiche_id, statut, refus_motif, created_at, paye_at, recompense, recompense_pct, recompense_motif').order('created_at', { ascending: false }).limit(200),
  ])
  const migrationAbsente = !!relances.error && /relance_hote_at|hote_reponse|does not exist/.test(relances.error.message)

  // Noms des pros (avis signalés et parrainages), une seule lecture
  const ids = new Set<string>()
  for (const a of signales.data ?? []) ids.add(a.pro_id as string)
  for (const p of (parr.data ?? []) as Parrainage[]) { ids.add(p.parrain_fiche_id); ids.add(p.filleul_fiche_id) }
  const fiches = new Map<string, Fiche>()
  if (ids.size) {
    const { data } = await db.from('pros_fiches').select('kind, id, full_name, ville').in('id', [...ids])
    for (const f of (data ?? []) as Fiche[]) fiches.set(f.id, f)
  }
  const nom = (id: string) => fiches.get(id)?.full_name || 'Fiche supprimée'

  const parVille = statsRelances(relances.rows, r => r.ville || 'Ville inconnue')
  const parCategorie = statsRelances(relances.rows, r => CATEGORIE[r.metier] ?? r.metier)
  const [total] = statsRelances(relances.rows, () => 'Total')
  const resume = resumeAvis(publies.rows.map(r => r.note))
  const avisSignales: AvisSignale[] = (signales.data ?? []).map(a => ({
    id: a.id as string, note: a.note as number, commentaire: a.commentaire as string | null, auteur: a.auteur as string,
    pro: nom(a.pro_id as string), ville: a.ville as string, motif: a.signalement_motif as string | null, par: a.signale_par as string | null, le: jour(a.signale_at as string),
  }))
  const parrainages = (parr.data ?? []) as Parrainage[]

  return (
    <div style={{ paddingBottom: 48 }}>
      <AdminHero section="QG demandes" title="Relances" em="et avis" desc="Relance des hôtes 48 h après leur demande, avis vérifiés des pros et parrainage entre pros." />
      <div style={st.page}>
        {migrationAbsente && <p style={st.alerte}>La migration 209 n’est pas encore appliquée : les chiffres apparaîtront après son passage.</p>}

        <div style={st.kpis}>
          <Kpi label="Relances envoyées" valeur={String(total?.relancees ?? 0)} />
          <Kpi label="Taux de réponse" valeur={pctTxt(total?.tauxReponse ?? null)} />
          <Kpi label="Mises en relation réussies" valeur={pctTxt(total?.tauxReussite ?? null)} sous={`${mer.count ?? 0} enregistrée${(mer.count ?? 0) > 1 ? 's' : ''}`} />
          <Kpi label="Avis publiés" valeur={String(resume?.nombre ?? 0)} sous={resume ? `moyenne ${noteFr(resume.moyenne)} / 5` : undefined} />
        </div>

        <section style={st.section}>
          <h2 style={st.h2}>Avis signalés à relire</h2>
          <Moderation avis={avisSignales} />
        </section>

        <div style={st.deux}>
          <section style={st.section}><h2 style={st.h2}>Par catégorie</h2><TableStats rows={parCategorie} titre="Catégorie" /></section>
          <section style={st.section}><h2 style={st.h2}>Par ville</h2><TableStats rows={parVille} titre="Ville" /></section>
        </div>

        <section style={st.section}>
          <h2 style={st.h2}>Parrainages</h2>
          {!parrainages.length ? <p style={st.vide}>Aucun parrainage pour le moment.</p> : (
            <div style={st.tableWrap}>
              <table style={st.table}>
                <thead><tr>{['Parrain', 'Filleul', 'Inscrit le', 'Payé le', 'Récompense'].map(h => <th key={h} style={st.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {parrainages.map(p => (
                    <tr key={p.id}>
                      <td style={st.td}>{nom(p.parrain_fiche_id)} <span style={st.soft}>({METIER_KIND[p.parrain_kind] ?? p.parrain_kind})</span></td>
                      <td style={st.td}>{nom(p.filleul_fiche_id)} <span style={st.soft}>({METIER_KIND[p.filleul_kind] ?? p.filleul_kind})</span></td>
                      <td style={st.td}>{jour(p.created_at)}</td>
                      <td style={st.td}>{p.statut === 'refuse' ? <span style={st.soft}>Refusé : {MOTIFS_REFUS[p.refus_motif ?? ''] ?? p.refus_motif}</span> : jour(p.paye_at)}</td>
                      <td style={st.td}>{p.recompense === 'accordee' ? `-${p.recompense_pct} % au parrain` : p.recompense === 'plafond' ? 'Plafond atteint' : p.recompense === 'refusee' ? <span style={st.soft}>Refusée : {MOTIFS_REFUS[p.recompense_motif ?? ''] ?? p.recompense_motif}</span> : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function Kpi({ label, valeur, sous }: { label: string; valeur: string; sous?: string }) {
  return (
    <div style={st.kpi}>
      <div style={st.kpiLabel}>{label}</div>
      <div style={st.kpiVal}>{valeur}</div>
      {sous && <div style={st.soft}>{sous}</div>}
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

const st: Record<string, React.CSSProperties> = {
  page: { padding: '24px var(--dash-page-px) 0', display: 'grid', gap: 24, minWidth: 0 },
  alerte: { margin: 0, padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-2)', fontSize: 14, color: 'var(--text)' },
  kpis: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 12 },
  kpi: { padding: 16, border: '1px solid var(--border)', borderRadius: 14, background: 'var(--surface)', minWidth: 0 },
  kpiLabel: { fontSize: 13, color: 'var(--text-2)' },
  kpiVal: { fontFamily: 'var(--font-fraunces), serif', fontSize: 28, color: 'var(--text)', margin: '4px 0' },
  section: { display: 'grid', gap: 12, minWidth: 0 },
  deux: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 24 },
  h2: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontSize: 20, fontWeight: 500, color: 'var(--text)' },
  vide: { margin: 0, fontSize: 14, color: 'var(--text-2)' },
  soft: { fontSize: 12.5, color: 'var(--text-3)' },
  tableWrap: { overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 14, background: 'var(--surface)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13.5 },
  th: { textAlign: 'left', padding: '10px 12px', borderBottom: '1px solid var(--border)', color: 'var(--text-2)', fontWeight: 600, whiteSpace: 'nowrap' },
  td: { padding: '9px 12px', borderBottom: '1px solid var(--border)', color: 'var(--text)', verticalAlign: 'top' },
}
