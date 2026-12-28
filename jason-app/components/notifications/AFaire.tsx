'use client'
// Une chose à faire, avec le bouton qui la fait (28/12/2026, maquette v2). Même
// composant dans la cloche, sur la page Notifications et sur l'accueil.
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import {
  Broom, CalendarX, CalendarBlank, ChatCircleText, Check, ChatCircleDots, Copy, CurrencyEur, EnvelopeSimple, FileText, HandWaving, IdentificationCard,
  PaperPlaneTilt, ShieldCheck, Signature, Tray, Wallet, Warning, Coffee,
} from '@phosphor-icons/react/dist/ssr'
import type { Dest, Todo, TodoKind } from '@/lib/notifications/afaire'
import { agir, annuler, fermer, ouvrir, useCloche } from './cloche'

const ICONE: Record<TodoKind, ReactNode> = {
  panne: <Warning size={17} weight="bold" />, calendrier: <CalendarX size={17} weight="bold" />, message: <ChatCircleText size={17} weight="bold" />, menage: <Broom size={17} weight="bold" />,
  contrat: <Signature size={17} weight="bold" />, declaration: <IdentificationCard size={17} weight="bold" />, caution: <ShieldCheck size={17} weight="bold" />, loyer: <CurrencyEur size={17} weight="bold" />,
  stripe: <Wallet size={17} weight="bold" />, demande: <HandWaving size={17} weight="bold" />, devis: <FileText size={17} weight="bold" />, planning: <CalendarBlank size={17} weight="bold" />,
  demande_hote: <HandWaving size={17} weight="bold" />, question: <ChatCircleDots size={17} weight="bold" />, mails: <EnvelopeSimple size={17} weight="bold" />, qg: <Tray size={17} weight="bold" />,
}

const prets = (t: Todo) => t.dests.filter(d => d.mail && !d.manque)
const confirmation = (t: Todo): string => {
  if (t.mode === 'argent') return `${t.montant ?? 'Caution'} libéré${t.montant ? 's' : 'e'}${t.dests[0]?.mail ? `, ${t.dests[0].nom} est prévenu par e-mail` : ''}`.replace('est prévenu', 'reçoit un message')
  const l = prets(t)
  return l.length === 1 ? `Envoyé à ${l[0].nom}` : `Envoyé à ${l.length} personnes`
}

async function copier(texte: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texte); return true } catch { return false }
}

/** Ce que fait le bouton principal, au toucher */
async function principal(t: Todo) {
  if (t.mode === 'envoi') agir(t, t.dests.map(d => d.id), confirmation(t))
  else if (t.mode === 'copie' && t.dests[0]?.texte) {
    if (await copier(t.dests[0].texte)) agir(t, [t.dests[0].id], `Copié. Colle-le dans ${t.plateforme ?? 'ta messagerie'}`)
    else ouvrir(t.key)
  } else ouvrir(t.key)
}

function LigneDest({ t, d }: { t: Todo; d: Dest }) {
  const [copie, setCopie] = useState(false)
  return (
    <div className="nt-dest">
      <span className="nt-tx">{d.nom}<small>{d.detail}{d.manque ? ' · il manque une info' : d.mail ? ' · par e-mail' : ' · sans e-mail'}</small></span>
      {d.manque || (!d.mail && !d.texte) ? <Link href={t.href} prefetch={false} className="nt-b">{d.manque ? 'Compléter' : 'Ouvrir'}</Link>
        : !d.mail && d.texte ? (
          <button type="button" className="nt-b" disabled={copie} onClick={async () => {
            if (!(await copier(d.texte!))) return
            setCopie(true)
            void fetch('/api/notifications/agir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'copie', ids: [d.id] }), keepalive: true }).catch(() => undefined)
          }}>{copie ? <><Check size={14} weight="bold" /> Copié</> : <><Copy size={14} weight="bold" /> Copier</>}</button>
        ) : <span className="nt-when">prêt</span>}
    </div>
  )
}

export function Detail({ t }: { t: Todo }) {
  const l = prets(t), pro = t.kind === 'devis'
  const refermer = <button type="button" className="nt-b" onClick={() => fermer(t.key)}>{t.mode === 'argent' ? 'Pas encore' : 'Fermer'}</button>
  if (t.mode === 'argent') return (
    <div className="nt-d">
      <p>Le logement est en bon état ? {t.montant ? `Les ${t.montant} ne pourront` : 'La somme ne pourra'} plus être {t.montant ? 'retenus' : 'retenue'} ensuite.</p>
      <div className="nt-acts">
        <button type="button" className="nt-b v" onClick={() => agir(t, [t.dests[0].id], confirmation(t), { direct: true })}>Oui, libérer{t.montant ? ` ${t.montant}` : ''}</button>
        {refermer}
      </div>
      <p className="nt-src">Des dégâts ? <Link href={t.href} prefetch={false} style={{ color: 'inherit' }}>Garde tout ou partie de la caution</Link>.</p>
    </div>
  )
  if (t.mode === 'groupe') return (
    <div className="nt-d">
      {t.dests.map(d => <LigneDest key={d.id} t={t} d={d} />)}
      <div className="nt-acts">
        {l.length > 0 && <button type="button" className="nt-b v" onClick={() => agir(t, l.map(d => d.id), confirmation(t))}><PaperPlaneTilt size={15} weight="bold" /> {l.length > 1 ? `Envoyer les ${l.length} e-mails` : `Envoyer à ${l[0].nom}`}</button>}
        {refermer}
      </div>
    </div>
  )
  return (
    <div className="nt-d">
      {t.kind === 'message' ? <div className="nt-msg">{t.apercu}</div> : <p>{t.apercu}</p>}
      {t.mode === 'envoi' && t.kind === 'message' && <p className="nt-src">E-mail envoyé en ton nom. {t.dests[0].nom} te répond directement dans ta boîte.</p>}
      <div className="nt-acts">
        <button type="button" className="nt-b v" onClick={() => void principal(t)}>{t.mode === 'copie' ? <Copy size={15} weight="bold" /> : <PaperPlaneTilt size={15} weight="bold" />} {t.bouton}</button>
        {t.kind === 'message' && <button type="button" className="nt-b" onClick={() => agir(t, t.dests.map(d => d.id), 'Noté comme déjà envoyé', { type: 'copie' })}>Déjà envoyé</button>}
        {refermer}
      </div>
      {(t.kind === 'message' || pro) && <p className="nt-src"><Link href={t.href} prefetch={false} style={{ color: 'inherit' }}>{pro ? 'Ouvrir le devis' : 'Modifier le message'}</Link></p>}
    </div>
  )
}

export function Ligne({ t, multi, onQuitter }: { t: Todo; multi?: boolean; onQuitter?: () => void }) {
  const e = useCloche().etats[t.key]
  if (e?.s === 'regle') return null
  if (e?.s === 'parti' || e?.s === 'envoi' || e?.s === 'fait') return (
    <div className="nt-w"><div className="nt-r">
      <span className="nt-ic ok"><Check size={16} weight="bold" /></span>
      <span className="nt-tx" role="status">{e.s === 'envoi' && t.mode === 'argent' ? 'Libération en cours…' : e.texte}</span>
      {e.s === 'parti' && <button type="button" className="nt-b" onClick={() => annuler(t.key)}>Annuler</button>}
    </div></div>
  )
  const ouvert = e?.s === 'ouvert'
  const sous = <small className={e?.s === 'erreur' ? 'err' : undefined} role={e?.s === 'erreur' ? 'alert' : undefined}>{e?.s === 'erreur' ? e.texte : [multi ? t.lieu : null, t.sous].filter(Boolean).join(' · ')}</small>
  const icone = <span className={`nt-ic${t.niveau === 'panne' ? ' x' : t.niveau === 'bientot' ? ' y' : ''}`}>{ICONE[t.kind]}</span>
  if (t.mode === 'ouvrir') return (
    <div className="nt-w"><Link href={t.href} prefetch={false} className="nt-r" onClick={onQuitter}>{icone}<span className="nt-tx">{t.titre}{sous}</span><span className="nt-b">{t.bouton}</span></Link></div>
  )
  return (
    <div className="nt-w">
      <div className="nt-r">
        {icone}
        <button type="button" className="nt-tx" aria-expanded={ouvert} onClick={() => (ouvert ? fermer(t.key) : ouvrir(t.key))}>{t.titre}{sous}</button>
        {!ouvert && <button type="button" className="nt-b" onClick={() => void principal(t)}>{t.bouton}</button>}
      </div>
      {ouvert && <Detail t={t} />}
    </div>
  )
}

/** Boutons de la carte verte (page Notifications) */
export function HeroActions({ t }: { t: Todo }) {
  const e = useCloche().etats[t.key]
  if (e?.s === 'parti') return <div className="nt-acts"><button type="button" className="nt-b" onClick={() => annuler(t.key)}>Annuler</button></div>
  if (e?.s === 'envoi' || e?.s === 'fait') return null
  if (e?.s === 'ouvert') return <Detail t={t} />
  if (t.mode === 'ouvrir') return <div className="nt-acts"><Link href={t.href} prefetch={false} className="nt-b v">{t.bouton}</Link></div>
  const seul = t.mode === 'envoi' && t.dests.length === 1 && t.kind !== 'devis'
  return (
    <div className="nt-acts">
      <button type="button" className="nt-b v" onClick={() => void principal(t)}>{t.mode === 'copie' ? <Copy size={16} weight="bold" /> : t.mode === 'argent' ? null : <PaperPlaneTilt size={16} weight="bold" />} {seul && t.bouton === 'Envoyer' ? `Envoyer à ${t.dests[0].nom}` : t.bouton}</button>
      {t.mode !== 'argent' && t.mode !== 'groupe' && <button type="button" className="nt-b" onClick={() => ouvrir(t.key)}>Lire avant</button>}
    </div>
  )
}

export function RienAFaire({ texte }: { texte: string }) {
  return <div className="nt-zero"><Coffee size={30} weight="light" color="var(--accent-text)" /><b>Rien à faire, profite</b><span>{texte}</span></div>
}
