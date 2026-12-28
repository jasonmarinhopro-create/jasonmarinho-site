'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowSquareOut, CaretDown, Check, Copy, Phone, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { CHANNEL_LABELS, type Channel } from '@/lib/sos/scenarios'
import { remplirSOS, type Parcours, type SejourSOS } from '@/lib/sos/parcours'
import SOSFeedbackBlock from './SOSFeedbackBlock'
import Urgences from './Urgences'

/* Une étape par écran : quoi faire, le message prêt, un bouton. L'étape en
   cours est gardée dans l'onglet (on quitte souvent l'app pour écrire). */

interface Props {
  slug: string
  titre: string
  parcours: Parcours
  canaux: Channel[]
  canalInitial: Channel | null
  sejours: SejourSOS[]
  today: string
}

/** Numéro pour WhatsApp : indicatif compris ; null si on ne peut pas le savoir */
const whatsapp = (tel: string) => {
  const n = tel.replace(/[^\d+]/g, '').replace(/^00/, '+')
  if (n.startsWith('+')) return n.slice(1)
  return /^0[67]\d{8}$/.test(n) ? `33${n.slice(1)}` : null
}

function Copier({ texte, className, label }: { texte: string; className: string; label: string }) {
  const [etat, setEtat] = useState<'' | 'ok' | 'non'>('')
  return (
    <button className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(texte); setEtat('ok') } catch { setEtat('non') }
      setTimeout(() => setEtat(''), 2500)
    }}>
      {etat === 'ok' ? <Check size={16} weight="bold" /> : <Copy size={16} />}
      <span role="status">{etat === 'ok' ? 'Copié' : etat === 'non' ? 'Copie refusée' : label}</span>
    </button>
  )
}

export default function SOSParcours({ slug, titre, parcours: p, canaux, canalInitial, sejours, today }: Props) {
  const [cle, setCle] = useState(sejours[0]?.cle ?? '')
  const sejour = sejours.find(s => s.cle === cle) ?? null
  const [choisi, setChoisi] = useState<Channel | null>(canalInitial)
  const canal = choisi ?? (sejour && canaux.includes(sejour.canal) ? sejour.canal : canaux[0])
  const [k, setK] = useState(0)
  const [ecrit, setEcrit] = useState<Record<string, string>>({})
  const tete = useRef<HTMLHeadingElement>(null)
  const memoire = `sos:${slug}`
  const N = p.etapes.length

  useEffect(() => {
    try { const v = Number(sessionStorage.getItem(memoire)); if (v > 0 && v < N) setK(v) } catch { /* navigation privée */ }
  }, [memoire, N])
  const aller = (n: number) => {
    setK(n)
    try { if (n > 0 && n < N) sessionStorage.setItem(memoire, String(n)); else sessionStorage.removeItem(memoire) } catch { /* idem */ }
    tete.current?.focus({ preventScroll: true })
    tete.current?.closest('.so-h')?.scrollIntoView({ block: 'nearest' })
  }

  const e = p.etapes[k]
  const id = `${k}|${cle}`
  const message = e?.message ? ecrit[id] ?? remplirSOS(e.message, sejour, today) : null
  const wa = message && sejour?.tel ? whatsapp(sejour.tel) : null
  const suite = k < N - 1 ? 'Étape suivante' : 'C’est réglé'
  const modeles = (p.modeles ?? []).filter(m => !m.canaux || m.canaux.includes(canal))
  const nom = (s: SejourSOS) => `${s.prenom ?? 'Voyageur'}, ${s.logement}`

  return (
    <>
      <div className="so-chips" role="group" aria-label="Réservation faite sur">
        {canaux.map(c => <button key={c} className="so-chip" aria-pressed={c === canal} onClick={() => setChoisi(c)}>{CHANNEL_LABELS[c]}</button>)}
      </div>
      {sejours.length > 1 && (
        <div className="so-chips" role="group" aria-label="Séjour concerné">
          {sejours.map(s => <button key={s.cle} className="so-chip" aria-pressed={s.cle === cle} onClick={() => { setCle(s.cle); setChoisi(null) }}>{nom(s)}</button>)}
        </div>
      )}
      <div className="so-g">
        <section className="so-h so-w">
          <div className="so-dots" aria-hidden>{p.etapes.map((_, i) => <i key={i} className={i <= k ? 'o' : ''} />)}</div>
          <p className="so-k">{titre}{k < N ? `, étape ${k + 1} sur ${N}` : ''}{sejours.length === 1 && sejour ? `, ${nom(sejour)}` : ''}</p>
          {e ? (
            <>
              <h1 ref={tete} tabIndex={-1} style={{ outline: 'none' }}>{e.titre}</h1>
              <p>{e.parCanal?.[canal] ?? e.texte}</p>
              {message !== null && (
                <textarea key={id} className="so-m" rows={Math.min(9, Math.max(3, Math.ceil(message.length / 60) + message.split('\n').length - 1))} value={message} aria-label="Message à envoyer, tu peux le modifier"
                  onChange={x => setEcrit(m => ({ ...m, [id]: x.target.value }))} />
              )}
              <div className="so-a">
                {message !== null && <Copier key={id} className="so-b y" texte={message} label={canal === 'direct' || !sejour ? 'Copier le message' : `Copier pour ${CHANNEL_LABELS[canal]}`} />}
                {wa && <a className="so-b" href={`https://wa.me/${wa}?text=${encodeURIComponent(message!)}`} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={17} /> WhatsApp</a>}
                {e.action.type === 'appel' && sejour?.tel && <a className="so-b y" href={`tel:${sejour.tel.replace(/[^\d+]/g, '')}`}><Phone size={16} /> Appeler {sejour.prenom ?? 'le voyageur'}</a>}
                {e.action.type === 'lien' && <a className="so-b y" href={e.action.href} target={e.action.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{e.action.label}{e.action.href.startsWith('http') && <ArrowSquareOut size={15} />}</a>}
                <button className={`so-b${message !== null || e.action.type === 'lien' || (e.action.type === 'appel' && sejour?.tel) ? '' : ' y'}`} onClick={() => aller(k + 1)}>
                  {e.action.type === 'suite' ? e.action.label : suite}
                </button>
                {k > 0 && <button className="so-b" onClick={() => aller(k - 1)}>Revenir</button>}
              </div>
            </>
          ) : (
            <>
              <h1 ref={tete} tabIndex={-1} style={{ outline: 'none' }}>C’est <em>réglé</em></h1>
              <p>Garde tes échanges et tes photos : ils servent de preuve.</p>
              <div className="so-a"><button className="so-b" onClick={() => aller(0)}>Revoir les étapes</button></div>
            </>
          )}
        </section>

        <section className="so-c">
          <h2 className="so-lab">À ne surtout pas faire</h2>
          <ul className="so-no">{p.jamais.map(x => <li key={x}>{x}</li>)}</ul>
        </section>
        <section className="so-c" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <Plier titre="Pour la prochaine fois"><ul>{p.prochaine.map(x => <li key={x}>{x}</li>)}</ul></Plier>
          {p.recours && <Plier titre="Si ça ne suffit pas"><ul>{p.recours.map(x => <li key={x}>{x}</li>)}</ul></Plier>}
          {modeles.map(m => (
            <Plier key={m.titre} titre={m.titre}>
              <div className="so-t">{m.texte}</div>
              <Copier className="so-t2" texte={m.texte} label="Copier" />
            </Plier>
          ))}
        </section>
        <Urgences />
        <div className="so-w"><SOSFeedbackBlock scenario={slug} channel={canal} /></div>
      </div>
    </>
  )
}

function Plier({ titre, children }: { titre: string; children: React.ReactNode }) {
  return <details className="so-d"><summary>{titre}<CaretDown size={15} /></summary>{children}</details>
}
