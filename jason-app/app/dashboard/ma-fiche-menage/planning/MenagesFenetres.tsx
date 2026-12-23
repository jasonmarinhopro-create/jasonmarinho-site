'use client'

// Fenêtres de « Mes ménages » (feuille qui monte du bas sur téléphone) :
// terminer un ménage, en noter un à la main, ajouter le planning d'un hôte,
// demander son lien. Maquettes validées par Jason (23/12/2026).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Camera, Check, Copy, PaperPlaneTilt, Plus, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { CalendarInput, TimePickerInput } from '@/components/ui/CalendarInput'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/images/compress'
import { addPlanningLink, marquerManuel, markMenageTermine, noterMenage, preparePhotoUploads } from './actions'
import type { PlanningSlot } from './PlanningMenage'

const MAX_PHOTOS = 8
const LIEN_PLANNING = 'https://app.guidhote.fr/dashboard/calendrier?menage=1'
export const MSG_LIEN = `Bonjour, pour ne rater aucun ménage, pouvez-vous m’envoyer le lien de votre planning Guidhôte ? Vos départs s’ajouteront ensuite tout seuls à mon agenda.\n\nIl se copie ici, bouton « Copier le lien du planning » :\n${LIEN_PLANNING}`
export const MSG_EXPIRE = `Bonjour, le lien de votre planning Guidhôte ne marche plus chez moi. Pouvez-vous m’envoyer le nouveau ?\n\nIl se copie ici, bouton « Copier le lien du planning » :\n${LIEN_PLANNING}`

export function Feuille({ titre, onClose, bloque, children }: { titre: ReactNode; onClose: () => void; bloque?: boolean; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  const fermer = useRef(onClose)
  fermer.current = () => { if (!bloque) onClose() }
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus()
    const defil = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer.current() }
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = defil; avant?.focus?.() }
  }, [])
  return createPortal(
    <div className="mn-voile" onMouseDown={e => { if (e.target === e.currentTarget) fermer.current() }}>
      <div ref={boite} tabIndex={-1} className="mn-feuille" role="dialog" aria-modal="true" aria-labelledby="mn-titre">
        <div className="mn-tete"><h3 id="mn-titre">{titre}</h3><button type="button" onClick={() => fermer.current()}>Fermer</button></div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

/** Message à envoyer : WhatsApp ou copie. Le pro choisit lui-même le destinataire. */
export function EnvoyerMessage({ texte }: { texte: string }) {
  const [copie, setCopie] = useState(false)
  return (
    <div className="mn-acts">
      <a className="mn-b g" href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={18} weight="bold" /> Envoyer sur WhatsApp</a>
      <button type="button" className="mn-b l" data-apercu-ok onClick={async () => {
        try { await navigator.clipboard.writeText(texte); setCopie(true); setTimeout(() => setCopie(false), 2000) } catch { /* copie refusée par le navigateur */ }
      }}>{copie ? <><Check size={17} weight="bold" /> Copié</> : <><Copy size={17} weight="bold" /> Copier</>}</button>
    </div>
  )
}

/** « C'est fait » : photos et mot pour l'hôte ; noté à la main : un message à envoyer si on veut */
export function FaitFeuille({ slot, onClose }: { slot: PlanningSlot; onClose: () => void }) {
  const [photos, setPhotos] = useState<Array<{ file: File; url: string }>>([])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const urls = useRef<string[]>([])
  useEffect(() => () => urls.current.forEach(u => URL.revokeObjectURL(u)), [])

  function choisir(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_PHOTOS - photos.length)
    e.target.value = ''
    const add = files.map(file => ({ file, url: URL.createObjectURL(file) }))
    urls.current.push(...add.map(a => a.url))
    setPhotos(p => [...p, ...add])
  }

  async function valider() {
    setBusy(true); setError(null)
    try {
      if (slot.manuel) {
        const res = await marquerManuel(slot.manuel.id, slot.date, true)
        if ('error' in res) throw new Error(res.error)
        return onClose()
      }
      let paths: string[] = []
      if (photos.length) {
        const prep = await preparePhotoUploads({ hostId: slot.hostId, date: slot.date, count: photos.length })
        if ('error' in prep) throw new Error(prep.error)
        const sb = createClient()
        paths = await Promise.all(prep.uploads.map(async (u, i) => {
          // 1280 px suffisent pour constater l'état d'une pièce (stockage plus léger)
          const blob = await compressImage(photos[i].file, 1280, 0.72)
          const { error } = await sb.storage.from('menage-photos').uploadToSignedUrl(u.path, u.token, blob, { contentType: 'image/jpeg' })
          if (error) throw new Error('Une photo n’a pas pu être envoyée. Réessaie avec une connexion plus stable.')
          return u.path
        }))
      }
      const res = await markMenageTermine({ hostId: slot.hostId, date: slot.date, logementName: slot.logementName, note, photos: paths })
      if ('error' in res) throw new Error(res.error)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inattendue. Réessaie dans un instant.')
      setBusy(false)
    }
  }

  const qui = slot.clientLabel && slot.clientLabel.length <= 18 ? slot.clientLabel : 'mon client'
  return (
    <Feuille titre={<>{slot.logementName}, c’est fait ?</>} onClose={onClose} bloque={busy}>
      {slot.manuel ? (
        <>
          <p>Il passe en vert dans ta semaine. Pour prévenir ton client, envoie-lui ce message :</p>
          <div className="mn-bulle" style={{ margin: 0 }}>{messageFait(slot)}</div>
          <EnvoyerMessage texte={messageFait(slot)} />
        </>
      ) : (
        <>
          <div className={`mn-photos${photos.length ? '' : ' zero'}`}>
            {photos.map((p, i) => (
              <div key={p.url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Photo ${i + 1}`} />
                <button type="button" disabled={busy} onClick={() => setPhotos(x => x.filter(y => y.url !== p.url))} aria-label={`Retirer la photo ${i + 1}`}>Retirer</button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label><Camera size={28} weight="duotone" />{photos.length ? 'Ajouter' : 'Ajouter des photos (conseillé)'}
                <input type="file" accept="image/*" multiple onChange={choisir} disabled={busy} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
              </label>
            )}
          </div>
          <textarea className="mn-in" rows={3} maxLength={500} value={note} onChange={e => setNote(e.target.value)} aria-label="Un mot pour ton client"
            placeholder="Un mot ? Par exemple une ampoule à changer" />
          <p style={{ fontSize: 13 }}>Seul ton client voit les photos. Elles s’effacent au bout de 90 jours.</p>
        </>
      )}
      {error && <p className="mn-err" role="alert">{error}</p>}
      <div className="mn-acts">
        <button type="button" className="mn-b y" style={{ flex: 1, minHeight: 52 }} onClick={valider} disabled={busy}>
          {slot.manuel ? <Check size={18} weight="bold" /> : <PaperPlaneTilt size={18} weight="bold" />}
          {busy ? 'Un instant…' : slot.manuel ? 'Marquer comme fait' : `Prévenir ${qui}`}
        </button>
      </div>
    </Feuille>
  )
}

function messageFait(s: PlanningSlot): string {
  return `Bonjour, le ménage du logement « ${s.logementName} » est terminé.`
}

/** Noter un ménage soi-même (hôte sans Guidhôte) */
export function NoterForm({ today, jour, onDone }: { today: string; jour?: string; onDone?: () => void }) {
  const vide = { date: jour && jour >= today ? jour : '', heure: '11:00', logement: '', client: '', adresse: '', hebdo: false }
  const [f, setF] = useState(vide)
  const [plus, setPlus] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (x: Partial<typeof f>) => setF(p => ({ ...p, ...x }))
  const champ: React.CSSProperties = { minHeight: 48, fontSize: 16, borderRadius: 14, background: 'var(--bg)', padding: '11px 14px' }

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    const res = await noterMenage(f).catch(() => ({ error: 'Pas de connexion. Réessaie dans un instant.' }))
    setBusy(false)
    if ('error' in res) return setError(res.error)
    setF(vide)
    onDone?.()
  }

  return (
    <form onSubmit={envoyer} style={{ display: 'grid', gap: 14 }}>
      <div className="mn-f">
        <div className="lb">Jour<CalendarInput value={f.date} onChange={date => set({ date })} min={today} placeholder="Choisir" ariaLabel="Jour du ménage" style={champ} /></div>
        <div className="lb">Heure<TimePickerInput value={f.heure} onChange={heure => set({ heure })} style={champ} /></div>
        <label className="w">Logement<input className="mn-in" value={f.logement} maxLength={120} onChange={e => set({ logement: e.target.value })} placeholder="Par exemple Studio Bellecour" /></label>
        {plus && <>
          <label className="w">Adresse<input className="mn-in" value={f.adresse} maxLength={200} onChange={e => set({ adresse: e.target.value })} placeholder="Pour l’itinéraire" /></label>
          <label className="w">Client<input className="mn-in" value={f.client} maxLength={120} onChange={e => set({ client: e.target.value })} placeholder="Par exemple Paul Girard" /></label>
        </>}
        <button type="button" role="switch" aria-checked={f.hebdo} className="mn-sw w" onClick={() => set({ hebdo: !f.hebdo })}>Répéter chaque semaine<i aria-hidden="true" /></button>
      </div>
      {error && <p className="mn-err" role="alert">{error}</p>}
      <div className="mn-acts">
        <button type="submit" className="mn-b g" disabled={busy}><Plus size={17} weight="bold" /> {busy ? 'Un instant…' : 'Ajouter ce ménage'}</button>
        {!plus && <button type="button" className="mn-b l" onClick={() => setPlus(true)}>Adresse et client</button>}
      </div>
    </form>
  )
}

/** Coller le lien du planning d'un hôte */
export function LienForm({ onDone }: { onDone: () => void }) {
  const [lien, setLien] = useState('')
  const [nom, setNom] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <form style={{ display: 'grid', gap: 14 }} onSubmit={async e => {
      e.preventDefault()
      setBusy(true); setError(null)
      const res = await addPlanningLink(lien, nom).catch(() => ({ error: 'Pas de connexion. Réessaie dans un instant.' }))
      setBusy(false)
      if ('error' in res) setError(res.error)
      else onDone()
    }}>
      <div className="mn-f">
        <label className="w">Lien du planning<input className="mn-in" value={lien} onChange={e => setLien(e.target.value)} placeholder="Colle le lien ici" autoCapitalize="off" autoCorrect="off" /></label>
        <label className="w">Nom du client<input className="mn-in" value={nom} onChange={e => setNom(e.target.value)} placeholder="Par exemple Claire Martin" /></label>
      </div>
      {error && <p className="mn-err" role="alert">{error}</p>}
      <div className="mn-acts"><button type="submit" className="mn-b g" disabled={busy || !lien.trim()}><Plus size={17} weight="bold" /> {busy ? 'Un instant…' : 'Ajouter ce planning'}</button></div>
    </form>
  )
}
