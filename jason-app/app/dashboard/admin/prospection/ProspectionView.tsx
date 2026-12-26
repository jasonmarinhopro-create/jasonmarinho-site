'use client'

// Page Admin → Prospection (refonte du 22/12/2026, Jason : « je m'y perds »,
// 4 audiences x 6 onglets). En-tête : titre, voyant d'état, 5 onglets (Vue
// d'ensemble, Fiches à revendiquer, Envois, Contacts, Réglages) et le métier en
// filtre. Séquences et Trouver des contacts sont rangés dans Réglages. Les hôtes
// ne sont plus dans l'interface (0 contact, Driing à part) ; leurs données restent.
// Données chargées par page.tsx (service role après vérification du rôle admin).

import SectionTabs from '@/components/layout/SectionTabs'
import type { EchangeRow } from '@/lib/outreach/echanges'
import { useState } from 'react'
import { SquaresFour, AddressBook, Gear, PaperPlaneTilt, SealCheck, CheckCircle, WarningCircle, XCircle, EnvelopeSimple, Lightning, MagnifyingGlass, LinkSimple } from '@phosphor-icons/react/dist/ssr'
import { etatGeneral, METIERS, METIER_LABEL, type Cible, type Metier } from '@/lib/outreach/overview'
import { PLUS_TARD } from '@/lib/outreach/file'
import SequencesTab from './SequencesTab'
import ContactsTab from './ContactsTab'
import SourcesTab from './SourcesTab'
import SettingsTab from './SettingsTab'
import EnvoisTab from './EnvoisTab'
import FichesTab from './FichesTab'
import OverviewTab from './OverviewTab'
import FileView from './FileView'
import { FILE_CSS } from './file-css'
import { HH_CSS } from '../../hub-css'
import InlineStyle from '@/components/ui/InlineStyle'
import RepliesPanel from './RepliesPanel'
import BacklinksTab from './BacklinksTab'
import type { FichesAdmin } from '@/lib/revendication/service'
import type { BacklinkRow, ContactRow, MailConfig, SendRow, SequenceRow, SettingsRow, Stats } from './shared'

type Tab = 'apercu' | 'fiches' | 'envois' | 'contacts' | 'liens' | 'reglages'
type SubTab = 'envoi' | 'sequences' | 'sources'

const TABS: Array<{ key: Tab; label: string; Icon: React.ElementType }> = [
  { key: 'apercu', label: 'Vue d’ensemble', Icon: SquaresFour },
  { key: 'fiches', label: 'Fiches à revendiquer', Icon: SealCheck },
  { key: 'envois', label: 'Envois', Icon: PaperPlaneTilt },
  { key: 'contacts', label: 'Contacts', Icon: AddressBook },
  { key: 'liens', label: 'Liens', Icon: LinkSimple },
  { key: 'reglages', label: 'Réglages', Icon: Gear },
]
const SUBS: Array<{ key: SubTab; label: string; Icon: React.ElementType; sub: string }> = [
  { key: 'envoi', label: 'Envois et boîte', Icon: EnvelopeSimple, sub: 'Boîte d’envoi, plafond, montée en charge, jours, signature.' },
  { key: 'sequences', label: 'Séquences', Icon: Lightning, sub: 'Les e-mails envoyés à chaque étape, pour le métier choisi.' },
  { key: 'sources', label: 'Trouver des contacts', Icon: MagnifyingGlass, sub: 'Importer des pros pour le métier choisi.' },
]
/** Onglets où « Tous les métiers » a un sens ; ailleurs on travaille sur un métier à la fois. */
const TOUS_OK: Tab[] = ['apercu', 'fiches', 'envois']
/** Onglets sans métier (sites pour les liens) */
const SANS_METIER: Tab[] = ['liens']

export default function ProspectionView({ sequences, contacts, settings, config, today, sends = [], fiches = null, stats, backlinks = null, echanges = null }: {
  sequences: SequenceRow[]; contacts: ContactRow[]; settings: SettingsRow; config: MailConfig; today: string; sends?: SendRow[]; fiches?: FichesAdmin | null; stats: Stats; backlinks?: BacklinkRow[] | null; echanges?: EchangeRow[] | null
}) {
  const [tab, setTab] = useState<Tab>('apercu')
  const [sub, setSub] = useState<SubTab>('envoi')
  const [metier, setMetier] = useState<Metier | 'tous'>('tous')
  const [dernier, setDernier] = useState<Metier>('photographe')
  /** « Une personne à la fois » : la file prend toute la page */
  const [enFile, setEnFile] = useState(false)

  const tousOk = TOUS_OK.includes(tab)
  const actif: Metier = metier === 'tous' ? dernier : metier
  const choisir = (m: Metier | 'tous') => { setMetier(m); if (m !== 'tous') setDernier(m) }

  function go(cible: Cible, m?: Metier) {
    if (m) choisir(m)
    if (cible === 'reponses') setEnFile(true)
    else if (cible === 'liens') setTab('liens')
    else if (cible === 'fiches') setTab('fiches')
    else { setSub(cible === 'sources' ? 'sources' : cible === 'sequences' ? 'sequences' : 'envoi'); setTab('reglages') }
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const ceiling = settings.warmup.supported ? settings.warmup.ceiling : settings.daily_cap
  const etat = etatGeneral({ configured: config.configured, paused: settings.paused, cap: settings.daily_cap, ceiling, sentToday: stats.sentToday, errors7: stats.errors7, preview: settings.warmup.preview })
  const visibles = fiches?.migration ? fiches.compteurs.visibles : 0
  const dueReminders = contacts.filter(c => c.audience !== 'hote' && c.next_action && c.next_action !== PLUS_TARD && c.next_action_on && c.next_action_on <= today).length
  const tone = etat.niveau === 'ok' ? s.ok : etat.niveau === 'warn' ? s.warn : s.err

  if (enFile) return (
    <div className="pf" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={HH_CSS + FILE_CSS} />
      <FileView contacts={contacts} metier={metier} today={today} onFin={() => { setEnFile(false); window.scrollTo({ top: 0 }) }}
        suiviActif={METIERS.filter(m => sequences.some(q => q.audience === m && q.trigger === 'etape' && q.trigger_stage === 'interesse' && q.enabled))} />
    </div>
  )

  return (
    <div className="pf" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={HH_CSS + FILE_CSS} />
      <section className="jm-block">
        <div style={s.top}>
          <div style={{ minWidth: 0, flex: '1 1 300px' }}>
            <h1 style={s.h1}>Prospection</h1>
          </div>
          <div style={{ ...s.state, ...tone.box }}>
            {etat.niveau === 'ok' ? <CheckCircle size={22} weight="fill" style={tone.icon} /> : etat.niveau === 'warn' ? <WarningCircle size={22} weight="fill" style={tone.icon} /> : <XCircle size={22} weight="fill" style={tone.icon} />}
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: 14, ...tone.text }}>{etat.titre}</strong>
              {(etat.niveau !== 'ok' || dueReminders > 0) && <span style={{ fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.45 }}>{etat.niveau !== 'ok' ? etat.detail : ''}{dueReminders ? ` ${dueReminders} note${dueReminders > 1 ? 's' : ''} à la date du jour dans Contacts.` : ''}</span>}
            </div>
          </div>
        </div>
        <div style={s.nav}>
          <SectionTabs label="Section" value={tab} onChange={setTab}
            tabs={TABS.map(t => t.key === 'fiches' ? { ...t, court: 'Fiches', n: visibles } : t.key === 'apercu' ? { ...t, court: 'Aperçu' } : t)} />
          {!SANS_METIER.includes(tab) && <div style={s.chips} role="radiogroup" aria-label="Métier">
            <span style={{ fontSize: 12, color: 'var(--text-3)', marginRight: 2 }}>Métier</span>
            {tousOk && <button type="button" role="radio" aria-checked={metier === 'tous'} onClick={() => choisir('tous')} style={{ ...s.chip, ...(metier === 'tous' ? s.chipOn : {}) }}>Tous</button>}
            {METIERS.map(m => {
              const on = tousOk ? metier === m : actif === m
              return <button key={m} type="button" role="radio" aria-checked={on} onClick={() => choisir(m)} style={{ ...s.chip, ...(on ? s.chipOn : {}) }}>{METIER_LABEL[m].court}</button>
            })}
          </div>}
        </div>
      </section>

      {tab === 'apercu' && <OverviewTab metier={metier} contacts={contacts} stats={stats} settings={settings} config={config} fiches={fiches} onGo={go} onFile={() => { setEnFile(true); window.scrollTo({ top: 0 }) }} today={today} backlinks={backlinks} echanges={echanges} />}
      {tab === 'fiches' && <FichesTab audience={metier} data={fiches} contacts={contacts} />}
      {tab === 'envois' && <EnvoisTab audience={metier} sends={sends} contacts={contacts} sequences={sequences} dailyCap={settings.daily_cap} />}
      {tab === 'contacts' && <RepliesPanel audience={actif} contacts={contacts} />}
      {tab === 'contacts' && <ContactsTab audience={actif} contacts={contacts} sequences={sequences} today={today} />}
      {tab === 'liens' && <BacklinksTab rows={backlinks} contacts={contacts} />}
      {tab === 'reglages' && (
        <>
          <section className="jm-block" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px 16px' }}>
            <SectionTabs label="Réglages" value={sub} onChange={setSub}
              tabs={SUBS.map(t => t.key === 'sources' ? { ...t, court: 'Trouver' } : t.key === 'envoi' ? { ...t, court: 'Envois' } : t)} />
            <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{SUBS.find(x => x.key === sub)?.sub}</span>
          </section>
          {sub === 'envoi' && <SettingsTab settings={settings} config={config} today={today} />}
          {sub === 'sequences' && <SequencesTab audience={actif} sequences={sequences} contacts={contacts} />}
          {sub === 'sources' && <SourcesTab audience={actif} placesKey={config.placesKey} placesUsed={config.placesUsed ?? null} />}
        </>
      )}
    </div>
  )
}

const AMB = 'var(--ton-ambre)'
const s = {
  top: { display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'flex-start' },
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 300, fontSize: 34, lineHeight: 1.15, color: 'var(--text)' },
  state: { display: 'flex', gap: 10, alignItems: 'center', padding: '9px 16px', borderRadius: 14, maxWidth: 520, minWidth: 0 },
  nav: { display: 'flex', flexWrap: 'wrap', gap: '10px 16px', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--line-soft)' },
  n: { fontSize: 11, fontWeight: 800, padding: '1px 7px', borderRadius: 999, background: 'var(--tile-bg)', color: 'var(--text-2)' },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  chip: { padding: '8px 14px', borderRadius: 999, border: 0, background: 'var(--tile-bg)', fontSize: 13.5, fontWeight: 500, color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'inherit' },
  chipOn: { background: 'var(--tab-pill)', color: 'var(--tab-on)', fontWeight: 600 },
  ok: { box: { background: 'var(--accent-bg)' }, icon: { color: 'var(--accent-text)', flexShrink: 0 }, text: { color: 'var(--accent-text)' } },
  warn: { box: { background: `color-mix(in srgb, ${AMB} 10%, transparent)` }, icon: { color: AMB, flexShrink: 0 }, text: { color: 'var(--ton-ambre-fonce)' } },
  err: { box: { background: 'color-mix(in srgb, var(--danger) 9%, transparent)' }, icon: { color: 'var(--danger)', flexShrink: 0 }, text: { color: 'var(--danger)' } },
} satisfies Record<string, React.CSSProperties | Record<string, React.CSSProperties>>
