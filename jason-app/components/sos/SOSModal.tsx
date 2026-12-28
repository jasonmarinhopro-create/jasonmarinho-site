'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { X, Lock, CaretRight } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { GROUPES, SOS_SCENARIOS } from '@/lib/sos/scenarios'
import { isPositive } from '@/lib/securite/identifiers'
import { SOS_CSS } from './sos-css'
import Urgences from './Urgences'

/* SOS Hôte, version 2 (28/12/2026, maquette choisie par Jason) : vérifier un
   voyageur d'abord, puis les situations, puis les numéros d'urgence.
   Formule Découverte : la vérification et les urgences sont ouvertes, les
   pas-à-pas mènent à l'abonnement. */

interface Props {
  open: boolean
  onClose: () => void
  plan: 'decouverte' | 'standard' | 'driing'
}
type Resultat = { q: string; motifs: string[]; positifs: number } | { erreur: string }

export default function SOSModal({ open, onClose, plan }: Props) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [res, setRes] = useState<Resultat | null>(null)
  const boite = useRef<HTMLDivElement>(null)
  const verrou = plan === 'decouverte'

  // Échap ferme, le focus reste dans la fenêtre et revient au bouton
  useEffect(() => {
    if (!open) return
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus()
    const defile = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab' || !boite.current) return
      const f = boite.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input')
      const premier = f[0], dernier = f[f.length - 1]
      if (e.shiftKey && (document.activeElement === premier || document.activeElement === boite.current)) { e.preventDefault(); dernier?.focus() }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier?.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = defile; avant?.focus() }
  }, [open, onClose])

  if (!open) return null

  async function verifier(e: React.FormEvent) {
    e.preventDefault()
    const texte = q.trim()
    if (enCours) return
    setEnCours(true)
    setRes(null)
    try {
      const { searchGuest } = await import('@/app/dashboard/securite/actions')
      const r = await searchGuest(texte)
      if (r.error) setRes({ erreur: r.error })
      else {
        const neg = r.results.filter(x => !isPositive(x.incident_type))
        setRes({ q: texte, motifs: [...new Set(neg.map(x => x.incident_type))], positifs: r.results.length - neg.length })
      }
    } catch { setRes({ erreur: 'La recherche n’est pas passée. Vérifie ta connexion et réessaie.' }) }
    finally { setEnCours(false) }
  }

  const ouvrir = (slug: string) => { router.push(verrou ? `/dashboard/abonnement?source=sos-${slug}` : `/dashboard/sos/${slug}`); onClose() }

  return (
    <div className="so-o" onClick={onClose}>
      <InlineStyle css={SOS_CSS} />
      <div ref={boite} className="so-p" role="dialog" aria-modal="true" aria-label="SOS Hôte" tabIndex={-1} onClick={e => e.stopPropagation()}>
        <div className="so-top">SOS Hôte
          <button className="so-x" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        </div>
        <div className="so-g">
          <section className="so-h so-w">
            <h2>Un voyageur te <em>fait douter ?</em></h2>
            <p>Regarde si d’autres hôtes l’ont signalé.</p>
            <form className="so-f" onSubmit={verifier}>
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="E-mail, téléphone ou nom" aria-label="E-mail, téléphone ou nom du voyageur" autoComplete="off" autoCapitalize="none" enterKeyHint="search" />
              <button className="so-b y" disabled={enCours}>{enCours ? 'Je cherche…' : 'Vérifier'}</button>
            </form>
            <div role="status">
              {res && ('erreur' in res ? <div className="so-res">{res.erreur}</div>
                : res.motifs.length > 0 ? (
                  <div className="so-res"><b>Signalé par des hôtes</b>{res.motifs.slice(0, 3).join(', ')}.{' '}
                    <Link prefetch={false} href={`/dashboard/securite?q=${encodeURIComponent(res.q)}`} onClick={onClose}>Lire les signalements</Link></div>
                ) : (
                  <div className="so-res"><b>{res.positifs > 0 ? 'Recommandé par des hôtes' : 'Aucun signalement ici'}</b>
                    Ce n’est pas une garantie : regarde aussi ses avis et garde la discussion sur la plateforme. Tu peux chercher son e-mail ou son numéro sur{' '}
                    <a href="https://www.signal-arnaques.com/" target="_blank" rel="noopener noreferrer">Signal-Arnaques</a>.</div>
                ))}
            </div>
            <div className="so-ln">
              <Link prefetch={false} href="/dashboard/securite?signaler=1" onClick={onClose}>Signaler un voyageur</Link>
              <Link prefetch={false} href="/dashboard/securite" onClick={onClose}>Mes prochaines arrivées</Link>
            </div>
          </section>

          {GROUPES.map(g => (
            <section key={g.cle} className="so-c">
              <h2 className="so-lab">{g.titre}</h2>
              <div className="so-l">
                {SOS_SCENARIOS.filter(x => x.groupe === g.cle).map(x => (
                  <button key={x.slug} className="so-r" onClick={() => ouvrir(x.slug)}>
                    <span className="so-ic"><x.icon size={18} /></span>
                    <span className="so-tx">{x.title}<small>{x.short}</small></span>
                    {verrou ? <Lock className="so-go" size={15} aria-label="Avec la formule Standard" /> : <CaretRight className="so-go" size={15} />}
                  </button>
                ))}
              </div>
              {verrou && g.cle === 'pendant' && <p className="so-n">Le pas-à-pas et les messages prêts font partie de la formule Standard.</p>}
            </section>
          ))}
          <Urgences />
        </div>
      </div>
    </div>
  )
}
