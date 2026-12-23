'use client'

// « D'autres groupes autour de Lyon » (23/12/2026, maquette « la carte »
// choisie par Jason) : la ville au centre d'un plan dessiné, une étiquette par
// type de groupe. Un clic ouvre la recherche Facebook. Le plan est un décor,
// pas une vraie carte. Le crayon change la ville cherchée, sans toucher à la fiche.
import { useEffect, useRef, useState } from 'react'
import { AddressBook, ArrowUpRight, House, MagnifyingGlass, PencilSimple, Suitcase, X } from '@phosphor-icons/react/dist/ssr'
import SuggestInput from '@/components/ui/SuggestInput'
import { CITY_OPTIONS } from '@/lib/ui/suggest'
import { autourDe, clientSearches, type ProMetierSlug } from '@/lib/pros/groupes-clients'

const ICONES = { hotes: House, conciergeries: AddressBook, locations: Suitcase, metier: MagnifyingGlass }

export default function CarteGroupes({ metier, ville }: { metier: ProMetierSlug; ville: string | null }) {
  const sienne = (ville ?? '').trim()
  const [lieu, setLieu] = useState(sienne)
  const [saisie, setSaisie] = useState('')
  const [edite, setEdite] = useState(false)
  const choisir = (v: string) => { const t = v.trim(); if (t) setLieu(t); setSaisie(''); setEdite(false) }
  const champ = edite || !lieu
  // Le crayon ouvre la saisie tout de suite (sur téléphone, la feuille des villes)
  const boite = useRef<HTMLSpanElement>(null)
  useEffect(() => { if (edite) boite.current?.querySelector('input')?.focus() }, [edite])

  return (
    <section className="hh-c pp-map">
      <div className="pp-mt">
        <h2 className="hh-ct">{lieu ? `D’autres groupes autour ${autourDe(lieu)}` : 'Les groupes de ta ville'}</h2>
        <p>{lieu ? 'Choisis qui tu veux rencontrer. La recherche s’ouvre dans Facebook.' : 'Indique une ville sur la carte pour voir les recherches.'}</p>
        {sienne && lieu !== sienne && <button type="button" data-apercu-ok className="pp-more" onClick={() => choisir(sienne)}>Revenir à ma ville</button>}
      </div>
      <div className="pp-mp">
        <svg className="pp-mf" viewBox="0 0 760 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g className="parc"><path d="M0 0h190l-60 110-130 30z" /><path d="M560 210l200-60v150H520z" /><circle cx="600" cy="60" r="46" /></g>
          <path className="eau" d="M470-20c-40 90 30 120-10 190s-120 70-130 150" />
          <g className="rue"><path d="M-10 210C180 180 300 170 380 150S620 70 780 90" /><path d="M250-10c30 90 90 130 130 160s90 90 110 170" /><path d="M60 310C130 220 170 120 150-10" /><path d="M640 310C610 220 660 130 700-10" /></g>
          <g className="cercle"><circle cx="380" cy="150" r="75" /><circle cx="380" cy="150" r="145" /><circle cx="380" cy="150" r="225" /></g>
        </svg>
        {clientSearches(metier, lieu).map(s => {
          const Icone = ICONES[s.cle]
          return (
            <a key={`${s.cle}-${lieu}`} className={`pp-pin ${s.cle}`} href={s.url} target="_blank" rel="noopener noreferrer" title={`Chercher « ${s.label} » sur Facebook`}>
              <i><Icone size={16} weight="bold" /></i>{s.nom}<ArrowUpRight className="fl" size={13} weight="bold" />
            </a>
          )
        })}
        <div className="pp-me">
          <b aria-hidden />
          {champ ? (
            <span className="pp-mc" ref={boite}>
              <SuggestInput kind="ville" value={saisie} onChange={setSaisie} options={CITY_OPTIONS} onPick={choisir} maxLength={80}
                placeholder="Quelle ville ?" ariaLabel="Ville où chercher des groupes"
                style={{ width: '100%', minWidth: 0, border: 'none', outline: 'none', background: 'none', color: 'var(--text)', fontFamily: 'inherit', fontSize: 16 }}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); choisir(saisie) } else if (e.key === 'Escape' && lieu) setEdite(false) }} />
              {lieu && <button type="button" data-apercu-ok className="pp-x" onClick={() => { setSaisie(''); setEdite(false) }} aria-label={`Garder ${lieu}`}><X size={13} weight="bold" /></button>}
            </span>
          ) : (
            <button type="button" data-apercu-ok className={`pp-ml${lieu.length > 14 ? ' long' : ''}`} onClick={() => setEdite(true)} title="Changer de ville" aria-label={`${lieu}, changer de ville`}>{lieu}<PencilSimple size={15} weight="bold" /></button>
          )}
        </div>
      </div>
    </section>
  )
}
