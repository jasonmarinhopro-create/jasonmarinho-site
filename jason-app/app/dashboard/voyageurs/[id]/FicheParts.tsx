'use client'

// Morceaux de la fiche complète d'un voyageur : envoyer un texte, bilan du
// séjour, invitation à revenir. Rien ne part tout seul : l'hôte envoie.
import { useState } from 'react'
import Link from 'next/link'
import {
  Clock, Copy, Envelope, MagicWand, Prohibit, Smiley, SmileyMeh, SmileySad, Star, Users, WhatsappLogo, Check, Bandaids,
} from '@phosphor-icons/react/dist/ssr'
import { CalendarInput } from '@/components/ui/CalendarInput'
import { normalizePhone } from '@/lib/security/normalize-identifier'
import { shiftDay } from '@/lib/calendar/stays'
import {
  AVIS_LABEL, GESTES, POINTS, avisPublic, dansUnAn, dateRappel, finAvisAirbnb, invitation, type Avis, type Bilan, type Geste, type Phase, type Suivi,
} from '@/lib/voyageurs/fiche'
import type { Morceau } from '@/lib/messages/compose'
import { frDate } from '../../reservations/resa'

export const jourLong = (d: string) => frDate(d, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ')
export const waUrl = (tel: string, texte?: string) => `https://wa.me/${normalizePhone(tel).replace(/\D/g, '')}${texte ? `?text=${encodeURIComponent(texte)}` : ''}`

/** WhatsApp, e-mail ou copier. `texte` peut demander un lien au serveur avant d'ouvrir. */
export function Envoyer({ tel, email, sujet, plateforme, texte, onSent }: {
  tel: string | null; email: string | null; sujet: string
  /** Nom de la plateforme : on y colle le message, c'est le bouton principal */
  plateforme?: string | null
  texte: string | (() => Promise<string | null>)
  onSent?: () => void
}) {
  const [copie, setCopie] = useState(false)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  async function envoyer(par: 'wa' | 'mail' | 'copie') {
    if (busy) return
    setErreur('')
    // Onglet ouvert au clic : après un appel au serveur, Safari le bloquerait
    const win = par === 'wa' ? window.open('', '_blank') : null
    setBusy(true)
    try {
      const t = typeof texte === 'string' ? texte : await texte()
      if (!t) { win?.close(); setErreur("Le lien n'a pas pu être créé. Réessaie."); return }
      if (par === 'wa') { const u = waUrl(tel!, t); if (win) win.location.href = u; else window.location.href = u }
      else if (par === 'mail') window.location.href = `mailto:${email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(t)}`
      else {
        try { await navigator.clipboard.writeText(t) } catch { setErreur('La copie est bloquée par ton navigateur : sélectionne le texte à la main.'); return }
        setCopie(true); setTimeout(() => setCopie(false), 2000)
      }
      onSent?.()
    } catch { win?.close(); setErreur("Ce n'est pas passé. Vérifie ta connexion et réessaie.") }
    finally { setBusy(false) }
  }
  const copier = (cl: string) => (
    <button type="button" key="c" className={`jc-cta ${cl}`} disabled={busy} onClick={() => void envoyer('copie')}>
      {copie ? <Check size={15} weight="bold" /> : <Copy size={15} />}{copie ? 'Copié' : plateforme ? `Copier pour ${plateforme}` : 'Copier'}</button>
  )
  return (
    <>
      <div className="jf-w">
        {plateforme && copier('g')}
        {tel && <button type="button" className={`jc-cta ${plateforme ? 'l' : 'g'}`} disabled={busy} onClick={() => void envoyer('wa')}><WhatsappLogo size={16} />WhatsApp</button>}
        {email && <button type="button" className={`jc-cta ${plateforme || tel ? 'l' : 'g'}`} disabled={busy} onClick={() => void envoyer('mail')}><Envelope size={15} />E-mail</button>}
        {!plateforme && copier(tel || email ? 'l' : 'g')}
      </div>
      {erreur && <p className="jc-err" role="alert" style={{ marginTop: 8 }}>{erreur}</p>}
    </>
  )
}

/** Le message prêt : ce que l'app a rempli en vert, ce qui reste en jaune */
export function Bulle({ morceaux }: { morceaux: Morceau[] }) {
  return <div className="jf-bu">{morceaux.map((m, i) => m.t === 'text' ? m.v : <mark key={i} className={m.t === 'trou' ? 't' : ''}>{m.v}</mark>)}</div>
}

const HUMEURS: { key: Avis; Icon: React.ElementType }[] = [{ key: 'oui', Icon: Smiley }, { key: 'bof', Icon: SmileyMeh }, { key: 'non', Icon: SmileySad }]

export function BilanPanel({ prenom, bilan, airbnb, depart, today, onChange, onIncident, onBloquer, merci }: {
  prenom: string; bilan: Bilan | null; airbnb: boolean; depart: string; today: string
  onChange: (b: Bilan) => void; onIncident: () => void; onBloquer: () => void
  /** Message de remerciement prêt (hors Airbnb) */
  merci: React.ReactNode
}) {
  const fin = finAvisAirbnb(depart), points = bilan?.points ?? []
  const avis = bilan ? avisPublic(prenom, bilan.avis, points) : ''
  return (
    <>
      <div>
        <h3>Tu l&apos;accueillerais à nouveau ?</h3>
        <p>{airbnb && fin >= today ? `Airbnb ferme les avis 14 jours après le départ : tu as jusqu'au ${jourLong(fin)}.` : `Ta réponse reste privée. Tu la retrouveras si ${prenom} te recontacte.`}</p>
        <div className="jf-mo">{HUMEURS.map(({ key, Icon }) => (
          <button type="button" key={key} className={bilan?.avis === key ? 'on' : ''} aria-pressed={bilan?.avis === key} onClick={() => onChange({ avis: key, points, le: today })}><Icon size={27} />{AVIS_LABEL[key]}</button>
        ))}</div>
        {bilan && <div className="jf-w" style={{ gap: 6 }}>{POINTS.map(p => (
          <button type="button" key={p} className={`jc-chip${points.includes(p) ? ' on' : ''}`} aria-pressed={points.includes(p)}
            onClick={() => onChange({ ...bilan, points: points.includes(p) ? points.filter(x => x !== p) : [...points, p] })}>{p}</button>
        ))}</div>}
      </div>
      <div>
        {!bilan ? <div style={{ textAlign: 'center', color: 'var(--text-2)' }}><MagicWand size={28} color="var(--accent-text)" /><p style={{ margin: '8px auto 0' }}>Choisis une réponse : {airbnb ? "ton avis Airbnb s'écrit tout seul" : 'ton message de remerciement se prépare'}.</p></div>
          : bilan.avis === 'non' ? (
            <><h3>C&apos;est noté, pour toi seul</h3><p>Ta réponse s&apos;affiche en haut de sa fiche, si {prenom} te recontacte.</p>
              <div className="jf-w"><button type="button" className="jc-cta l" onClick={onIncident}><Bandaids size={15} />Noter un incident</button><button type="button" className="jc-cta l" onClick={onBloquer}><Prohibit size={15} />Bloquer</button></div></>
          ) : airbnb ? (
            fin < today ? <p style={{ margin: 0 }}>Les avis Airbnb sont fermés depuis le {jourLong(fin)}.</p>
              : <><div className="jc-lab">Ton avis public, prêt à coller</div><div className="jf-bu" style={{ marginBottom: 12 }}>{avis}</div><Envoyer tel={null} email={null} sujet="" plateforme="Airbnb" texte={avis} /></>
          ) : merci}
      </div>
    </>
  )
}

type Dates = { date_arrivee: string; date_depart: string }
export function Revenir({ prenom, sejour, phase, logement, canal, bilan, suivi, today, tel, email, peutInviter, plateforme, onSuivi, onOrigine }: {
  prenom: string; sejour: Dates; phase: Phase; logement: string | null; canal: string; bilan: Bilan | null; suivi: Suivi; today: string
  tel: string | null; email: string | null
  /** Venu en direct : le seul cas où une invitation est permise */
  peutInviter: boolean
  plateforme: string | null
  onSuivi: (p: Suivi) => void; onOrigine: () => void
}) {
  const [quand, setQuand] = useState<'an' | 'choix' | 'libre'>('an')
  const [arrivee, setArrivee] = useState('')
  const [depart, setDepart] = useState('')
  const [geste, setGeste] = useState<Geste>('')
  const passe = phase === 'apres' || phase === 'longtemps'

  if (bilan?.avis === 'non') return null
  if (!peutInviter) {
    if (!passe) return null
    if (!plateforme) return (
      <section className="jr-c jf-ri"><span className="x"><b>D&apos;où vient {prenom} ?</b>Après une réservation en direct avec toi, je peux préparer un message pour le faire revenir.</span><button type="button" className="jc-cta l" onClick={onOrigine}>Indiquer son origine</button></section>
    )
    return (
      <section className="jr-c"><h2 className="jf-t2">Avec un voyageur {plateforme}</h2>
        <div className="jf-ab">
          <div><Star size={20} /><b>{canal === 'airbnb' ? 'Laisse-lui un avis' : 'Garde ton bilan'}</b>{canal === 'airbnb' ? 'Il montre que tu as apprécié son séjour.' : 'Ta réponse reste ici, pour toi seul.'}</div>
          <div><Users size={20} /><b>Un retour ? Tu le sauras</b>Ajoute son nouveau séjour ici : ta note et ton bilan sont déjà là.</div>
          <div><Prohibit size={20} /><b>Pas d&apos;invitation en direct</b>{canal === 'airbnb' ? "Airbnb l'interdit, même pour un prochain séjour." : `Ses coordonnées viennent de ${plateforme} : je ne te propose pas de t'en servir.`}</div>
        </div>
      </section>
    )
  }
  if (suivi.jamais) return passe ? <section className="jr-c jf-ri"><span className="x">Tu as choisi de ne plus inviter {prenom}.</span><button type="button" className="jc-lnk" onClick={() => onSuivi({ jamais: false })}>Remettre l&apos;invitation</button></section> : null

  const rappel = suivi.rappel && suivi.rappel >= today ? suivi.rappel : null
  const prochain = dateRappel(sejour, today)
  if (!passe) return (
    <section className="jr-c jf-ri">
      <span className="jc-ic"><Clock size={17} /></span>
      <span className="x">{rappel ? <>Rappel prévu le {jourLong(rappel)} pour inviter {prenom} à revenir.</> : <>Tu aimerais que {prenom} revienne ? Je te le rappelle le lendemain de son départ, avec un message prêt.</>}</span>
      <button type="button" className={rappel ? 'jc-lnk' : 'jc-cta l'} onClick={() => onSuivi({ rappel: rappel ? null : prochain })}>{rappel ? 'Annuler' : 'Me le rappeler'}</button>
    </section>
  )

  const an = dansUnAn(sejour, today)
  const choix = arrivee && depart > arrivee ? { date_arrivee: arrivee, date_depart: depart } : null
  const dates = quand === 'an' ? an : quand === 'choix' ? choix : null
  const texte = invitation(prenom, logement, dates, geste)
  const tuile = (d: string, l: string) => <span className="jc-dt" title={l}><b>{Number(d.slice(8, 10))}</b>{frDate(d, { month: 'short', year: '2-digit' })}</span>
  return (
    <section className="jr-c jf-re">
      <div>
        {phase === 'longtemps' && dates && <div className="jf-vo" aria-hidden>{tuile(sejour.date_arrivee, 'Son séjour')}<span className="hr" />{tuile(dates.date_arrivee, 'Tes dates')}</div>}
        <h2>{phase === 'longtemps' ? `Un petit mot à ${prenom} ?` : `Et si ${prenom} revenait ?`}</h2>
        <p>{suivi.invite_le ? `Tu as préparé une invitation le ${jourLong(suivi.invite_le)}.` : phase === 'longtemps' ? `Son séjour${logement ? ` (${logement})` : ''} date de ${frDate(sejour.date_arrivee, { month: 'long', year: 'numeric' })}. Le message est prêt, tu n'as qu'à l'envoyer.` : 'Tu peux lui écrire maintenant, ou je te le rappelle au bon moment.'}</p>
        <div className="jc-lab">Quelles dates lui proposer ?</div>
        <div className="op">
          <button type="button" className={`jc-chip${quand === 'an' ? ' on' : ''}`} aria-pressed={quand === 'an'} onClick={() => setQuand('an')}>Même période, {an.date_arrivee.slice(0, 4)}</button>
          <button type="button" className={`jc-chip${quand === 'choix' ? ' on' : ''}`} aria-pressed={quand === 'choix'} onClick={() => setQuand('choix')}>Je choisis</button>
          <button type="button" className={`jc-chip${quand === 'libre' ? ' on' : ''}`} aria-pressed={quand === 'libre'} onClick={() => setQuand('libre')}>Sans dates</button>
        </div>
        {quand === 'choix' && <div className="jc-two" style={{ marginBottom: 16 }}>
          <CalendarInput value={arrivee} min={today} ariaLabel="Arrivée proposée" placeholder="Arrivée" onChange={v => { setArrivee(v); if (depart && depart <= v) setDepart('') }} />
          <CalendarInput value={depart} min={arrivee ? shiftDay(arrivee, 1) : today} ariaLabel="Départ proposé" placeholder="Départ" onChange={setDepart} />
        </div>}
        <div className="jc-lab">Un petit geste ?</div>
        <div className="op" style={{ marginBottom: 6 }}>{GESTES.map(g => <button type="button" key={g.key} className={`jc-chip${geste === g.key ? ' on' : ''}`} aria-pressed={geste === g.key} onClick={() => setGeste(g.key)}>{g.label}</button>)}</div>
        {dates && <Link className="jc-lnk" href="/dashboard/calendrier">Vérifier que ces dates sont libres</Link>}
      </div>
      <div>
        <div className="jf-bu" style={{ marginBottom: 14 }}>{texte}</div>
        <Envoyer tel={tel} email={email} sujet="Revenir au logement" texte={texte} onSent={() => onSuivi({ invite_le: today, rappel: null })} />
        <div className="jf-w" style={{ gap: '0 18px', marginTop: 8 }}>
          {rappel ? <button type="button" className="jc-lnk" onClick={() => onSuivi({ rappel: null })}>Rappel le {jourLong(rappel)}, annuler</button>
            : <button type="button" className="jc-lnk" onClick={() => onSuivi({ rappel: prochain })}><Clock size={14} />Me le rappeler le {jourLong(prochain)}</button>}
          <button type="button" className="jc-lnk" style={{ color: 'var(--text-3)' }} onClick={() => onSuivi({ jamais: true, rappel: null })}>Ne plus me le proposer</button>
        </div>
      </div>
    </section>
  )
}
