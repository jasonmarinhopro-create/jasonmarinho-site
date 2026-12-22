'use client'

// Fenêtre « Badge pour ton site » de l'Accueil des pros (22/12/2026, Jason :
// « comme pour mon QR code », « beaucoup plus élégant »). À gauche, le badge
// tel qu'il sera sur le site du pro ; à droite, la marche à suivre selon
// l'outil de son site. Wix met tout code collé dans un cadre à part, donc sans
// lien utile pour la fiche : on y passe par l'image et son lien.
import { useEffect, useState } from 'react'
import { DownloadSimple, PaperPlaneTilt, Link as LinkIcon } from '@phosphor-icons/react/dist/ssr'
import { badgeHtml, badgeMailto, badgePng, badgeTexte, BADGE_VARIANTES, type BadgeMetier, type BadgeVariante } from '@/lib/pros/badge'
import { Choix, Etapes, Panneau, Versions, useCopie } from './Panneau'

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
  const { bouton, aLaMain, oublier } = useCopie()
  // Les 3 images d'avance : changer de version est immédiat
  useEffect(() => {
    for (const v of Object.keys(BADGE_VARIANTES) as BadgeVariante[]) new Image().src = badgePng(metier, v)
  }, [metier])

  const sansSite = outil === 'aucun'
  const b = BADGE_VARIANTES[variante]
  const html = badgeHtml(metier, ficheUrl, nom, variante)
  const texte = badgeTexte(ficheUrl)

  return (
    <Panneau label="Badge pour ton site" onClose={onClose} vue={
      <>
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
        <Versions label="Version du badge" masque={sansSite} valeur={variante} onChange={setVariante}
          options={(Object.keys(BADGE_VARIANTES) as BadgeVariante[]).map(v => [v, BADGE_VARIANTES[v].nom])} />
      </>
    }>
      <h3>Ton badge Guidhôte</h3>
      <p className="hh-note">{sansSite ? 'Sans site, ton lien suffit : mets-le là où tes clients te regardent déjà.' : 'Il rassure tes visiteurs et aide Google à trouver ta fiche.'}</p>
      <Choix titre="Ton site est fait avec" options={(Object.keys(OUTILS) as Outil[]).map(o => [o, OUTILS[o].nom])} valeur={outil} onChange={o => { setOutil(o); oublier() }} />
      {sansSite
        ? <div className="pa-bdg-bio"><small>Pour ta bio Instagram ou ta signature d’e-mail</small>{texte}</div>
        : <Etapes etapes={OUTILS[outil].etapes} />}
      {aLaMain}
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
    </Panneau>
  )
}
