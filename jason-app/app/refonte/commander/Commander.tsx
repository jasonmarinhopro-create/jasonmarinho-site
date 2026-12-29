'use client'
import { useState } from 'react'
import { euros } from '@/lib/refonte/regles'
import { commander } from '../actions'

export default function Commander(p: { creation: boolean; prix: number; restantes: number | null; places: number; lien: string; source: string; annule: boolean; email: string }) {
  const [x, setX] = useState({ lien: p.lien, prenom: '', email: p.email, telephone: '' })
  const [accord, setAccord] = useState(false), [prix, setPrix] = useState(p.prix)
  const [erreur, setErreur] = useState(''), [envoi, setEnvoi] = useState(false)
  const champ = (k: keyof typeof x) => ({ id: k, value: x[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setX({ ...x, [k]: e.target.value }) })
  async function payer(e: React.FormEvent) {
    e.preventDefault(); setErreur(''); setEnvoi(true)
    const r = await commander({ ...x, creation: p.creation, accord, prix, source: p.source }).catch(() => ({ error: 'Vérifie ta connexion et réessaie.' }))
    if ('url' in r) { window.location.href = r.url; return }
    if ('prix' in r && typeof r.prix === 'number') setPrix(r.prix)
    setErreur(r.error); setEnvoi(false)
  }
  return (
    <>
      <div><h1>{p.creation ? 'Créer' : 'Refaire'} <em>mon annonce</em></h1></div>
      {p.annule && <p className="rf-c rf-t">Le paiement est annulé, rien n’a été débité.</p>}
      <form className="rf-c" onSubmit={payer} noValidate>
        <div className="rf-px"><b>{euros(prix)}</b><span className="rf-t">une seule fois, pour une annonce</span></div>
        {p.restantes !== null && prix === p.prix && <p className="rf-s">{p.restantes} place{p.restantes > 1 ? 's' : ''} sur {p.places} encore à ce prix</p>}
        {p.creation ? <p className="rf-s">Tu as déjà une annonce sur Airbnb ? <a href="/refonte/commander">Choisis plutôt la refonte</a>, au même prix.</p> : <div><label htmlFor="lien">Le lien de ton annonce Airbnb</label><input type="url" inputMode="url" placeholder="https://www.airbnb.fr/rooms/…" {...champ('lien')} style={{ marginTop: 6 }} /><p className="rf-s" style={{ marginTop: 6 }}>Pas encore d’annonce ? <a href="/refonte/commander?quoi=creation">Je la crée avec toi</a>, au même prix.</p></div>}
        <div className="rf-2">
          <div><label htmlFor="prenom">Ton prénom</label><input type="text" autoComplete="given-name" {...champ('prenom')} style={{ marginTop: 6 }} /></div>
          <div><label htmlFor="email">Ton e-mail</label><input type="email" autoComplete="email" {...champ('email')} style={{ marginTop: 6 }} /></div>
        </div>
        <div><label htmlFor="telephone">Ton téléphone, si tu veux</label><p className="rf-ai">Pour t’appeler si tu bloques. Je ne m’en sers pour rien d’autre.</p><input type="text" inputMode="tel" autoComplete="tel" {...champ('telephone')} /></div>
        <label className="rf-ch"><input type="checkbox" checked={accord} onChange={e => setAccord(e.target.checked)} /><span>Je demande que le travail commence tout de suite, sans attendre la fin du délai de 14 jours, et j’accepte les <a href="https://guidhote.fr/cgvu" target="_blank" rel="noopener">conditions de vente</a>.</span></label>
        {erreur && <p className="rf-e" role="alert">{erreur}</p>}
        <button className="rf-b g" disabled={envoi}>{envoi ? 'Ouverture du paiement…' : `Payer ${euros(prix)}`}</button>
        <p className="rf-s">Tu as 14 jours pour changer d’avis, même après la livraison : je te rembourse tout. Paiement par carte avec Stripe. TVA non applicable, art. 293 B du CGI. Je ne te demande jamais ton mot de passe Airbnb.</p>
      </form>
    </>
  )
}
