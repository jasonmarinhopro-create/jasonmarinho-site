'use client'

// La fiche publique, partie par partie, avec un bouton « Modifier » sur chacune
// (23/12/2026, maquettes validées par Jason) : la fiche sert de menu, rien à
// chercher. Ce qui manque est en pointillés avec « Ajouter ». Elle suit ce que
// le pro écrit, avant même la mise en ligne. Tout le bloc se clique, pas
// seulement le bouton (Jason, 26/12/2026 ; zone étendue du bouton, atelier-css). Mêmes contenus que la vraie fiche
// (scripts/lib/fiche-v3.mjs), sans prétendre au pixel près.
import type { ReactNode } from 'react'
import { PencilSimple, Plus } from '@phosphor-icons/react/dist/ssr'
import type { Etape } from '@/lib/pros/fiche-vitrine'
import { apercuBio } from '@/lib/pros/bio-aide'
import type { AtelierSection } from './Atelier'

export interface PreviewData {
  name: string
  sousTitre: string
  /** Petites images, la couverture en premier */
  photos: string[]
  logoUrl: string | null
  des: number | null
  unite: string
  km: number | null
  villes: string[]
  zone: string
  formules: Array<{ nom: string; prix: string; detail: string; vedette?: boolean }>
  bio: string
  deroule: Etape[]
  chips: string[]
  sub: string
}

export function initials(name: string): string {
  return (name || '?').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

/** Aucune donnée dans cette partie : pointillés et « Ajouter » */
function estVide(id: string, d: PreviewData): boolean {
  if (id === 'photos') return d.photos.length === 0
  if (id === 'formules') return !d.formules.some(f => f.nom.trim()) && !d.des
  if (id === 'presentation') return !d.bio.trim()
  return false
}

const MANQUE: Record<string, string> = {
  photos: 'La première devient ta couverture.',
  formules: 'Ton prix s’affiche en haut de ta fiche et dans l’annuaire.',
  presentation: 'Quatre questions, et ton texte est écrit.',
}

export default function FicheVivante({ data: d, sections, active, pending, statusLabel, isActive, onOpen }: {
  data: PreviewData
  sections: AtelierSection[]
  /** Partie ouverte à côté (ordinateur) ; null au téléphone */
  active: string | null
  pending: Set<string>
  statusLabel: string
  isActive: boolean
  /** `suivre` faux : la page ne défile pas jusqu'à la partie (clic sur la couverture) */
  onOpen: (id: string, suivre?: boolean) => void
}) {
  const cover = d.photos[0]

  function corps(s: AtelierSection): ReactNode {
    switch (s.id) {
      case 'photos': return (
        <div className="at-mini">
          {d.photos.slice(0, 4).map(p => <i key={p} style={{ backgroundImage: `url('${p}')` }} />)}
          {d.photos.length > 4 && <span>+{d.photos.length - 4}</span>}
        </div>
      )
      case 'formules': {
        const fs = d.formules.filter(f => f.nom.trim())
        if (!fs.length) return <p>Dès {d.des} €, {d.unite}</p>
        return (
          <div className="at-fms">
            {fs.map((f, i) => (
              <div key={i} className={`at-fm${f.vedette ? ' top' : ''}`}>
                {f.vedette && <em>La plus demandée</em>}
                <b>{f.nom}</b>
                <div className="p">{f.prix ? `${f.prix} €` : 'Sur devis'}</div>
                {f.detail && <div className="d">{f.detail}</div>}
              </div>
            ))}
          </div>
        )
      }
      case 'offre': case 'prestations':
        return d.chips.length ? <div className="at-tags">{d.chips.slice(0, 8).map(c => <span key={c}>{c}</span>)}</div> : <p>{s.summary}</p>
      case 'zone': return (
        <div className="at-tags">
          <span>{s.summary}</span>
          {d.villes.slice(0, 5).map(v => <span key={v}>{v}</span>)}
          {d.villes.length > 5 && <span>+{d.villes.length - 5}</span>}
        </div>
      )
      case 'presentation': return <p>{apercuBio(d.bio, 260).visible}</p>
      case 'deroule': return (
        <ol className="at-et">
          {d.deroule.map((e, i) => <li key={i}><i>{i + 1}</i><div><b>{e.titre}</b>{e.texte}</div></li>)}
        </ol>
      )
      default: return <p>{s.summary.charAt(0).toUpperCase() + s.summary.slice(1)}</p>
    }
  }

  return (
    <div className="at-fiche">
      <div className={`at-cov ${cover ? 'ph' : 'no'}`} style={cover ? { backgroundImage: `url('${cover}')` } : undefined}>
        {/* Raccourcis à la souris et au doigt ; au clavier, les boutons des parties font pareil */}
        <button type="button" className="at-tout" tabIndex={-1} aria-hidden="true" title="Modifier les photos" onClick={() => onOpen('photos', false)} />
        <span className="at-stat"><span className={`at-pt${isActive ? '' : ' w'}`} />{statusLabel}</span>
        <div className="at-id">
          <button type="button" className="at-tout" tabIndex={-1} aria-hidden="true" title="Modifier ton nom et ton logo" onClick={() => onOpen('identite', false)} />
          <span className="at-logo" aria-hidden="true" style={d.logoUrl ? { backgroundImage: `url('${d.logoUrl}')`, color: 'transparent' } : undefined}>{initials(d.name)}</span>
          <div>
            <h1>{d.name || 'Ton nom'}</h1>
            <p>{d.sousTitre}</p>
          </div>
        </div>
      </div>
      {sections.map((s, i) => {
        const vide = estVide(s.id, d)
        const on = s.id === active
        return (
          <section key={s.id} id={`fiche-${s.id}`} className={`at-bl${i === 0 ? ' top' : ''}${vide ? ' vide' : ''}${on ? ' on' : ''}`}>
            <div className="in">
              <div className="at-bl-h">
                <h3>{s.label}{pending.has(s.id) && <span className="at-new">Modifié</span>}</h3>
                <button type="button" onClick={() => onOpen(s.id)} aria-label={`${vide ? 'Ajouter' : s.id === 'abonnement' ? 'Gérer' : 'Modifier'} : ${s.label}`} aria-current={on || undefined}
                  className={`at-b ${on || vide || s.attention ? 'y' : 'l'}`}>
                  {vide ? <Plus size={16} weight="bold" /> : <PencilSimple size={16} weight="bold" />}{vide ? 'Ajouter' : s.id === 'abonnement' ? 'Gérer' : 'Modifier'}
                </button>
              </div>
              <div className="at-bl-b">
                {vide ? <p>{MANQUE[s.id]}</p> : corps(s)}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

/** Ta carte dans l'annuaire : aujourd'hui, et ce qu'elle devient avec des photos et un prix */
export function VueHote({ data: d }: { data: PreviewData }) {
  const manque = [d.photos.length === 0 && '3 photos', !d.des && 'un prix'].filter(Boolean) as string[]
  const texte = (prix: ReactNode) => (
    <div className="tx"><b>{d.name || 'Ton nom'}</b><div className="m">{d.sub}</div>{prix}</div>
  )
  const prix = d.des ? <div className="p">dès {d.des} €</div> : null
  return (
    <div className="at-vue">
      <h3>Ce que voit un hôte</h3>
      <p>Ta carte dans l’annuaire, avant qu’il ouvre ta fiche.</p>
      <div className={`at-duo${manque.length ? '' : ' seul'}`}>
        <div>
          {manque.length > 0 && <small>Aujourd’hui</small>}
          <div className="at-carte">
            <div className="im" style={d.photos[0] ? { backgroundImage: `url('${d.photos[0]}')` } : undefined}>{d.photos[0] ? null : 'Pas encore de photo'}</div>
            {texte(prix ?? <div className="p no">Sur devis</div>)}
          </div>
        </div>
        {manque.length > 0 && (
          <div>
            <small className="ok">Avec {manque.join(' et ')}</small>
            <div className="at-carte ok">
              <div className="im" style={d.photos[0] ? { backgroundImage: `url('${d.photos[0]}')` } : undefined}>{d.photos[0] ? null : <Salon />}</div>
              {texte(prix ?? <div className="p">Ton prix ici</div>)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Dessin d'exemple, à la place d'une vraie photo */
function Salon() {
  return (
    <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Exemple de photo">
      <rect width="400" height="200" fill="#DCE8E0" />
      <rect x="40" y="24" width="104" height="88" rx="5" fill="#F8F1DA" /><path d="M92 24v88M40 66h104" stroke="#C9D8CF" strokeWidth="4" /><circle cx="118" cy="46" r="9" fill="#FFD56B" />
      <path d="M0 160h400v40H0z" fill="#C9B78B" />
      <rect x="176" y="98" width="178" height="64" rx="15" fill="#2E7A66" /><rect x="190" y="78" width="72" height="44" rx="11" fill="#3E8E78" /><rect x="268" y="78" width="72" height="44" rx="11" fill="#3E8E78" />
    </svg>
  )
}
