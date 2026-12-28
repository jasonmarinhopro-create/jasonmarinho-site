'use client'

// « Message et lien » d'une déclaration (28/12/2026, demande de Jason) : le
// texte prêt à envoyer, que l'hôte peut corriger, dans 4 langues. Rien ne part
// tout seul : WhatsApp, l'e-mail ou le partage s'ouvre, l'hôte envoie.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Copy, Envelope, LinkSimple, ShareFat, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { Feuille } from '@/components/pros/Feuille'
import { FEUILLE_CSS } from '@/components/pros/feuille-css'
import InlineStyle from '@/components/ui/InlineStyle'
import { waUrl } from '@/components/messages/Envoyer'
import { whatsappUrl } from '@/lib/pros/partage'
import { generateCheckinLink } from '@/app/dashboard/voyageurs/actions'
import { LANGUES_LIEN, SUJET_LIEN, langueDe, messageDeclaration, type LangueLien } from '@/lib/declarations/message-lien'
import type { PendingDeclaration } from './DeclarationsWidget'

const aujourdhuiParis = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })

export default function MessageLienFeuille({ d, hote, onClose }: { d: PendingDeclaration; hote?: string | null; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(d.lien ?? null)
  const [erreur, setErreur] = useState('')
  const [essai, setEssai] = useState(0)
  const [langue, setLangue] = useState<LangueLien>(() => langueDe(d.voyageur_nationalite))
  /** Textes corrigés à la main, par langue */
  const [ecrits, setEcrits] = useState<Partial<Record<LangueLien, string>>>({})
  const [copie, setCopie] = useState<'message' | 'lien' | null>(null)
  const [partage, setPartage] = useState(false)
  const zone = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { setPartage(typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) }, [])

  // Lien créé dès l'ouverture : au clic, la copie est immédiate (Safari l'exige)
  useEffect(() => {
    if (url || !d.voyageur_id) return
    let vivant = true
    setErreur('')
    generateCheckinLink(d.voyageur_id)
      .then(r => { if (!vivant) return; if (r.url) setUrl(r.url); else setErreur("Le lien n'a pas pu être créé.") })
      .catch(() => { if (vivant) setErreur("Le lien n'a pas pu être créé.") })
    return () => { vivant = false }
  }, [d.voyageur_id, url, essai])

  const texte = !url ? '' : ecrits[langue] ?? messageDeclaration({
    prenom: d.prenom, logement: d.logement_nom, pays: d.logement_pays, arrivee: d.date_arrivee, aujourdhui: aujourdhuiParis(), url, hote,
  }, langue)
  useLayoutEffect(() => {
    const z = zone.current
    if (z) { z.style.height = 'auto'; z.style.height = `${z.scrollHeight}px` }
  }, [texte])

  async function copier(quoi: 'message' | 'lien') {
    setErreur('')
    try {
      await navigator.clipboard.writeText(quoi === 'message' ? texte : url!)
      setCopie(quoi); setTimeout(() => setCopie(c => (c === quoi ? null : c)), 2500)
    } catch {
      setErreur('La copie est bloquée par ton navigateur : le texte est sélectionné, copie-le à la main.')
      zone.current?.focus(); zone.current?.select()
    }
  }

  return (
    <Feuille titre={`Message pour ${d.prenom || d.voyageur_nom}`} onClose={onClose}>
      <InlineStyle css={FEUILLE_CSS} />
      <div className="mn-choix" role="group" aria-label="Langue du message">
        {LANGUES_LIEN.map(l => (
          <button key={l.key} type="button" className={l.key === langue ? 'on' : undefined} aria-pressed={l.key === langue}
            style={{ minHeight: 44 }} onClick={() => { setLangue(l.key); setCopie(null) }}>{l.nom}</button>
        ))}
      </div>
      {url ? <>
        <div className="mn-conv">
          <textarea ref={zone} rows={8} style={{ maxHeight: '42vh', overflowY: 'auto' }} aria-label="Texte du message" value={texte} onChange={e => { const v = e.target.value; setEcrits(p => ({ ...p, [langue]: v })) }} />
          <small>Tu peux modifier le texte avant de l&apos;envoyer.</small>
        </div>
        <button type="button" className="mn-b g gd" onClick={() => void copier('message')}>
          {copie === 'message' ? <><Check size={18} weight="bold" /> Message copié</> : <><Copy size={18} weight="bold" /> Copier le message et le lien</>}
        </button>
        <div className="mn-ronds">
          <a href={d.telephone ? waUrl(d.telephone, texte) : whatsappUrl(texte)} target="_blank" rel="noopener noreferrer"><i><WhatsappLogo size={24} /></i>WhatsApp</a>
          {d.email && <a href={`mailto:${d.email}?subject=${encodeURIComponent(SUJET_LIEN[langue])}&body=${encodeURIComponent(texte)}`}><i><Envelope size={24} /></i>E-mail</a>}
          {partage && <button type="button" onClick={() => { navigator.share({ text: texte }).catch(() => {}) }}><i><ShareFat size={24} /></i>Partager</button>}
          <button type="button" onClick={() => void copier('lien')}><i>{copie === 'lien' ? <Check size={24} /> : <LinkSimple size={24} />}</i>{copie === 'lien' ? 'Lien copié' : 'Lien seul'}</button>
        </div>
      </> : !erreur && <p role="status">Je prépare le lien…</p>}
      {erreur && <p className="mn-err" role="alert">{erreur}</p>}
      {erreur && !url && <button type="button" className="mn-b l" onClick={() => setEssai(n => n + 1)}>Réessayer</button>}
    </Feuille>
  )
}
