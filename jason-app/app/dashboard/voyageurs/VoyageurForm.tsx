'use client'

// Ajouter ou modifier un voyageur. À l'ajout, l'e-mail et le téléphone sont
// comparés aux signalements des autres hôtes avant l'enregistrement.
import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { EnvelopeSimple, Globe, Phone, User, Users } from '@phosphor-icons/react/dist/ssr'
import { Compteur, Fenetre, Ligne, Valider } from '@/components/mf/form'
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

  const titre = target ? fullName(target) : 'Un voyageur'
  return (
    <Fenetre title={titre} sous={target ? 'Modifie ses infos, tout le reste suit.' : 'Son prénom et son nom suffisent pour commencer.'} onClose={() => { if (!pending) onClose() }} width={560}>
      <form className="fm" onSubmit={e => { e.preventDefault(); if (!pending && !alert) save(false) }}>
        <Ligne Icon={User} label="Prénom"><input value={f.prenom} onChange={set('prenom')} autoFocus autoComplete="off" /></Ligne>
        <Ligne label="Nom"><input value={f.nom} onChange={set('nom')} autoComplete="off" /></Ligne>
        <Ligne Icon={EnvelopeSimple} label="E-mail" large><input type="email" value={f.email} onChange={set('email')} placeholder="Facultatif" autoComplete="off" /></Ligne>
        <Ligne Icon={Phone} label="Téléphone" large><input type="tel" value={f.telephone} onChange={set('telephone')} placeholder="+33 6 12 34 56 78" autoComplete="off" /></Ligne>
        <Ligne Icon={Globe} label="Nationalité, pour sa déclaration" large><NationaliteInput value={f.nationalite} onChange={c => setF(x => ({ ...x, nationalite: c }))} ariaLabel="Nationalité" placeholder="Choisir un pays" /></Ligne>
        <div className="w"><Compteur Icon={Users} label="Combien seront-ils ?" unite="Pour le lien d’arrivée et la déclaration" value={f.expected} min={1} max={20} onChange={n => setF(x => ({ ...x, expected: n }))} /></div>
        <label className="fm-t"><span className="n">Ta note, visible par toi seul</span><textarea style={{ minHeight: 76 }} rows={3} value={f.notes} onChange={set('notes')} placeholder="Ses habitudes, ce que tu veux te rappeler…" /></label>
        {alert ? (
          <div className="w" role="alert" style={{ padding: '15px 17px', borderRadius: 18, background: 'color-mix(in srgb, var(--danger) 9%, transparent)' }}>
            <b>D’autres hôtes ont signalé ce voyageur.</b> Cet e-mail ou ce téléphone a été signalé {alert.count} fois{alert.motifs.length > 0 && <> ({alert.motifs.join(', ')})</>}. Lis les faits avant d’accepter :{' '}
            <Link prefetch={false} target="_blank" style={{ color: 'var(--accent-text)', fontWeight: 600 }} href={`/dashboard/securite?q=${encodeURIComponent(f.email.trim() || f.telephone.trim())}`}>voir les faits</Link>.
            <Valider err={error || null} pending={pending} danger t="Ajouter quand même" onSave={() => save(true)} onClose={() => setAlert(null)} />
          </div>
        ) : <Valider err={error || null} pending={pending} t={target ? 'Enregistrer' : 'Ajouter ce voyageur'} onClose={onClose} />}
      </form>
    </Fenetre>
  )
}
