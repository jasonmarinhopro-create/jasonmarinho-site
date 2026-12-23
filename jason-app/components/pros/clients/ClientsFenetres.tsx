'use client'

// Fenêtres de « Mes clients » : la fiche (nouveau client ou modification), la
// liste collée d'un coup, le message prêt à envoyer.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChatText, Check, Copy, Envelope, PencilSimple, Plus, UserPlus, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { Feuille } from '@/components/pros/Feuille'
import type { ProClient, ProClientInput } from '@/components/pros/ClientsCrm'
import { lireListe, numeroWhatsapp } from '@/lib/pros/carnet'

const telLien = (t: string) => t.replace(/\(0\)/g, '').replace(/[^\d+]/g, '')
export const STATUTS = [['prospect', 'Prospect'], ['client', 'Client'], ['fidele', 'Fidèle']] as const

export function FicheFeuille({ client, onClose, onSave, onColler }: {
  client: ProClient | null; onClose: () => void
  onSave: (f: ProClientInput) => Promise<string | null>
  /** Nouveau client : passer à la liste collée */
  onColler?: () => void
}) {
  const [f, setF] = useState<ProClientInput>({
    nom: client?.nom ?? '', email: client?.email ?? '', telephone: client?.telephone ?? '', ville: client?.ville ?? '',
    logement: client?.logement ?? '', statut: client?.statut ?? 'client', notes: client?.notes ?? '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const champ = (k: keyof ProClientInput, x: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input className="mn-in" value={f[k] ?? ''} onChange={e => setF(p => ({ ...p, [k]: e.target.value }))} {...x} />
  )
  return (
    <Feuille titre={client ? `Modifier ${client.nom}` : 'Nouveau client'} onClose={onClose} bloque={busy}>
      <form style={{ display: 'grid', gap: 14 }} onSubmit={async e => {
        e.preventDefault()
        if (!f.nom.trim()) return setError('Écris au moins son nom.')
        setBusy(true); setError(null)
        const err = await onSave({ ...f, nom: f.nom.trim() }).catch(() => 'Pas de connexion. Réessaie dans un instant.')
        if (err) { setError(err); setBusy(false) }
      }}>
        <div className="mn-f">
          <label className="w">Nom ou société{champ('nom', { maxLength: 120, placeholder: 'Par exemple Nadège Roux' })}</label>
          <label>Téléphone{champ('telephone', { type: 'tel', maxLength: 40 })}</label>
          <label>E-mail{champ('email', { type: 'email', maxLength: 200 })}</label>
          <label>Ville{champ('ville', { maxLength: 100 })}</label>
          <label>Logement{champ('logement', { maxLength: 200, placeholder: 'Par exemple T2 de 48 m²' })}</label>
          <div className="w cc-choix" role="group" aria-label="Où en êtes-vous ?">
            {STATUTS.map(([k, l]) => <button key={k} type="button" aria-pressed={f.statut === k} className={f.statut === k ? 'on' : undefined} onClick={() => setF(p => ({ ...p, statut: k }))}>{l}</button>)}
          </div>
        </div>
        {error && <p className="mn-err" role="alert">{error}</p>}
        <div className="mn-acts">
          <button type="submit" className="mn-b g" disabled={busy}>{client ? <Check size={17} weight="bold" /> : <UserPlus size={17} weight="bold" />} {busy ? 'Un instant…' : client ? 'Enregistrer' : 'Ajouter ce client'}</button>
          {onColler && <button type="button" className="mn-b l" onClick={onColler}>Coller une liste</button>}
        </div>
      </form>
    </Feuille>
  )
}

export function CollerFeuille({ clients, depart = '', onClose, onImport }: {
  clients: ProClient[]; depart?: string; onClose: () => void; onImport: (texte: string) => Promise<string | null>
}) {
  const [texte, setTexte] = useState(depart)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lus = useMemo(() => lireListe(texte, clients), [texte, clients])
  const n = lus.filter(l => !l.doublon).length
  return (
    <Feuille titre="Colle ta liste de clients" onClose={onClose} bloque={busy}>
      <p>Un client par ligne : son nom, puis son téléphone, son e-mail ou sa ville. Une liste copiée d’Excel marche aussi.</p>
      <textarea className="mn-in" rows={5} value={texte} onChange={e => setTexte(e.target.value)} aria-label="Ta liste de clients"
        placeholder={'Karim Benali, 06 12 34 56 78, Caluire\nAnne Leroy, anne@exemple.fr, Lyon'} />
      {lus.length > 0 && (
        <ul className="cc-lus" aria-label="Clients reconnus">
          {lus.map((l, i) => (
            <li key={i} className={l.doublon ? 'dbl' : undefined}><Check size={16} weight="bold" />
              <div>{l.nom}<small>{l.doublon ? 'Déjà dans ton carnet' : [l.telephone, l.email, l.ville, l.logement].filter(Boolean).join(' · ') || 'Nom seulement'}</small></div></li>
          ))}
        </ul>
      )}
      {error && <p className="mn-err" role="alert">{error}</p>}
      <div className="mn-acts">
        <button type="button" className="mn-b g" disabled={busy || n === 0} onClick={async () => {
          setBusy(true); setError(null)
          const err = await onImport(texte).catch(() => 'Pas de connexion. Réessaie dans un instant.')
          if (err) { setError(err); setBusy(false) }
        }}><Plus size={17} weight="bold" /> {busy ? 'Un instant…' : n > 1 ? `Ajouter ${n} clients` : n === 1 ? 'Ajouter ce client' : 'Ajouter'}</button>
      </div>
    </Feuille>
  )
}

/** Message prêt. `envoyer` : l'app envoie elle-même l'e-mail (relance d'un devis), sinon la messagerie du pro s'ouvre. */
export function EcrireFeuille({ client, depart, sujet, onEnvoi, onClose, envoyer }: {
  client: Pick<ProClient, 'nom' | 'email' | 'telephone'>; depart: string; sujet: string; onEnvoi: () => void; onClose: () => void
  envoyer?: (texte: string) => Promise<string | null>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [texte, setTexte] = useState(depart)
  const [copie, setCopie] = useState(false)
  const zone = useRef<HTMLTextAreaElement>(null)
  // La bulle prend la hauteur du texte
  useEffect(() => { const z = zone.current; if (z) { z.style.height = 'auto'; z.style.height = `${z.scrollHeight}px` } }, [texte])
  const wa = numeroWhatsapp(client.telephone)
  const t = encodeURIComponent(texte)
  const copier = async () => {
    try { await navigator.clipboard.writeText(texte); setCopie(true); onEnvoi(); setTimeout(() => setCopie(false), 2000) } catch { /* copie refusée par le navigateur */ }
  }
  return (
    <Feuille titre={`Écrire à ${client.nom}`} onClose={onClose} bloque={busy}>
      <div className="mn-conv">
        <textarea ref={zone} rows={6} value={texte} onChange={e => setTexte(e.target.value)} aria-label="Ton message" />
        <small><PencilSimple size={14} weight="bold" /> Touche le texte pour le changer</small>
      </div>
      {error && <p className="mn-err" role="alert">{error}</p>}
      {envoyer ? (
        <div className="mn-acts" style={{ flexWrap: 'nowrap' }}>
          <button type="button" className="mn-b g gd" disabled={busy || !texte.trim()} onClick={async () => {
            setBusy(true); setError(null)
            const err = await envoyer(texte).catch(() => 'Pas de connexion. Réessaie dans un instant.')
            if (err) { setError(err); setBusy(false) } else onClose()
          }}><Envelope size={19} weight="bold" /> {busy ? 'Envoi…' : 'Envoyer l’e-mail'}</button>
          <button type="button" className="mn-r" style={{ width: 54, height: 54 }} onClick={copier} aria-label={copie ? 'Message copié' : 'Copier le message'} title="Copier">{copie ? <Check size={20} weight="bold" /> : <Copy size={20} weight="bold" />}</button>
        </div>
      ) : (
        <div className="mn-ronds">
          {wa && <a className="un" href={`https://wa.me/${wa}?text=${t}`} target="_blank" rel="noopener noreferrer" onClick={onEnvoi}><i><WhatsappLogo size={26} weight="bold" /></i>WhatsApp</a>}
          {client.telephone && <a href={`sms:${telLien(client.telephone)}?&body=${t}`} onClick={onEnvoi}><i><ChatText size={24} weight="bold" /></i>SMS</a>}
          {client.email && <a className={wa ? undefined : 'un'} href={`mailto:${client.email}?subject=${encodeURIComponent(sujet)}&body=${t}`} onClick={onEnvoi}><i><Envelope size={24} weight="bold" /></i>E-mail</a>}
          <button type="button" className={client.telephone || client.email ? undefined : 'un'} onClick={copier}><i>{copie ? <Check size={24} weight="bold" /> : <Copy size={24} weight="bold" />}</i>{copie ? 'Copié' : 'Copier'}</button>
        </div>
      )}
      {!client.telephone && !client.email && <p>Tu n’as pas encore son numéro ni son e-mail : copie le message, ou ajoute-les à sa fiche.</p>}
    </Feuille>
  )
}
