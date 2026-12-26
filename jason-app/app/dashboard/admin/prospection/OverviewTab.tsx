'use client'

// Onglet « Vue d'ensemble » d'Admin → Prospection, en cartes (26/12/2026) : la carte
// verte dit qui attend un mot de Jason et ouvre la file (FileView.tsx) ; à côté, les
// envois, l'action suivante, les réponses par métier et les fiches. Le reste est replié.
// Le filtre métier de l'en-tête ne garde que le métier choisi.

import { useMemo } from 'react'
import { CaretDown, CaretRight } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { METIERS, METIER_LABEL, chemin, conseils, pct, type Cible, type Conseil, type Metier } from '@/lib/outreach/overview'
import { fileDuJour, resumeFile } from '@/lib/outreach/file'
import { dureeCourte, statsEchanges, type EchangeRow, type StatsEchanges } from '@/lib/outreach/echanges'
import type { FichesAdmin, FicheAdminRow } from '@/lib/revendication/service'
import type { BacklinkRow, ContactRow, MailConfig, SettingsRow, Stats } from './shared'

const FICHE_METIER: Record<FicheAdminRow['metier'], Metier> = { photographer: 'photographe', cleaner: 'menage', depannage: 'depannage' }
// Espace fine insécable de fr-FR absente de la police : espace insécable simple
const s1 = (n: number) => (n > 1 ? 's' : '')
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')

export default function OverviewTab({ metier, contacts, stats, settings, config, fiches, onGo, onFile, today, backlinks, echanges = null }: {
  metier: Metier | 'tous'; contacts: ContactRow[]; stats: Stats; settings: SettingsRow; config: MailConfig; fiches: FichesAdmin | null
  onGo: (cible: Cible, metier?: Metier) => void; onFile: () => void; today: string; backlinks: BacklinkRow[] | null; echanges?: EchangeRow[] | null
}) {
  const shown = metier === 'tous' ? METIERS : [metier]
  const chemins = useMemo(() => Object.fromEntries(METIERS.map(m => [m, chemin(contacts, m)])) as Record<Metier, ReturnType<typeof chemin>>, [contacts])
  const file = useMemo(() => resumeFile(fileDuJour(contacts.filter(c => metier === 'tous' ? c.audience in METIER_LABEL : c.audience === metier), today)), [contacts, metier, today])
  const fichesOk = !!fiches?.migration
  const compte = (statut: string) => { let n = 0; for (const f of fiches?.fiches ?? []) if (f.statut === statut && shown.includes(FICHE_METIER[f.metier])) n++; return n }
  const visibles = compte('visible'), revendiquees = compte('revendique')
  const ceiling = settings.warmup.supported ? settings.warmup.ceiling : settings.daily_cap
  const liste = conseils({
    chemins, cap: settings.daily_cap, ceiling, configured: config.configured, paused: settings.paused,
    fiches: fichesOk ? { visibles: fiches!.compteurs.visibles, revendiquees: (fiches!.fiches ?? []).filter(f => f.statut === 'revendique').length, sequencesActives: fiches!.sequences.some(x => x.active) } : null,
    liens: backlinks ? { aContacter: backlinks.filter(b => b.statut === 'a_contacter').length, contactes: backlinks.filter(b => b.statut !== 'a_contacter' && b.statut !== 'ecarte').length, obtenus: backlinks.filter(b => b.statut === 'lien_obtenu').length, repondus: backlinks.filter(b => b.statut === 'a_repondu').length } : null,
  // « Réponds aux… » : c'est la carte verte
  }).filter(c => !c.id.startsWith('suite-') && (metier === 'tous' || !c.action?.metier || c.action.metier === metier))
  const urgent = liste.find(c => c.niveau === 'premier' || c.niveau === 'ensuite') ?? null
  const reste = liste.filter(c => c !== urgent)
  const max = Math.max(1, ...shown.map(m => pct(chemins[m].repondu, chemins[m].contactes) ?? 0))

  return (
    <>
      <div className="pf-g">
        <section className="hh-c hh-hero">
          <div className="hh-hero-top">
            {file ? <>
              <h1 className="hh-h1">{file.total} pro{file.total > 1 ? 's' : ''} attend{file.total > 1 ? 'ent' : ''} <em>un mot de toi</em></h1>
              <p className="hh-lead">{file.phrase}. Tu les vois l&apos;un après l&apos;autre, le texte est prêt.</p>
            </> : <>
              <h1 className="hh-h1">Tu as répondu <em>à tout le monde</em></h1>
              <p className="hh-lead">Je lis ta boîte chaque jour d&apos;envoi. Le prochain qui t&apos;écrit s&apos;affiche ici.</p>
            </>}
          </div>
          {file && <div className="hh-hero-bottom"><button type="button" className="hh-cta y" onClick={onFile}>Commencer <CaretRight size={14} weight="bold" /></button></div>}
        </section>

        <section className="hh-c" style={{ ['--i' as string]: 1 }}>
          <span className="hh-lab">{stats.sentToday ? 'E-mails partis aujourd’hui' : 'E-mails, 7 derniers jours'}</span>
          <div className="hh-big">{stats.sentToday || stats.sent7}{stats.sentToday > 0 && <small>sur {settings.daily_cap}</small>}</div>
          {stats.sentToday > 0 && <span className="pf-bar" style={{ marginTop: 14 }}><i style={{ width: `${Math.min(100, (stats.sentToday / Math.max(1, settings.daily_cap)) * 100)}%` }} /></span>}
          {settings.paused && <p className="hh-note">Envois en pause</p>}
        </section>

        {urgent ? (
          <button type="button" className="hh-c hh-link" style={{ ['--i' as string]: 2 }} onClick={() => urgent.action && onGo(urgent.action.cible, urgent.action.metier)}>
            <span className="hh-lab" style={{ width: '100%' }}>Ensuite<span className="hh-go"><CaretRight size={13} weight="bold" /></span></span>
            <span className="hh-ct">{urgent.titre}</span>
          </button>
        ) : (
          <section className="hh-c" style={{ ['--i' as string]: 2 }}><span className="hh-lab">Ensuite</span><p className="hh-ct">Rien d&apos;urgent, tout suit son cours</p></section>
        )}

        <section className="hh-c w" style={{ ['--i' as string]: 3 }}>
          <h2 className="pf-ct" style={{ marginBottom: 8 }}>Qui te répond</h2>
          {shown.map(m => {
            const c = chemins[m], t = pct(c.repondu, c.contactes)
            return (
              <details key={m} className="pf-m">
                <summary><span>{METIER_LABEL[m].court}</span><span className="pf-bar"><i style={{ width: `${((t ?? 0) / max) * 100}%` }} /></span><span>{t === null ? 'pas encore écrit' : `${t} % · ${fr(c.repondu)} sur ${fr(c.contactes)}`}</span><CaretDown size={12} weight="bold" /></summary>
                <p>{[`${fr(c.aContacter)} encore à contacter`, c.gagnes ? `${fr(c.gagnes)} avec une fiche` : '', c.desinscrits ? `${fr(c.desinscrits)} désinscrit${s1(c.desinscrits)}` : '', c.aTrouver ? `${fr(c.aTrouver)} sans e-mail` : ''].filter(Boolean).join(', ')}.</p>
              </details>
            )
          })}
        </section>

        {fichesOk && visibles + revendiquees > 0 && (
          <button type="button" className="hh-c hh-link full" style={{ ['--i' as string]: 4 }} onClick={() => onGo('fiches')}>
            <span className="hh-lab" style={{ width: '100%' }}>Fiches à revendiquer<span className="hh-go"><CaretRight size={13} weight="bold" /></span></span>
            <span className="hh-ct">{[visibles ? `${fr(visibles)} visible${s1(visibles)} sur le site` : '', revendiquees ? `${fr(revendiquees)} revendiquée${s1(revendiquees)}` : ''].filter(Boolean).join(', ')}</span>
          </button>
        )}
      </div>

      {echanges && <details className="pf-d"><summary><span className="pf-ct">Tes échanges avec les pros</span><CaretDown size={14} weight="bold" /></summary><div><Echanges contacts={contacts} rows={echanges} metier={metier} /></div></details>}
      {reste.length > 0 && <details className="pf-d"><summary><span className="pf-ct">Bon à savoir</span><CaretDown size={14} weight="bold" /></summary><div><div className="pv-adv">{reste.map(c => <Advice key={c.id} c={c} onGo={onGo} />)}</div></div></details>}
      <InlineStyle css={CSS} />
    </>
  )
}


/** Tes échanges avec les pros : délai de réponse, suites, relances, messages avant une fiche. */
function Echanges({ contacts, rows, metier }: { contacts: ContactRow[]; rows: EchangeRow[]; metier: Metier | 'tous' }) {
  const total = useMemo(() => statsEchanges(contacts, rows, metier === 'tous' ? METIERS : [metier]), [contacts, rows, metier])
  const par = useMemo(() => (metier === 'tous' ? METIERS.map(m => [m, statsEchanges(contacts, rows, [m])] as [Metier, StatsEchanges]) : []), [contacts, rows, metier])
  return (
    <div style={st.col}>
      <p style={st.small}>Tes messages écrits à la main, sans les e-mails automatiques.</p>
      {!total.pros ? <p style={st.empty}>Aucun pro ne t&apos;a encore écrit.</p> : (
        <>
          <div className="jm-strip">
            <div>
              <small style={st.k}>Tu réponds en</small>
              <b style={st.big}>{dureeCourte(total.delaiH)}</b>
              <p style={st.p}>{total.reponses ? `délai habituel. ${total.sous24} réponse${s1(total.sous24)} sur ${total.reponses} en moins de 24 h` : 'pas encore de réponse de ta part'}</p>
            </div>
            <div>
              <small style={st.k}>Ont réécrit après ta réponse</small>
              <b style={st.big}>{total.reecrit}<em style={st.of}> / {total.repondus}</em></b>
              <p style={st.p}>{total.repondus - total.reecrit > 0 ? `${total.repondus - total.reecrit} n'${total.repondus - total.reecrit > 1 ? 'ont' : 'a'} plus donné de nouvelles` : 'tout le monde a donné suite'}</p>
            </div>
            <div>
              <small style={st.k}>Relancés, puis revenus</small>
              <b style={st.big}>{total.relances ? total.revenus : '–'}{total.relances > 0 && <em style={st.of}> / {total.relances}</em>}</b>
              <p style={st.p}>{total.relances ? `dont ${total.relancesGagnes} avec une fiche` : 'aucune relance écrite à la main pour l\'instant'}</p>
            </div>
            <div>
              <small style={st.k}>Messages par pro inscrit</small>
              <b style={st.big}>{total.messagesParInscrit === null ? '–' : total.messagesParInscrit.toLocaleString('fr-FR')}</b>
              <p style={st.p}>{total.inscrits ? `en moyenne, sur ${total.inscrits} inscrit${s1(total.inscrits)}` : 'aucun pro qui t\'a écrit n\'a encore de fiche'}{total.inscritsSansEcrire ? `. ${total.inscritsSansEcrire} inscrit${s1(total.inscritsSansEcrire)} sans t'avoir écrit` : ''}</p>
            </div>
          </div>
          {par.map(([m, x]) => (
            <div key={m} style={{ paddingTop: 14, borderTop: '1px solid var(--line-soft)' }}>
              <div style={st.mh}><strong style={{ fontSize: 14, color: 'var(--text)' }}>{METIER_LABEL[m].court}</strong><span style={st.small}>{x.pros} pro{s1(x.pros)} t&apos;{x.pros > 1 ? 'ont' : 'a'} écrit</span></div>
              <div className="pv-path">
                <Step label="Tu réponds en" n={dureeCourte(x.delaiH)} />
                <Step label="Ont réécrit" n={x.reecrit} note={`sur ${x.repondus}`} />
                <Step label="Relancés, revenus" n={x.relances ? x.revenus : '–'} note={x.relances ? `sur ${x.relances}` : undefined} />
                <Step label="Avec une fiche" n={x.inscrits} note={`sur ${x.pros}`} end />
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

const NIVEAU: Record<Conseil['niveau'], { label: string; color: string }> = {
  premier: { label: 'À faire en premier', color: 'var(--ton-ambre-fonce)' },
  ensuite: { label: 'Ensuite', color: 'var(--accent-text)' },
  decision: { label: 'Ta décision', color: 'var(--accent-text)' },
  info: { label: 'Bon à savoir', color: 'var(--text-3)' },
}

function Advice({ c, onGo }: { c: Conseil; onGo: (cible: Cible, metier?: Metier) => void }) {
  const n = NIVEAU[c.niveau]
  return (
    <div style={st.ad}>
      <div style={{ ...st.adK, color: n.color }}><i style={st.dot} />{n.label}</div>
      <h3 style={st.adT}>{c.titre}</h3>
      <p style={st.adP}>{c.texte}</p>
      {c.action && <button type="button" onClick={() => onGo(c.action!.cible, c.action!.metier)} style={st.link}>{c.action.label} <CaretRight size={12} weight="bold" /></button>}
    </div>
  )
}

function Step({ label, n, note, end, warn }: { label: string; n: number | string; note?: string; end?: boolean; warn?: boolean }) {
  return (
    <div style={{ ...st.step, ...(end ? { background: 'var(--accent-bg)' } : {}) }}>
      <small style={st.stepK}>{label}</small>
      <span><b style={{ fontSize: 18, fontWeight: 700, color: warn ? 'var(--ton-ambre-fonce)' : end ? 'var(--accent-text)' : 'var(--text)' }}>{typeof n === 'number' ? fr(n) : n}</b>{note && <em style={st.stepNote}>{note}</em>}</span>
    </div>
  )
}

const CSS = `
.pv-path{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.pv-adv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (max-width:900px){.pv-adv{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.pv-path{grid-template-columns:repeat(2,minmax(0,1fr))}}
`

const st: Record<string, React.CSSProperties> = {
  col: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  small: { fontSize: 12, color: 'var(--text-3)' },
  empty: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
  k: { fontSize: 12, fontWeight: 600, color: 'var(--text-3)' },
  big: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 28, lineHeight: 1.1, color: 'var(--text)' },
  of: { fontStyle: 'normal', fontFamily: 'inherit', fontSize: 14, color: 'var(--text-3)' },
  p: { margin: 0, fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.45 },
  mh: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  step: { background: 'var(--tile-bg)', borderRadius: 10, padding: '9px 11px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 },
  stepK: { fontSize: 11.5, fontWeight: 600, color: 'var(--text-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  stepNote: { fontStyle: 'normal', fontSize: 11.5, color: 'var(--text-3)', marginLeft: 5 },
  row: { display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, padding: '8px 0', borderTop: '1px solid var(--line-soft)' },
  ad: { background: 'var(--tile-bg)', borderRadius: 14, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 },
  adK: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, fontWeight: 800 },
  dot: { width: 8, height: 8, borderRadius: 2, background: '#F2BE3D', display: 'inline-block' },
  adT: { margin: 0, fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, lineHeight: 1.35, color: 'var(--text)' },
  adP: { margin: 0, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 },
  link: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 4, padding: 0, marginTop: 2, border: 0, background: 'none', font: 'inherit', fontSize: 12.5, fontWeight: 700, color: 'var(--accent-text)', cursor: 'pointer' },
}
