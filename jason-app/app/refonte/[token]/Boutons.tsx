'use client'
import { useState } from 'react'
import { Check, Copy, FilePdf } from '@phosphor-icons/react/dist/ssr'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { MAIL_COHOTE } from '@/lib/refonte/regles'
import { demanderRemboursement, feuVert } from '../actions'

export function Copier({ texte, nom, petit }: { texte: string; nom: string; petit?: boolean }) {
  const [etat, setEtat] = useState<'' | 'ok' | 'non'>('')
  async function copier() {
    try { await navigator.clipboard.writeText(texte); setEtat('ok') } catch { setEtat('non') }
    setTimeout(() => setEtat(''), 2000)
  }
  const I = etat === 'ok' ? Check : Copy
  return <button type="button" className={`rf-cp np${petit ? ' i' : ''}`} onClick={copier} aria-label={`Copier ${nom}`}><I size={15} weight="bold" />{!petit && (etat === 'ok' ? 'Copié' : etat === 'non' ? 'Sélectionne le texte' : 'Copier')}</button>
}
export const Imprimer = ({ children }: { children: React.ReactNode }) => <button type="button" className="rf-b c np" onClick={() => window.print()}><FilePdf size={18} />{children}</button>

export function Renoncer({ jeton, texte }: { jeton: string; texte: string }) {
  const { confirm, dialog } = useConfirm()
  const [envoi, setEnvoi] = useState(false), [erreur, setErreur] = useState('')
  async function aller() {
    if (!(await confirm({ title: 'Renoncer au contrat', message: 'Je te rembourse tout sur la même carte, sous 14 jours au plus tard. Tu reçois tout de suite un e-mail qui le confirme.', confirmLabel: 'Confirmer et être remboursé', cancelLabel: 'Garder ma commande' }))) return
    setEnvoi(true)
    const r = await demanderRemboursement(jeton).catch(() => ({ error: 'Vérifie ta connexion et réessaie.' }))
    if ('error' in r) setErreur(r.error)
    setEnvoi(false)
  }
  return <section className="rf-c np"><h3>Changer d’avis</h3><p className="rf-t">{texte}</p>{erreur && <p className="rf-e" role="alert">{erreur}</p>}<button type="button" className="rf-b n" onClick={aller} disabled={envoi}>{envoi ? 'Envoi…' : 'Renoncer au contrat ici'}</button>{dialog}</section>
}

/** Après la livraison : Jason met tout en ligne, invité comme co-hôte par le client */
export function MiseEnLigne({ jeton, demande, fait, creation }: { creation?: boolean; jeton: string; demande: boolean; fait: boolean }) {
  const { confirm, dialog } = useConfirm()
  const [envoi, setEnvoi] = useState(false), [erreur, setErreur] = useState('')
  async function aller() {
    if (!(await confirm({ title: 'Me confier la mise en ligne', message: 'Tu valides ton annonce telle quelle. Je modifie seulement ton titre, ta description, tes photos, tes légendes, tes équipements et tes règles de la maison. Je ne touche ni à tes prix, ni à ton calendrier, ni à tes messages.', confirmLabel: 'Oui, mets-la en ligne', cancelLabel: 'Pas encore' }))) return
    setEnvoi(true)
    const r = await feuVert(jeton).catch(() => ({ error: 'Vérifie ta connexion et réessaie.' }))
    if ('error' in r) setErreur(r.error)
    setEnvoi(false)
  }
  if (fait) return <section className="rf-c np"><h2>Ton annonce est <em>en ligne</em></h2><p className="rf-t">Pense à retirer mon accès. Sur Airbnb : Annonces, ton annonce, Co-hôtes, Jason, puis « Supprimer le co-hôte ».</p></section>
  return (
    <section className="rf-c np" id="mise-en-ligne">
      <h2>{demande ? <>C’est noté, <em>il me faut ton invitation</em></> : <>Ça te plaît ? <em>Je la mets en ligne pour toi</em></>}</h2>
      <p className="rf-t">{demande ? 'Si tu ne m’as pas encore invité, voici comment faire. Je mets tout en ligne dans les 3 jours ouvrés après ton invitation.' : 'Tu n’as rien à copier, c’est compris dans le prix. Tu m’invites comme co-hôte, sans jamais me donner ton mot de passe, et tu retires mon accès dès que c’est fait.'}</p>
      <ol className="rf-ol">
        {creation && <li><i>1</i><span>Crée ton annonce sur Airbnb avec ton compte : adresse, type de logement, prix, quelques photos et un titre provisoire. Publie-la, puis bloque tout de suite ton calendrier. Toi seul peux le faire : Airbnb te demande ton identité et ton numéro d’enregistrement.</span></li>}
        <li><i>{creation ? 2 : 1}</i><span>Sur Airbnb : Annonces, ton annonce, « Co-hôtes », puis « Inviter un co-hôte ».</span></li>
        <li><i>{creation ? 3 : 2}</i><span>Écris mon adresse : <b style={{ fontWeight: 600 }}>{MAIL_COHOTE}</b> <Copier petit texte={MAIL_COHOTE} nom="mon adresse" /></span></li>
        <li><i>{creation ? 4 : 3}</i><span>Choisis « Accès intégral » : c’est le seul qui permet de modifier une annonce. Laisse les versements vides, je ne prends rien sur tes réservations.{creation && ' Quand je te préviens, ouvre ton calendrier.'}</span></li>
      </ol>
      <p className="rf-s">Cet accès ouvre aussi tes messages, ton calendrier, tes réservations et le montant de tes revenus, mais jamais ton compte bancaire. Je n’utilise que la partie annonce. Tu préfères garder la main ? Copie tout toi-même, le résultat est le même.</p>
      {erreur && <p className="rf-e" role="alert">{erreur}</p>}
      {!demande && <button type="button" className="rf-b" onClick={aller} disabled={envoi}>{envoi ? 'Envoi…' : 'C’est bon pour moi, mets-la en ligne'}</button>}
      {dialog}
    </section>
  )
}
