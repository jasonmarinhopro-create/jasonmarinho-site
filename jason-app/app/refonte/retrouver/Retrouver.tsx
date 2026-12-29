'use client'
import { useState } from 'react'
import { EnvelopeSimpleOpen, PaperPlaneTilt } from '@phosphor-icons/react/dist/ssr'
import { retrouverCommande } from '../actions'

export default function Retrouver() {
  const [email, setEmail] = useState(''), [etat, setEtat] = useState<'' | 'envoi' | 'ok'>(''), [erreur, setErreur] = useState('')
  async function aller(e: React.FormEvent) {
    e.preventDefault(); setEtat('envoi'); setErreur('')
    const r = await retrouverCommande(email).catch(() => ({ error: 'Vérifie ta connexion et réessaie.' }))
    if ('error' in r) { setErreur(r.error); setEtat('') } else setEtat('ok')
  }
  if (etat === 'ok') return <section className="rf-c rf-v" role="status"><EnvelopeSimpleOpen size={44} color="#FFD56B" /><h1>Regarde <em>ta boîte mail</em></h1><p>Si une commande existe avec {email.trim()}, son lien vient de partir. Pense à regarder dans les indésirables.</p><button type="button" className="rf-b c" onClick={() => setEtat('')}>Essayer une autre adresse</button></section>
  return <section className="rf-c rf-v"><h1>Retrouve <em>ta commande</em></h1><p>Tape l’adresse e-mail de ta commande. Je t’envoie le lien de ton espace, sans mot de passe.</p>
    <form onSubmit={aller} style={{ display: 'grid', gap: 12 }}><input type="email" aria-label="Ton adresse e-mail" placeholder="Ton adresse e-mail" autoComplete="email" required maxLength={160} value={email} onChange={e => setEmail(e.target.value)} />{erreur && <p className="rf-e" role="alert" style={{ color: '#8E2F16' }}>{erreur}</p>}<button className="rf-b" disabled={etat === 'envoi'}><PaperPlaneTilt size={18} weight="bold" />{etat === 'envoi' ? 'Envoi…' : 'Recevoir mon lien'}</button></form></section>
}
