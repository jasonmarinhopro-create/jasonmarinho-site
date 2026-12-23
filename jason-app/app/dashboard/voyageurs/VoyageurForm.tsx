'use client'

// Ajouter ou modifier un voyageur. À l'ajout, l'e-mail et le téléphone sont
// comparés aux signalements des autres hôtes avant l'enregistrement.
import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { X } from '@phosphor-icons/react/dist/ssr'
import { fullName, type Voyageur } from '@/lib/voyageurs/carnet'
import { addVoyageur, checkVoyageurSignale, updateVoyageur, type VoyageurData } from './actions'
import NationaliteInput from './NationaliteInput'

export default function VoyageurForm({ target, onClose }: { target: Voyageur | null; onClose: () => void }) {
  const [f, setF] = useState({
    prenom: target?.prenom ?? '', nom: target?.nom ?? '', email: target?.email ?? '', telephone: target?.telephone ?? '', notes: target?.notes ?? '',
    nationalite: target?.nationalite ?? null as string | null, expected: target?.checkin_expected_count ?? null as number | null,
  })
  const [error, setError] = useState('')
  const [alert, setAlert] = useState<{ count: number; motifs: string[] } | null>(null)
  const [pending, start] = useTransition()
  const set = (k: 'prenom' | 'nom' | 'email' | 'telephone' | 'notes') => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value
    setF(x => ({ ...x, [k]: value }))
    if (k === 'email' || k === 'telephone') setAlert(null)
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  function save(despiteSignal: boolean) {
    if (!f.prenom.trim() || !f.nom.trim()) { setError('Prénom et nom sont obligatoires.'); return }
    setError('')
    start(async () => {
      try {
        if (!target && !despiteSignal && (f.email.trim() || f.telephone.trim())) {
          const check = await checkVoyageurSignale({ email: f.email, telephone: f.telephone })
          if (check.signale) { setAlert({ count: check.count ?? 0, motifs: check.motifs ?? [] }); return }
        }
        // À la modification, un champ vidé doit être effacé (null), pas ignoré
        const data: VoyageurData = {
          prenom: f.prenom.trim(), nom: f.nom.trim(), email: f.email.trim() || null, telephone: f.telephone.trim() || null,
          notes: f.notes.trim() || null, nationalite: f.nationalite, checkin_expected_count: f.expected,
        }
        const res = target ? await updateVoyageur(target.id, data) : await addVoyageur(data)
        if (res.error) { setError(res.error); return }
        onClose()
      } catch { setError("L'enregistrement n'est pas passé. Vérifie ta connexion et réessaie.") }
    })
  }

  return (
    <>
      <div className="jr-veil" onClick={() => { if (!pending) onClose() }} />
      <aside className="jr-sheet" role="dialog" aria-modal="true" aria-label={target ? `Modifier ${fullName(target)}` : 'Ajouter un voyageur'}>
        <div className="jc-pt"><div className="jc-x"><h3>{target ? `Modifier ${fullName(target)}` : 'Ajouter un voyageur'}</h3></div>
          <button type="button" className="jc-rb" onClick={onClose} aria-label="Fermer"><X size={16} weight="bold" /></button></div>
        <form className="jc-pb" onSubmit={e => { e.preventDefault(); save(false) }}>
          <div className="jc-two">
            <label className="jc-f">Prénom<input className="jc-in" value={f.prenom} onChange={set('prenom')} autoFocus autoComplete="off" /></label>
            <label className="jc-f">Nom<input className="jc-in" value={f.nom} onChange={set('nom')} autoComplete="off" /></label>
          </div>
          <label className="jc-f">E-mail<input className="jc-in" type="email" value={f.email} onChange={set('email')} placeholder="jean.dupont@email.com" autoComplete="off" /></label>
          <label className="jc-f">Téléphone<input className="jc-in" type="tel" value={f.telephone} onChange={set('telephone')} placeholder="+33 6 12 34 56 78" autoComplete="off" /></label>
          <div className="jc-f">Nationalité
            <NationaliteInput value={f.nationalite} onChange={c => setF(x => ({ ...x, nationalite: c }))} ariaLabel="Nationalité" placeholder="Choisir un pays" style={IN} />
          </div>
          <label className="jc-f">Voyageurs attendus (pour le lien de check-in / SIBA)
            <input className="jc-in" type="number" min={1} max={20} value={f.expected ?? ''} placeholder="Ex : 4"
              onChange={e => { const raw = e.target.value; setF(x => ({ ...x, expected: raw === '' ? null : Math.max(1, Math.min(20, Number(raw))) })) }} /></label>
          <label className="jc-f">Notes privées<textarea className="jc-in" rows={3} style={{ resize: 'vertical' }} value={f.notes} onChange={set('notes')} placeholder="Préférences, informations utiles…" /></label>
          {error && <p className="jc-err" role="alert">{error}</p>}
          {alert ? (
            <div className="jv-al" role="alert">
              <b>Voyageur signalé par d&apos;autres hôtes.</b> Cet e-mail ou ce téléphone a été signalé {alert.count} fois{alert.motifs.length > 0 && <> ({alert.motifs.join(', ')})</>}. Lis les faits avant d&apos;accepter une réservation :{' '}
              <Link prefetch={false} target="_blank" style={{ color: 'var(--accent-text)', fontWeight: 600 }} href={`/dashboard/securite?q=${encodeURIComponent(f.email.trim() || f.telephone.trim())}`}>voir les faits</Link>.
              <div className="jc-acts" style={{ marginTop: 10 }}>
                <button type="button" className="jc-cta l" onClick={() => setAlert(null)}>Annuler</button>
                <button type="button" className="jc-cta l" style={{ color: 'var(--danger)' }} disabled={pending} onClick={() => save(true)}>{pending ? 'Enregistrement…' : 'Ajouter quand même'}</button>
              </div>
            </div>
          ) : (
            <button type="submit" className="jc-cta g" disabled={pending}>{pending ? 'Enregistrement…' : target ? 'Enregistrer' : 'Ajouter'}</button>
          )}
        </form>
      </aside>
    </>
  )
}

const IN: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '11px 14px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--bg)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 16 }
