'use client'

// Envoyer un texte : un bouton principal selon le voyageur, le reste derrière
// « … ». Rien ne part tout seul : WhatsApp ou l'e-mail s'ouvre, l'hôte envoie.
import { useState } from 'react'
import { Check, Copy, Envelope, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { normalizePhone } from '@/lib/security/normalize-identifier'
import MenuPlus, { type ChoixPlus } from './MenuPlus'

export const waUrl = (tel: string, texte?: string) => `https://wa.me/${normalizePhone(tel).replace(/\D/g, '')}${texte ? `?text=${encodeURIComponent(texte)}` : ''}`

type Par = 'wa' | 'mail' | 'copie'
export default function Envoyer({ prenom, tel, email, sujet, plateforme, texte, onSent, avant, plus = [] }: {
  prenom?: string | null
  tel?: string | null; email?: string | null; sujet: string
  /** Nom de la plateforme : on y colle le message, c'est le bouton principal */
  plateforme?: string | null
  /** Peut demander un lien au serveur avant d'ouvrir */
  texte: string | (() => Promise<string | null>)
  onSent?: (par: Par) => void
  /** false = il manque quelque chose, on n'envoie pas */
  avant?: () => boolean
  plus?: ChoixPlus[]
}) {
  const [copie, setCopie] = useState(false)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  async function envoyer(par: Par) {
    if (busy || (avant && !avant())) return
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
      onSent?.(par)
    } catch { win?.close(); setErreur("Ce n'est pas passé. Vérifie ta connexion et réessaie.") }
    finally { setBusy(false) }
  }
  const principal: Par = plateforme ? 'copie' : tel ? 'wa' : email ? 'mail' : 'copie'
  const Icone = principal === 'wa' ? WhatsappLogo : principal === 'mail' ? Envelope : copie ? Check : Copy
  const choix: ChoixPlus[] = [
    ...(tel && principal !== 'wa' ? [{ label: 'Envoyer sur WhatsApp', Icon: WhatsappLogo, onClick: () => void envoyer('wa') }] : []),
    ...(email && principal !== 'mail' ? [{ label: 'Envoyer par e-mail', Icon: Envelope, onClick: () => void envoyer('mail') }] : []),
    ...(principal !== 'copie' ? [{ label: 'Copier le texte', Icon: Copy, onClick: () => void envoyer('copie') }] : []),
    ...plus,
  ]
  return (
    <div>
      <div className="me-one">
        <button type="button" className="jc-cta g" disabled={busy} onClick={() => void envoyer(principal)}><Icone size={18} />
          {principal === 'copie' ? copie ? 'Copié' : plateforme ? `Copier pour ${plateforme}` : 'Copier le message' : prenom ? `Envoyer à ${prenom}` : 'Envoyer'}</button>
        <MenuPlus choix={choix} disabled={busy} />
      </div>
      {copie && principal !== 'copie' && <p role="status" style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--accent-text)' }}>Texte copié.</p>}
      {erreur && <p className="jc-err" role="alert" style={{ marginTop: 8 }}>{erreur}</p>}
    </div>
  )
}
