'use client'

// Volet d'un voyageur : l'essentiel, puis le bouton vers sa fiche complète.
import { useEffect } from 'react'
import Link from 'next/link'
import { CheckCircle, Envelope, Globe, PencilSimple, Phone, Trash, User, X } from '@phosphor-icons/react/dist/ssr'
import { diffDays } from '@/lib/calendar/stays'
import { fullName, initials, isFlagged, missingNationality, sourceLabel, statusOf, STATUS_LABEL, totalOf, type ReglerKey, type Voyageur } from '@/lib/voyageurs/carnet'
import { euros, frDate } from '../reservations/resa'
import NationaliteInput, { natName } from './NationaliteInput'

export default function VoyageurSheet({ v, today, tone, onClose, onEdit, onDelete, onNat, onRemettre }: {
  v: Voyageur
  today: string
  tone: number
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  onNat: (code: string) => void
  /** Remet une ligne passée dans « À régler » */
  onRemettre: (key: ReglerKey) => void
}) {
  useEffect(() => {
    // La confirmation de suppression, au-dessus, garde sa propre touche Échap
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && document.querySelectorAll('[role="dialog"],[role="alertdialog"]').length < 2) onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const st = statusOf(v), total = totalOf(v)
  const stays = [...v.sejours].sort((a, b) => b.date_arrivee.localeCompare(a.date_arrivee))
  return (
    <>
      <div className="jr-veil" onClick={onClose} />
      <aside className="jr-sheet" role="dialog" aria-modal="true" aria-label={fullName(v)}>
        <div className="jc-pt">
          <span className={`jv-av b${tone}`}>{initials(v)}</span>
          <div className="jc-x"><h3>{fullName(v)}</h3><small>{[natName(v.nationalite) || 'Nationalité inconnue', sourceLabel(v.source)].filter(Boolean).join(' · ')}</small></div>
          {st && <span className={`jv-st ${st}`}>{STATUS_LABEL[st]}</span>}
          <button type="button" className="jc-rb" onClick={onClose} aria-label="Fermer" autoFocus><X size={16} weight="bold" /></button>
        </div>
        <div className="jc-pb">
          {isFlagged(v) && (
            <div className="jv-al"><b>Signalé par d&apos;autres hôtes.</b> Lis les faits avant d&apos;accepter une réservation.<br />
              <Link prefetch={false} className="jc-lnk" href={`/dashboard/securite?q=${encodeURIComponent(v.email?.trim() || v.telephone?.trim() || fullName(v))}`}>Ouvrir Sécurité voyageur</Link></div>
          )}
          {missingNationality(v, today) && (
            <div className="jc-ev"><div className="jc-row"><span className="jc-ic w"><Globe size={16} /></span><span className="jc-x">Nationalité à renseigner<small>elle décide si une déclaration est obligatoire</small></span>
              <NationaliteInput className="jv-nat" value={null} ariaLabel={`Nationalité de ${fullName(v)}`} onChange={c => { if (c) onNat(c) }} /></div></div>
          )}
          <div className="jc-ev">
            <div className="jc-row"><span className="jc-ic"><Envelope size={16} /></span><span className="jc-x">{v.email || <span style={{ color: 'var(--text-3)' }}>Pas d&apos;e-mail</span>}</span>
              {v.email ? <a className="jc-b" href={`mailto:${v.email}`}>Écrire</a> : <button type="button" className="jc-b" onClick={onEdit}>Ajouter</button>}</div>
            <div className="jc-row"><span className="jc-ic"><Phone size={16} /></span><span className="jc-x">{v.telephone || <span style={{ color: 'var(--text-3)' }}>Pas de téléphone</span>}</span>
              {v.telephone ? <a className="jc-b" href={`tel:${v.telephone.replace(/\s/g, '')}`}>Appeler</a> : <button type="button" className="jc-b" onClick={onEdit}>Ajouter</button>}</div>
          </div>
{!v.email && !v.telephone && v.aRegler?.contact && (
            <div className="jc-row"><span className="jc-ic"><CheckCircle size={16} /></span><span className="jc-x">{v.aRegler.contact === 'fait' ? 'Vérifié par toi' : 'Vérification impossible'}<small>{v.aRegler.contact === 'fait' ? "tu as indiqué que c'est fait" : 'ni e-mail ni téléphone'}</small></span>
              <button type="button" className="jc-b" onClick={() => onRemettre('contact')}>Remettre à régler</button></div>
          )}
          {stays.length > 0 && (
            <div>
              <div className="jc-lab" style={{ display: 'flex', justifyContent: 'space-between' }}><span>{stays.length} séjour{stays.length > 1 ? 's' : ''}</span>{stays.length > 1 && total > 0 && <span>{euros(total)} au total</span>}</div>
              {stays.slice(0, 6).map(x => {
                const n = diffDays(x.date_arrivee, x.date_depart)
                return (
                  <div className="jc-row" key={x.id}><span className="jc-x">{frDate(x.date_arrivee)} au {frDate(x.date_depart, { day: 'numeric', month: 'short', year: 'numeric' })}
                    <small>{[x.logement, `${n} nuit${n > 1 ? 's' : ''}`, x.date_arrivee > today ? 'à venir' : x.date_depart >= today ? 'en ce moment' : ''].filter(Boolean).join(' · ')}</small></span>
                    {x.montant != null && <b style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{euros(x.montant)}</b>}</div>
                )
              })}
              {stays.length > 6 && <small style={{ color: 'var(--text-3)' }}>Les plus anciens sont dans sa fiche complète.</small>}
            </div>
          )}
          {(v.tags ?? []).length > 0 && <div className="jc-wrap" style={{ margin: 0 }}>{v.tags!.map(t => <span key={t} className="jv-st">{t}</span>)}</div>}
          {v.notes && <div className="jc-tl"><small>Note privée</small><div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{v.notes}</div></div>}
          <Link className="jc-cta g" href={`/dashboard/voyageurs/${v.id}`}><User size={15} weight="bold" />Ouvrir la fiche complète</Link>
          <div className="jc-acts" style={{ gap: 18 }}>
            <button type="button" className="jc-lnk" onClick={onEdit}><PencilSimple size={14} weight="bold" />Modifier</button>
            <button type="button" className="jc-lnk del" onClick={onDelete}><Trash size={14} weight="bold" />Supprimer</button>
          </div>
        </div>
      </aside>
    </>
  )
}
