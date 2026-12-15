'use client'

// Onglet « Fiches » de Admin → Prospection (15/12/2026, Jason : « bien séparer
// les deux pour que je puisse avoir un aperçu de ce qui se passe ») : les fiches
// non revendiquées à part de la prospection classique. Chiffres du jour
// (e-mails de fiches et de prospection séparés, plafond partagé, fiches en
// priorité), état de chaque fiche (1er e-mail, relance, retrait automatique).
// Cadre : docs/claude/fiches-non-revendiquees.md.

import { useMemo, useState } from 'react'
import { SealCheck, PaperPlaneTilt, HourglassMedium, Trash, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr'
import type { Audience } from '@/lib/outreach/engine'
import type { FichesAdmin, FicheAdminRow } from '@/lib/revendication/service'
import { AMBER, tint } from '../_ui/theme'
import { ui } from './shared'

const METIER_AUD: Record<FicheAdminRow['metier'], Audience> = { photographer: 'photographe', cleaner: 'menage', depannage: 'depannage' }
const METIER_LABEL: Record<FicheAdminRow['metier'], string> = { photographer: 'Photographe', cleaner: 'Ménage', depannage: 'Dépannage' }
const date = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }) : null

type Filtre = 'toutes' | 'attente' | 'envoyees' | 'revendiquees' | 'retirees'

function etat(f: FicheAdminRow): { label: string; color: string } {
  if (f.statut === 'revendique') return { label: 'Revendiquée', color: 'var(--accent-text)' }
  if (f.statut === 'retire') return f.origine === 'expire' ? { label: 'Retirée automatiquement', color: 'var(--text-3)' } : { label: 'Retirée par le pro', color: 'var(--text-3)' }
  if (f.stage === 'a_repondu' || f.stage === 'interesse') return { label: 'A répondu', color: AMBER }
  if (f.relance_at) return { label: 'Relancée', color: 'var(--accent-text)' }
  if (f.email1_at) return { label: '1er e-mail envoyé', color: 'var(--accent-text)' }
  return { label: 'E-mail en attente', color: AMBER }
}

export default function FichesTab({ audience, data }: { audience: Audience; data: FichesAdmin | null }) {
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [q, setQ] = useState('')
  const fiches = useMemo(() => (data?.fiches ?? []).filter(f => METIER_AUD[f.metier] === audience), [data, audience])
  const liste = useMemo(() => {
    const t = q.trim().toLowerCase()
    return fiches.filter(f => {
      if (t && !`${f.nom} ${f.ville}`.toLowerCase().includes(t)) return false
      if (filtre === 'attente') return f.statut === 'visible' && !f.email1_at
      if (filtre === 'envoyees') return f.statut === 'visible' && !!f.email1_at
      if (filtre === 'revendiquees') return f.statut === 'revendique'
      if (filtre === 'retirees') return f.statut === 'retire'
      return true
    })
  }, [fiches, filtre, q])

  if (!data?.migration) {
    return <div style={ui.card}><p style={ui.sub}>Les fiches non revendiquées ne sont pas encore prêtes (migration 215 à appliquer).</p></div>
  }
  if (audience === 'hote') {
    return <div style={ui.card}><p style={ui.sub}>Pas de fiches pour les hôtes : choisis Photographes, Équipes de ménage ou Dépannage.</p></div>
  }

  const { aujourdhui: a, attente, compteurs: c } = data
  const parVille = new Map<string, number>()
  for (const f of fiches) if (f.statut === 'visible') parVille.set(f.ville, (parVille.get(f.ville) ?? 0) + 1)
  const nb = (k: Filtre) => k === 'toutes' ? fiches.length : fiches.filter(f => k === 'attente' ? f.statut === 'visible' && !f.email1_at : k === 'envoyees' ? f.statut === 'visible' && !!f.email1_at : k === 'revendiquees' ? f.statut === 'revendique' : f.statut === 'retire').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 10 }}>
        <section style={ui.card}>
          <div style={s.k}><PaperPlaneTilt size={14} weight="bold" />Aujourd&apos;hui, toutes audiences</div>
          <div style={s.big}>{a.fiches + a.prospection}<small style={s.small}> / {a.plafond} e-mails</small></div>
          <div style={s.bar}><div style={{ ...s.fill, width: `${Math.min(100, (a.fiches / Math.max(1, a.plafond)) * 100)}%` }} /><div style={{ ...s.fill2, width: `${Math.min(100, (a.prospection / Math.max(1, a.plafond)) * 100)}%` }} /></div>
          <p style={s.line}><span style={s.dot} /> {a.fiches} e-mail{a.fiches > 1 ? 's' : ''} de fiches <span style={{ ...s.dot, background: tint('var(--text-3)', 45) }} /> {a.prospection} de prospection</p>
          <p style={ui.sub}>Plafond partagé : les fiches passent en premier, la prospection prend les places restantes.</p>
        </section>
        <section style={ui.card}>
          <div style={s.k}><HourglassMedium size={14} weight="bold" />En attente d&apos;envoi, toutes audiences</div>
          <div style={s.big}>{attente.fiches}<small style={s.small}> e-mails de fiches</small></div>
          <p style={s.line}>{attente.prospection} e-mail{attente.prospection > 1 ? 's' : ''} de prospection attendent derrière.</p>
          <p style={ui.sub}>Séquences : {data.sequences.length ? data.sequences.map(x => `${({ revendication_photographe: 'Photographes', revendication_menage: 'Ménage', revendication_depannage: 'Dépannage' } as Record<string, string>)[x.cle] ?? x.cle} ${x.active ? 'active' : 'en pause'}`).join(', ') : 'pas encore installées'}.</p>
        </section>
        <section style={ui.card}>
          <div style={s.k}><SealCheck size={14} weight="bold" />Résultats, toutes audiences</div>
          <div style={s.grid4}>
            <div><b style={s.n}>{c.visibles}</b><span style={s.l}>visibles</span></div>
            <div><b style={s.n}>{c.revendiquees}</b><span style={s.l}>revendiquées</span></div>
            <div><b style={s.n}>{c.retirees_par_le_pro}</b><span style={s.l}>retirées par le pro</span></div>
            <div><b style={s.n}>{c.retirees_auto}</b><span style={s.l}>retirées au bout de 14 j</span></div>
          </div>
          <p style={ui.sub}>{c.ecartees} pros écartés par les contrôles (SIRET, entreprise fermée, diffusion partielle, activité).</p>
        </section>
      </div>

      <section style={ui.card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={ui.cardTitle}>Fiches {audience === 'photographe' ? 'des photographes' : audience === 'menage' ? 'des équipes de ménage' : 'du dépannage'}</h3>
          <label style={{ position: 'relative', minWidth: 0, flex: '0 1 260px' }}>
            <MagnifyingGlass size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-3)' }} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Nom ou ville" aria-label="Chercher une fiche" style={{ ...ui.input, paddingLeft: 30 }} />
          </label>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {([['toutes', 'Toutes'], ['attente', 'E-mail en attente'], ['envoyees', 'E-mail envoyé'], ['revendiquees', 'Revendiquées'], ['retirees', 'Retirées']] as Array<[Filtre, string]>).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setFiltre(k)} style={{ ...ui.pill, cursor: 'pointer', fontFamily: 'inherit', ...(filtre === k ? { background: 'var(--accent-bg)', borderColor: 'var(--accent-border)', color: 'var(--accent-text)' } : {}) }}>{l} · {nb(k)}</button>
          ))}
        </div>
        {parVille.size > 0 && <p style={{ ...ui.sub, marginBottom: 10 }}>Visibles par ville : {Array.from(parVille).sort((x, y) => y[1] - x[1]).map(([v, n]) => `${v} ${n}`).join(' · ')}</p>}
        {liste.length === 0 ? <p style={ui.sub}>Aucune fiche ici.</p> : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {liste.slice(0, 300).map(f => {
              const e = etat(f)
              const fin = f.statut === 'visible' && f.expire_le ? date(f.expire_le) : null
              return (
                <div key={f.id} style={s.row}>
                  <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                    <div style={s.nom}>{f.nom}</div>
                    <div style={s.meta}>{METIER_LABEL[f.metier]} · {f.ville}</div>
                  </div>
                  <span style={{ ...ui.pill, color: e.color, borderColor: tint(e.color, 35), background: tint(e.color, 10) }}>{e.label}</span>
                  <div style={s.dates}>
                    {f.email1_at && <span><PaperPlaneTilt size={12} weight="bold" /> {date(f.email1_at)}</span>}
                    {f.relance_at && <span>Relance {date(f.relance_at)}</span>}
                    {fin && <span><Trash size={12} weight="bold" /> retrait auto {fin}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  k: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 8 },
  big: { fontFamily: 'var(--font-fraunces), serif', fontSize: 30, fontWeight: 400, color: 'var(--text)', lineHeight: 1.1 },
  small: { fontFamily: 'inherit', fontSize: 13, color: 'var(--text-3)' },
  bar: { display: 'flex', height: 6, borderRadius: 99, background: 'var(--bg)', overflow: 'hidden', margin: '10px 0 8px' },
  fill: { background: 'var(--accent-text)' },
  fill2: { background: tint('var(--text-3)', 45) },
  dot: { display: 'inline-block', width: 8, height: 8, borderRadius: 99, background: 'var(--accent-text)', margin: '0 2px 0 6px' },
  line: { fontSize: 13, color: 'var(--text-2)', margin: '0 0 6px', lineHeight: 1.5 },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, margin: '4px 0 10px' },
  n: { display: 'block', fontFamily: 'var(--font-fraunces), serif', fontSize: 24, fontWeight: 400, color: 'var(--text)' },
  l: { fontSize: 12, color: 'var(--text-3)' },
  row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', padding: '11px 2px', borderTop: '1px solid var(--border)' },
  nom: { fontSize: 14, fontWeight: 600, color: 'var(--text)', overflowWrap: 'anywhere' },
  meta: { fontSize: 12.5, color: 'var(--text-3)' },
  dates: { display: 'flex', flexWrap: 'wrap', gap: '4px 12px', fontSize: 12.5, color: 'var(--text-2)', minWidth: 0 },
}
