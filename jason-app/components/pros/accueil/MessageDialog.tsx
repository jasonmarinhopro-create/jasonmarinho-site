'use client'

// Fenêtres « WhatsApp » et « E-mail » de l'Accueil des pros : à gauche, le
// message comme le client le recevra (il suit la frappe) ; à droite, à qui on
// écrit et le texte à ajuster. L'e-mail ajoute une signature prête à coller.
import { useState } from 'react'
import { PaperPlaneTilt, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { DESTINATAIRES, lienPartage, mailtoUrl, messageEmail, messageWhatsapp, signatureHtml, signatureTexte, titrePro, whatsappUrl, type Destinataire } from '@/lib/pros/partage'
import { badgePng } from '@/lib/pros/badge'
import { Choix, Etapes, Panneau, useCopie } from './Panneau'
import type { PartagePro } from './ProAccueilClient'

const initiale = (nom: string) => (nom.trim() || 'M').charAt(0).toUpperCase()

/** Carte d'aperçu du lien, comme l'affichent les messageries */
function ApercuLien({ pro }: { pro: PartagePro }) {
  return (
    <span className="pa-carte">
      {pro.photo ? <img src={pro.photo} alt="" /> : <span className="hh-av">{initiale(pro.nom)}</span>}
      <span><b>{pro.nom || 'Ma fiche'}</b><small>{titrePro(pro.metier, pro.ville)}</small><small>guidhote.fr</small></span>
    </span>
  )
}

/** Le lien en couleur dans le texte de l'aperçu */
const avecLien = (texte: string, lien: string) => texte.split(lien).flatMap((t, i) => i ? [<u key={i}>{lien.replace('https://', '')}</u>, t] : [t])

export function WhatsappDialog({ pro, onClose }: { pro: PartagePro; onClose: () => void }) {
  const lien = lienPartage(pro.url, 'whatsapp')
  const [a, setA] = useState<Destinataire>('hote')
  const [textes, setTextes] = useState<Partial<Record<Destinataire, string>>>({})
  const { bouton, aLaMain, oublier } = useCopie()
  const texte = textes[a] ?? messageWhatsapp(a, { ...pro, lien })
  return (
    <Panneau label="Envoyer ma fiche par WhatsApp" onClose={onClose} vue={
      <div className="pa-tel" aria-hidden>
        <div className="pa-tel-top"><span className="hh-av">{DESTINATAIRES[a].replace(/^Une? (ancien )?/, '').charAt(0).toUpperCase()}</span><div><b>{DESTINATAIRES[a]}</b><small>WhatsApp</small></div></div>
        <div className="pa-tel-fil">
          <div className="pa-bulle" key={a}>
            {texte.includes(lien) && <ApercuLien pro={pro} />}
            <p>{avecLien(texte, lien)}</p>
          </div>
        </div>
      </div>
    }>
      <h3>Envoie ta fiche par WhatsApp</h3>
      <p className="hh-note">Ton message est prêt, avec ton lien. Ajuste-le si tu veux.</p>
      <Choix titre="Tu écris à" options={Object.entries(DESTINATAIRES) as Array<[Destinataire, string]>} valeur={a} onChange={k => { setA(k); oublier() }} />
      <textarea className="hh-area" rows={8} value={texte} onChange={e => setTextes(t => ({ ...t, [a]: e.target.value }))} aria-label="Ton message WhatsApp" />
      {aLaMain}
      <div className="hh-actions">
        <a className="hh-cta g" href={whatsappUrl(texte)} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={15} weight="bold" /> Ouvrir WhatsApp</a>
        {bouton('msg', texte, 'Copier le message', 'Message copié', 'l')}
      </div>
    </Panneau>
  )
}

export function EmailDialog({ pro, onClose }: { pro: PartagePro; onClose: () => void }) {
  const lien = lienPartage(pro.url, 'email')
  const [a, setA] = useState<Destinataire | 'signature'>('hote')
  const [textes, setTextes] = useState<Partial<Record<Destinataire, { objet: string; corps: string }>>>({})
  const { bouton, aLaMain, oublier } = useCopie()
  const sign = a === 'signature'
  const dest: Destinataire = sign ? 'hote' : a
  const m = textes[dest] ?? messageEmail(dest, { ...pro, lien })
  const maj = (x: Partial<typeof m>) => setTextes(t => ({ ...t, [dest]: { ...m, ...x } }))
  const q = { ...pro, lien: lienPartage(pro.url, 'signature') }
  return (
    <Panneau label="Envoyer ma fiche par e-mail" onClose={onClose} vue={
      <div className="pa-site pa-mail" aria-hidden>
        <div className="pa-site-bar"><i /><i /><i /><span>{sign ? 'Tes e-mails' : m.objet || 'Sans objet'}</span></div>
        <div className="pa-mail-corps" key={a}>
          {sign ? (
            <>
              <i /><i /><i />
              <div className="pa-sign">
                <img src={badgePng(pro.metier)} alt="" width={105} height={33} />
                <span><b>{pro.nom || 'Ton nom'}</b><small>{titrePro(pro.metier, pro.ville)}</small><u>Voir ma fiche</u></span>
              </div>
            </>
          ) : (
            <>
              <div className="pa-mail-de"><span className="hh-av">{initiale(pro.nom)}</span><div><b>{pro.nom || 'Ton nom'}</b><small>{`à ${DESTINATAIRES[dest].toLowerCase()}`}</small></div></div>
              <p>{avecLien(m.corps, lien)}</p>
            </>
          )}
        </div>
      </div>
    }>
      <h3>{sign ? 'Ta signature d’e-mail' : 'Envoie ta fiche par e-mail'}</h3>
      <p className="hh-note">{sign ? 'Ta fiche part toute seule avec chacun de tes e-mails.' : 'Ton e-mail est prêt, avec ton lien. Ajuste-le si tu veux.'}</p>
      <Choix titre="Tu veux" options={[...(Object.entries(DESTINATAIRES).map(([k, v]) => [k, v.replace(/^Une? /, x => `Écrire à ${x.toLowerCase()}`)]) as Array<[Destinataire, string]>), ['signature', 'Une signature']]} valeur={a} onChange={k => { setA(k); oublier() }} />
      {sign ? <Etapes etapes={['Copie ta signature', 'Ouvre les réglages de ta messagerie, partie Signature', 'Colle-la et enregistre']} /> : (
        <>
          <input className="hh-area pa-objet" value={m.objet} onChange={e => maj({ objet: e.target.value })} aria-label="Objet de l’e-mail" />
          <textarea className="hh-area" rows={7} value={m.corps} onChange={e => maj({ corps: e.target.value })} aria-label="Texte de l’e-mail" />
        </>
      )}
      {aLaMain}
      <div className="hh-actions">
        {sign ? bouton('sign', signatureTexte(q), 'Copier ma signature', 'Signature copiée', 'g', signatureHtml({ ...q, badgeUrl: `https://app.guidhote.fr${badgePng(pro.metier)}` })) : (
          <>
            <a className="hh-cta g" href={mailtoUrl(m.objet, m.corps)}><PaperPlaneTilt size={14} weight="bold" /> Ouvrir ma messagerie</a>
            {bouton('msg', m.corps, 'Copier le texte', 'Texte copié', 'l')}
          </>
        )}
      </div>
    </Panneau>
  )
}
