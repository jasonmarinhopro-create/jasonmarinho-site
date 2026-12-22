'use client'

// Onglet « Vue d'ensemble » d'Admin → Prospection (22/12/2026, Jason : « un vrai
// aperçu »). De haut en bas : aujourd'hui (e-mails partis, boîte, raison du
// plafond, taux de réponse), le chemin de chaque métier, les fiches à
// revendiquer et les conseils calculés sur les chiffres (lib/outreach/overview.ts).
// Le filtre métier de l'en-tête ne garde que le métier choisi.

import { useMemo } from 'react'
import { CaretRight, PauseCircle, CheckCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { BOITE_PAR_JOUR, METIERS, METIER_LABEL, chemin, conseils, pct, raisonPlafond, type Cible, type Conseil, type Metier } from '@/lib/outreach/overview'
import { dureeCourte, statsEchanges, type EchangeRow, type StatsEchanges } from '@/lib/outreach/echanges'
import type { FichesAdmin, FicheAdminRow } from '@/lib/revendication/service'
import type { BacklinkRow, ContactRow, MailConfig, SettingsRow, Stats } from './shared'

const FICHE_METIER: Record<FicheAdminRow['metier'], Metier> = { photographer: 'photographe', cleaner: 'menage', depannage: 'depannage' }
// Espace fine insécable de fr-FR absente de la police : espace insécable simple
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')

export default function OverviewTab({ metier, contacts, stats, settings, config, fiches, onGo, backlinks = null, echanges = null }: {
  metier: Metier | 'tous'
  contacts: ContactRow[]
  stats: Stats
  settings: SettingsRow
  config: MailConfig
  fiches: FichesAdmin | null
  onGo: (cible: Cible, metier?: Metier) => void
  backlinks?: BacklinkRow[] | null
  echanges?: EchangeRow[] | null
}) {
  const chemins = useMemo(() => Object.fromEntries(METIERS.map(m => [m, chemin(contacts, m)])) as Record<Metier, ReturnType<typeof chemin>>, [contacts])
  const shown = metier === 'tous' ? METIERS : [metier]
  const ceiling = settings.warmup.supported ? settings.warmup.ceiling : settings.daily_cap
  const raison = raisonPlafond({ cap: settings.daily_cap, ceiling, preview: settings.warmup.preview })
  const hostinger = /hostinger/i.test(config.host ?? '')

  const fichesOk = !!fiches?.migration
  const visiblesPar = useMemo(() => {
    const m: Record<Metier, number> = { photographe: 0, menage: 0, depannage: 0 }
    for (const f of fiches?.fiches ?? []) if (f.statut === 'visible') m[FICHE_METIER[f.metier]]++
    return m
  }, [fiches])
  const revPar = useMemo(() => {
    const m: Record<Metier, number> = { photographe: 0, menage: 0, depannage: 0 }
    for (const f of fiches?.fiches ?? []) if (f.statut === 'revendique') m[FICHE_METIER[f.metier]]++
    return m
  }, [fiches])
  const fichesActives = (fiches?.sequences ?? []).some(x => x.active)
  const visibles = shown.reduce((n, m) => n + visiblesPar[m], 0)
  const revendiquees = shown.reduce((n, m) => n + revPar[m], 0)

  const liste = conseils({
    chemins, cap: settings.daily_cap, ceiling, configured: config.configured, paused: settings.paused,
    fiches: fichesOk ? { visibles, revendiquees, sequencesActives: fichesActives } : null,
    liens: backlinks ? { aContacter: backlinks.filter(b => b.statut === 'a_contacter').length, contactes: backlinks.filter(b => b.statut !== 'a_contacter' && b.statut !== 'ecarte').length, obtenus: backlinks.filter(b => b.statut === 'lien_obtenu').length, repondus: backlinks.filter(b => b.statut === 'a_repondu').length } : null,
  }).filter(c => metier === 'tous' || !c.action?.metier || c.action.metier === metier)

  const contactes = shown.reduce((n, m) => n + chemins[m].contactes, 0)
  const repondu = shown.reduce((n, m) => n + chemins[m].repondu, 0)
  const taux = pct(repondu, contactes)
  const capBar = Math.min(100, (stats.sentToday / Math.max(1, settings.daily_cap)) * 100)

  return (
    <>
      <InlineStyle css={CSS} />
      <section className="jm-block" style={st.col}>
        <div style={st.headRow}><h2 style={st.title}>Aujourd&apos;hui</h2><span style={st.small}>tous métiers, heure de Paris</span></div>
        <div className="jm-strip">
          <div>
            <small style={st.k}>E-mails partis</small>
            <b style={st.big}>{stats.sentToday}<em style={st.of}> / {settings.daily_cap}</em></b>
            <div style={st.bar}><i style={{ ...st.fill, width: `${capBar}%` }} /></div>
            <p style={st.p}>{fichesOk ? `dont ${fiches!.aujourdhui.fiches} de fiches à revendiquer · ${fiches!.attente.prospection + fiches!.attente.fiches} en attente` : `${stats.sent7} sur 7 jours`}</p>
          </div>
          {hostinger ? (
            <div>
              <small style={st.k}>Boîte Hostinger</small>
              <b style={st.big}>{stats.sentToday}<em style={st.of}> / {BOITE_PAR_JOUR}</em></b>
              <div style={st.bar}><i style={{ ...st.fill, width: `${Math.min(100, stats.sentToday)}%` }} /></div>
              <p style={st.p}>les {Math.max(0, BOITE_PAR_JOUR - stats.sentToday)} autres restent pour tes propres messages</p>
            </div>
          ) : (
            <div>
              <small style={st.k}>Boîte d&apos;envoi</small>
              <b style={{ ...st.big, fontSize: 20, paddingTop: 4 }}>{config.configured ? 'Branchée' : 'À brancher'}</b>
              <p style={st.p}>{config.from ?? 'Voir Réglages, Envois et boîte'}</p>
            </div>
          )}
          <div>
            <small style={st.k}>Pourquoi {settings.daily_cap} par jour</small>
            <b style={{ ...st.big, fontSize: 20, paddingTop: 4 }}>{raison.titre}</b>
            <p style={st.p}>{raison.detail}</p>
          </div>
          <div>
            <small style={st.k}>Taux de réponse{metier === 'tous' ? '' : ` · ${METIER_LABEL[metier].court}`}</small>
            <b style={st.big}>{taux === null ? '–' : `${taux} %`}</b>
            <p style={st.p}>{fr(repondu)} réponse{repondu > 1 ? 's' : ''} pour {fr(contactes)} pro{contactes > 1 ? 's' : ''} contacté{contactes > 1 ? 's' : ''}, depuis le début</p>
          </div>
        </div>
      </section>

      <div className="jm-cols2">
        <section className="jm-block" style={st.col}>
          <div style={st.headRow}><h2 style={st.title}>Le chemin, métier par métier</h2><span style={st.small}>depuis le début</span></div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {shown.map((m, i) => {
              const c = chemins[m]
              const t = pct(c.repondu, c.contactes)
              const alerte = c.contactes >= 50 && c.desinscrits > c.repondu
              const basse = c.aContacter < 40 && c.contactes > 0
              return (
                <div key={m} style={{ ...(i ? st.sep : {}) }}>
                  <div style={st.mh}>
                    <strong style={{ fontSize: 14, color: 'var(--text)' }}>{METIER_LABEL[m].court}</strong>
                    {alerte ? <span style={{ ...st.tag, ...st.tagAm }}>plus de désinscrits que de réponses</span>
                      : t !== null ? <span style={{ ...st.tag, ...st.tagOk }}>{t} % de réponses</span> : null}
                  </div>
                  <div className="pv-path">
                    <Step label="À contacter" n={c.aContacter} note={basse ? 'réserve basse' : undefined} warn={basse} />
                    <Step label="Contactés" n={c.contactes} />
                    <Step label="Ont répondu" n={c.repondu} note={t !== null ? `${t} %` : undefined} />
                    <Step label="Fiche ou client" n={c.gagnes} note={c.clients ? `dont ${c.clients} client${c.clients > 1 ? 's' : ''}` : undefined} end />
                  </div>
                  <p style={st.out}>
                    Sortis : {c.desinscrits ? <b style={{ color: 'var(--ton-ambre-fonce)' }}>{fr(c.desinscrits)} désinscrit{c.desinscrits > 1 ? 's' : ''}</b> : '0 désinscrit'}
                    {c.desinscrits && c.contactes ? ` (${pct(c.desinscrits, c.contactes)} %)` : ''}
                    {c.sansSuite ? ` · ${c.sansSuite} réponse${c.sansSuite > 1 ? 's' : ''} sans fiche pour l'instant` : ''}
                    {c.aTrouver ? ` · ${fr(c.aTrouver)} sans e-mail` : ''}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="jm-block" style={st.col}>
          <div style={st.headRow}><h2 style={st.title}>Fiches à revendiquer</h2><span style={st.small}>pros pas encore inscrits</span></div>
          {!fichesOk ? <p style={st.empty}>Pas encore prêtes (migration 215 à appliquer).</p> : (
            <>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-fraunces), serif', fontSize: 34, lineHeight: 1, color: 'var(--text)' }}>{fr(visibles)}</span>
                <span style={{ ...st.small, fontSize: 13 }}>fiche{visibles > 1 ? 's' : ''} visible{visibles > 1 ? 's' : ''} sur le site</span>
              </div>
              <div>
                {metier === 'tous' && METIERS.map(m => <Row key={m} k={METIER_LABEL[m].court} v={fr(visiblesPar[m])} />)}
                <Row k="Revendiquées" v={fr(revendiquees)} accent={revendiquees > 0} />
                {metier === 'tous' && <Row k="Retirées par le pro" v={fr(fiches!.compteurs.retirees_par_le_pro)} />}
                {metier === 'tous' && <Row k="Retirées au bout de 14 jours" v={fr(fiches!.compteurs.retirees_auto)} />}
              </div>
              {fichesActives ? (
                <div style={{ ...st.notice, background: 'var(--accent-bg)' }}>
                  <CheckCircle size={18} weight="fill" style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
                  <span><strong style={{ color: 'var(--accent-text)' }}>E-mails actifs</strong> : {fiches!.aujourdhui.fiches} parti{fiches!.aujourdhui.fiches > 1 ? 's' : ''} aujourd&apos;hui, {fiches!.attente.fiches} en attente. Ils passent avant la prospection.</span>
                </div>
              ) : (
                <div style={st.notice}>
                  <PauseCircle size={18} weight="fill" style={{ color: 'var(--ton-ambre)', flexShrink: 0 }} />
                  <span><strong style={{ color: 'var(--ton-ambre-fonce)' }}>E-mails en pause</strong>, ils attendent ton accord. Rien ne part tant que tu ne les as pas activés.</span>
                </div>
              )}
              <button type="button" onClick={() => onGo('fiches')} style={st.btn}>Voir les fiches <CaretRight size={13} weight="bold" /></button>
            </>
          )}
        </section>
      </div>

      {echanges && <Echanges contacts={contacts} rows={echanges} metier={metier} />}

      <section className="jm-block" style={st.col}>
        <div style={st.headRow}><h2 style={st.title}>Ce que je te conseille</h2><span style={st.small}>calculé sur tes chiffres à chaque ouverture</span></div>
        {!liste.length ? <p style={st.empty}>Rien de particulier : tout suit son cours.</p> : (
          <div className="pv-adv">
            {liste.map(c => <Advice key={c.id} c={c} onGo={onGo} />)}
          </div>
        )}
      </section>
    </>
  )
}

const s1 = (n: number) => (n > 1 ? 's' : '')

/** Tes échanges avec les pros : délai de réponse, suites, relances, messages avant une fiche. */
function Echanges({ contacts, rows, metier }: { contacts: ContactRow[]; rows: EchangeRow[]; metier: Metier | 'tous' }) {
  const total = useMemo(() => statsEchanges(contacts, rows, metier === 'tous' ? METIERS : [metier]), [contacts, rows, metier])
  const par = useMemo(() => (metier === 'tous' ? METIERS.map(m => [m, statsEchanges(contacts, rows, [m])] as [Metier, StatsEchanges]) : []), [contacts, rows, metier])
  return (
    <section className="jm-block" style={st.col}>
      <div style={st.headRow}><h2 style={st.title}>Tes échanges avec les pros</h2><span style={st.small}>tes messages écrits à la main, sans les e-mails automatiques</span></div>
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
    </section>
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

function Row({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div style={st.row}><span style={{ color: 'var(--text-3)' }}>{k}</span><strong style={{ color: accent ? 'var(--accent-text)' : 'var(--text)' }}>{v}</strong></div>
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
  headRow: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  small: { fontSize: 12, color: 'var(--text-3)' },
  empty: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
  k: { fontSize: 12, fontWeight: 600, color: 'var(--text-3)' },
  big: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 28, lineHeight: 1.1, color: 'var(--text)' },
  of: { fontStyle: 'normal', fontFamily: 'inherit', fontSize: 14, color: 'var(--text-3)' },
  p: { margin: 0, fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.45 },
  bar: { height: 6, borderRadius: 99, background: 'var(--line-soft)', overflow: 'hidden', margin: '4px 0 2px' },
  fill: { display: 'block', height: '100%', borderRadius: 99, background: 'var(--accent-text)' },
  sep: { marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--line-soft)' },
  mh: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  tag: { fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999 },
  tagOk: { background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  tagAm: { background: 'color-mix(in srgb, #B7791F 12%, transparent)', color: 'var(--ton-ambre-fonce)' },
  step: { background: 'var(--tile-bg)', borderRadius: 10, padding: '9px 11px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 },
  stepK: { fontSize: 11.5, fontWeight: 600, color: 'var(--text-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  stepNote: { fontStyle: 'normal', fontSize: 11.5, color: 'var(--text-3)', marginLeft: 5 },
  out: { margin: '6px 0 0', fontSize: 12, color: 'var(--text-3)', lineHeight: 1.5 },
  row: { display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, padding: '8px 0', borderTop: '1px solid var(--line-soft)' },
  notice: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 12, background: 'color-mix(in srgb, #B7791F 10%, transparent)', fontSize: 13, lineHeight: 1.5, color: 'var(--text-2)' },
  btn: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 999, font: 'inherit', fontSize: 13, fontWeight: 600, background: 'var(--tile-bg)', border: 0, color: 'var(--text)', cursor: 'pointer' },
  ad: { background: 'var(--tile-bg)', borderRadius: 14, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 },
  adK: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, fontWeight: 800, letterSpacing: 0.5, textTransform: 'uppercase' },
  dot: { width: 8, height: 8, borderRadius: 2, background: '#F2BE3D', display: 'inline-block' },
  adT: { margin: 0, fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, lineHeight: 1.35, color: 'var(--text)' },
  adP: { margin: 0, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 },
  link: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 4, padding: 0, marginTop: 2, border: 0, background: 'none', font: 'inherit', fontSize: 12.5, fontWeight: 700, color: 'var(--accent-text)', cursor: 'pointer' },
}
