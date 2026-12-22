'use client'

// Fenêtre « Badge pour ton site » de l'Accueil des pros (22/12/2026, Jason :
// « comme pour mon QR code », « beaucoup plus élégant »). À gauche, le badge
// tel qu'il sera sur le site du pro ; à droite, la marche à suivre selon
// l'outil de son site. Wix met tout code collé dans un cadre à part, donc sans
// lien utile pour la fiche : on y passe par l'image et son lien.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, DownloadSimple, PaperPlaneTilt, X, Link as LinkIcon } from '@phosphor-icons/react/dist/ssr'
import { badgeHtml, badgeMailto, badgePng, badgeTexte, BADGE_VARIANTES, type BadgeMetier, type BadgeVariante } from '@/lib/pros/badge'

const OUTILS = {
  wordpress: { nom: 'WordPress', etapes: ['Ouvre ta page « À propos » ou « Contact »', 'Ajoute un bloc « HTML personnalisé »', 'Colle le code et enregistre'] },
  wix: { nom: 'Wix', etapes: ['Télécharge l’image et ajoute-la sur ta page', 'Clique dessus et ouvre ses paramètres', 'Choisis d’ouvrir un lien au clic et colle le tien'] },
  squarespace: { nom: 'Squarespace', etapes: ['Modifie ta page « À propos » ou « Contact »', 'Ajoute un bloc « Code »', 'Colle le code et enregistre'] },
  autre: { nom: 'Autre', etapes: ['Ouvre ta page « À propos » ou « Contact »', 'Cherche un bloc « HTML » ou « Code »', 'Colle le code et enregistre'] },
  aucun: { nom: 'Pas de site', etapes: [] },
} as const
type Outil = keyof typeof OUTILS

export default function BadgeDialog({ metier, ficheUrl, nom, site, onClose }: {
  metier: BadgeMetier; ficheUrl: string; nom: string; site: string | null; onClose: () => void
}) {
  const [variante, setVariante] = useState<BadgeVariante>('clair')
  const [outil, setOutil] = useState<Outil>('wordpress')
  const [copie, setCopie] = useState<string | null>(null)
  const [secours, setSecours] = useState<string | null>(null)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  // Les 3 images d'avance : changer de version est immédiat
  useEffect(() => {
    for (const v of Object.keys(BADGE_VARIANTES) as BadgeVariante[]) new Image().src = badgePng(metier, v)
  }, [metier])

  const sansSite = outil === 'aucun'
  const b = BADGE_VARIANTES[variante]
  const html = badgeHtml(metier, ficheUrl, nom, variante)
  const texte = badgeTexte(ficheUrl)

  async function copier(cle: string, valeur: string) {
    try {
      await navigator.clipboard.writeText(valeur)
      setSecours(null)
      setCopie(cle)
      setTimeout(() => setCopie(null), 2500)
    } catch {
      // Presse-papiers refusé : le texte s'affiche, à copier à la main
      setSecours(valeur)
    }
  }
  const bouton = (cle: string, valeur: string, label: string, fait: string, cls = 'g') => (
    <button type="button" className={`hh-cta ${cls}`} onClick={() => copier(cle, valeur)}>
      {copie === cle ? <Check size={14} weight="bold" /> : cle === 'lien' ? <LinkIcon size={14} weight="bold" /> : <Copy size={14} weight="bold" />}{copie === cle ? fait : label}
    </button>
  )

  return createPortal(
    <div className="hh-modal" onClick={onClose}>
      <div className="pa-bdg" role="dialog" aria-modal="true" aria-label="Badge pour ton site" onClick={e => e.stopPropagation()}>
        <button type="button" className="pa-bdg-x" onClick={onClose} aria-label="Fermer"><X size={16} weight="bold" /></button>
        <div className="pa-bdg-vue">
          <div className={`pa-site${variante === 'sombre' && !sansSite ? ' nuit' : ''}`} aria-hidden>
            <div className="pa-site-bar"><i /><i /><i /><span>{sansSite ? 'Ton profil' : site ?? 'ton-site.fr'}</span></div>
            <div className="pa-site-page">
              <div className="pa-site-qui"><span className="hh-av">{(nom.trim() || 'M').charAt(0).toUpperCase()}</span><div><small>{sansSite ? 'Ta bio' : 'À propos'}</small><b>{nom.trim() || 'Ton nom'}</b></div></div>
              <i /><i /><i />
              {sansSite
                ? <span className="pa-site-lien"><LinkIcon size={13} weight="bold" /> <em>{ficheUrl.replace('https://', '')}</em></span>
                : <span className="pa-site-badge"><img key={variante} src={badgePng(metier, variante)} alt="" width={b.largeur} height={b.hauteur} /></span>}
            </div>
          </div>
          <div className="pa-seg" role="radiogroup" aria-label="Version du badge" style={sansSite ? { visibility: 'hidden' } : undefined}>
            {(Object.keys(BADGE_VARIANTES) as BadgeVariante[]).map(v => (
              <button key={v} type="button" role="radio" aria-checked={v === variante} className={v === variante ? 'on' : undefined} onClick={() => setVariante(v)}>{BADGE_VARIANTES[v].nom}</button>
            ))}
          </div>
        </div>
        <div className="pa-bdg-how">
          <h3>Ton badge Guidhôte</h3>
          <p className="hh-note">{sansSite ? 'Sans site, ton lien suffit : mets-le là où tes clients te regardent déjà.' : 'Il rassure tes visiteurs et aide Google à trouver ta fiche.'}</p>
          <div className="pa-sub">Ton site est fait avec</div>
          <div className="hh-tabs">
            {(Object.keys(OUTILS) as Outil[]).map(o => (
              <button key={o} type="button" aria-pressed={o === outil} className={o === outil ? 'on' : undefined} onClick={() => { setOutil(o); setSecours(null) }}>{OUTILS[o].nom}</button>
            ))}
          </div>
          {sansSite ? (
            <div className="pa-bdg-bio"><small>Pour ta bio Instagram ou ta signature d’e-mail</small>{texte}</div>
          ) : (
            <ol className="pa-steps" key={outil}>{OUTILS[outil].etapes.map(e => <li key={e}>{e}</li>)}</ol>
          )}
          {secours && <textarea className="hh-area" readOnly rows={4} value={secours} aria-label="Texte à copier" autoFocus onFocus={e => e.currentTarget.select()} />}
          <div className="hh-actions">
            {sansSite ? bouton('texte', texte, 'Copier le texte', 'Texte copié')
              : outil === 'wix' ? (
                <>
                  <a className="hh-cta g" href={badgePng(metier, variante)} download="badge-guidhote.png"><DownloadSimple size={14} weight="bold" /> Télécharger l’image</a>
                  {bouton('lien', ficheUrl, 'Copier mon lien', 'Lien copié', 'l')}
                </>
              ) : (
                <>
                  {bouton('html', html, 'Copier le code', 'Code copié')}
                  <a className="hh-cta l" href={badgeMailto(html)}><PaperPlaneTilt size={14} weight="bold" /> L’envoyer à mon webmaster</a>
                </>
              )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
