// Guide en images : créer son compte Airbnb, une annonce provisoire, puis inviter Jason.
// Libellés lus dans l'aide d'Airbnb le 29/12/2026 (articles 221, 1237, 1336, 447, 1244, 1534, 1632).
// Les écrans sont dessinés : Airbnb change souvent les siens. Le lien de parrainage n'est jamais ici.
import type { Metadata } from 'next'
import { ArrowSquareOut, Bank, Bed, CalendarX, Camera, Check, EnvelopeSimple, House, IdentificationCard, Key, Phone, UsersThree } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { AIRBNB_HOTE, MAIL_COHOTE, TEL_JASON } from '@/lib/refonte/regles'
import Cadre from '../Cadre'
import { Copier } from '../[token]/Boutons'
import { GUIDE_CSS } from './guide-css'

export const metadata: Metadata = { title: 'Le guide en images · Guidhôte', robots: { index: false, follow: false } }
const TEL = `tel:+33${TEL_JASON.replace(/\D/g, '').slice(1)}`

/** Un téléphone dessiné ; le bouton à toucher est entouré de jaune */
const Ecran = ({ titre, children, bouton }: { titre: string; children: React.ReactNode; bouton?: string }) => <div className="gu-tel" aria-hidden><div><b>{titre}</b>{children}{bouton && <span className="gu-bt">{bouton}</span>}</div></div>
const Champ = ({ I, t, on }: { I: typeof House; t: string; on?: boolean }) => <span className={`gu-ch${on ? ' on' : ''}`}><I size={17} />{t}</span>
const Pas = ({ n, t, dessin, children }: { n: number; t: string; dessin: React.ReactNode; children: React.ReactNode }) => <li className="gu-p">{dessin}<div><span className="gu-n">{n}</span><h3>{t}</h3>{children}</div></li>

export default async function Page({ searchParams }: { searchParams: Promise<{ quoi?: string }> }) {
  const refonte = (await searchParams).quoi === 'refonte'
  const parties = refonte ? [['inviter', 'M’inviter', 2]] : [['compte', 'Ton compte', 10], ['annonce', 'Ton annonce', 10], ['inviter', 'M’inviter', 2]]
  return <Cadre droite={<a href={TEL}>{TEL_JASON}</a>}>
    <InlineStyle css={GUIDE_CSS} />
    <section className="rf-c rf-v gu-h"><div><h1>{refonte ? <>Invite-moi, <em>je m’occupe du reste</em></> : <>Ton annonce Airbnb, <em>pas à pas</em></>}</h1>
      <p style={{ marginTop: 14 }}>{refonte ? 'Quatre gestes pour que je puisse mettre ta nouvelle annonce en ligne. Aucun mot de passe à me donner.' : 'Tu poses les bases, je fais le beau travail derrière. Prends ton téléphone, ta pièce d’identité et trois photos de ton logement.'}</p></div>
      {!refonte && <ol className="gu-s">{parties.map(([id, t], i) => <li key={id}><a href={`#${id}`}><i>{i + 1}</i>{t}</a></li>)}</ol>}
    </section>

    {!refonte && <><section id="compte" className="gu-c"><h2>Crée <em>ton compte</em></h2><ol>
      <Pas n={1} t="Ouvre Airbnb" dessin={<Ecran titre="Devenir hôte" bouton="Commencer"><span className="gu-im"><House size={40} /></span></Ecran>}><p>Touche le lien que je t’ai envoyé par e-mail, puis « Commencer ». Tu ne le retrouves pas ? <a href={AIRBNB_HOTE} target="_blank" rel="noopener noreferrer">Ouvre cette page <ArrowSquareOut size={14} /></a>.</p></Pas>
      <Pas n={2} t="Inscris-toi" dessin={<Ecran titre="Inscription" bouton="Continuer"><Champ I={EnvelopeSimple} t="Ton e-mail" on /><Champ I={Phone} t="Ou ton téléphone" /></Ecran>}><p>Avec ton e-mail, ton téléphone, ou ton compte Google ou Apple. Choisis un mot de passe que toi seul connais.</p></Pas>
      <Pas n={3} t="Montre ta pièce d’identité" dessin={<Ecran titre="Ton identité" bouton="Prendre la photo"><span className="gu-im"><IdentificationCard size={44} /></span></Ecran>}><p>Carte d’identité, passeport ou permis : l’original, pas une photocopie, bien éclairé. Airbnb peut aussi demander un selfie. La réponse arrive souvent en moins d’une heure.</p></Pas>
    </ol></section>
    <section id="annonce" className="gu-c"><h2>Pose <em>une annonce provisoire</em></h2><p className="rf-t">Ne cherche pas à bien faire : je remplace le titre, les textes et les photos ensuite.</p><ol>
      <Pas n={1} t="Décris ton logement" dessin={<Ecran titre="Ton logement" bouton="Suivant"><Champ I={House} t="Appartement entier" on /><Champ I={Bed} t="2 lits, 4 voyageurs" /></Ecran>}><p>Son type, son adresse et le nombre de voyageurs. Ici, sois exact : je ne peux pas le deviner.</p></Pas>
      <Pas n={2} t="Ajoute photos, titre et prix" dessin={<Ecran titre="Tes photos" bouton="Suivant"><span className="gu-ph"><i /><i /><i /><i><Camera size={20} /></i></span></Ecran>}><p>Quelques photos prises au téléphone, un titre tout simple, et un prix par nuit que tu pourras changer.</p></Pas>
      <Pas n={3} t="Publie" dessin={<Ecran titre="Tout est prêt" bouton="Publier"><Champ I={IdentificationCard} t="Numéro d’enregistrement" on /><Champ I={Check} t="Identité vérifiée" /></Ecran>}><p>Si ta commune donne un numéro d’enregistrement, note-le ici. Il se demande à la mairie, jamais à moi.</p></Pas>
      <Pas n={4} t="Bloque ton calendrier" dessin={<Ecran titre="Janvier" bouton="Bloquée"><span className="gu-ca">{Array.from({ length: 21 }, (_, i) => <i key={i} className={i > 3 ? 'on' : ''}>{i + 1}</i>)}</span></Ecran>}><p>Fais-le tout de suite, pour ne recevoir personne avant que l’annonce soit belle. « Calendrier », sélectionne tes dates, puis « Bloquée ».</p></Pas>
    </ol></section></>}

    <section id="inviter" className="gu-c"><h2>{refonte ? <>Quatre gestes, <em>et c’est tout</em></> : <>Invite-moi <em>comme co-hôte</em></>}</h2><ol>
      <Pas n={1} t="Ouvre ton annonce" dessin={<Ecran titre="Annonces"><span className="gu-li"><i /><span>Ton annonce<small>En ligne</small></span></span></Ecran>}><p>Sur Airbnb, va dans « Annonces », puis touche la tienne.</p></Pas>
      <Pas n={2} t="Touche « Co-hôtes »" dessin={<Ecran titre="Ton annonce"><Champ I={Camera} t="Photos" /><Champ I={UsersThree} t="Co-hôtes" on /></Ecran>}><p>Dans la page qui modifie ton annonce. Sous « Inviter un co-hôte », touche « Commencer ».</p></Pas>
      <Pas n={3} t="Écris mon adresse" dessin={<Ecran titre="Inviter un co-hôte" bouton="Suivant"><Champ I={EnvelopeSimple} t={MAIL_COHOTE} on /></Ecran>}><p><b className="gu-m">{MAIL_COHOTE}</b> <Copier texte={MAIL_COHOTE} nom="mon adresse" /></p></Pas>
      <Pas n={4} t="Choisis « Accès complet »" dessin={<Ecran titre="Autorisations" bouton="Envoyer"><Champ I={Key} t="Accès complet" on /><Champ I={CalendarX} t="Accès au calendrier" /></Ecran>}><p>Airbnb l’appelle aussi « accès intégral ». C’est le seul qui permet de modifier une annonce. Laisse les versements vides, puis envoie.</p></Pas>
    </ol></section>

    <section className="rf-c gu-f"><Bank size={30} /><div><h3>Ce que je vois, ce que je ne vois pas</h3><p className="rf-t">Cet accès ouvre aussi tes messages, ton calendrier, tes réservations et le montant de tes revenus, mais jamais ton compte bancaire. Je ne touche qu’à ton annonce. Dès que c’est fini, retire-moi : « Co-hôtes », mon nom, « Supprimer le co-hôte ».</p></div></section>
    <section className="rf-c rf-v gu-a"><div><h2>Tu <em>bloques ?</em></h2><p style={{ marginTop: 8 }}>Appelle-moi, on le fait ensemble au téléphone.</p></div><a className="rf-b" href={TEL}><Phone size={19} weight="fill" />{TEL_JASON}</a></section>
    <p className="rf-s">Écrans dessinés d’après l’aide d’Airbnb, lue le 29 décembre 2026. Les siens peuvent être un peu différents. Quand tu as fini, dis-le-moi depuis ta page de commande.</p>
  </Cadre>
}
