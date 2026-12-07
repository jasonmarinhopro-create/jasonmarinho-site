// E-mails du compte (20/11/2026) : confirmation d'adresse (inscription, renvoi
// depuis la page de connexion) et mot de passe oublié. Contenu pur, testé.
import { buildEmail, emailAnnuairesPromo, emailBtn, emailNote, emailP, escHtml } from './template'

/** Confirmation de l'adresse : premier envoi (`renvoi: false`) ou nouveau lien */
export function confirmationEmail(o: { fullName: string | null; link: string; isInvestor: boolean; renvoi: boolean }): { subject: string; html: string } {
  const prenom = (o.fullName ?? '').trim().split(/\s+/)[0] ?? ''
  const html = buildEmail({
    etiquette: 'Ton compte',
    title: 'Confirme ton adresse e-mail',
    preview: o.renvoi ? 'Voici un nouveau lien pour ouvrir ton espace.' : 'Une dernière étape et ton espace Jason Marinho est à toi.',
    body: [
      emailP(`Bienvenue${prenom ? ` ${escHtml(prenom)}` : ''}&nbsp;!`, 10),
      emailP(o.renvoi
        ? 'Voici un nouveau lien : un clic et tu arrives dans ton espace, déjà connecté.'
        : 'Ton compte est prêt. Un clic sur le bouton confirme ton adresse et t’ouvre ton espace, déjà connecté.'),
      emailBtn(o.link, 'Accéder à mon espace'),
      emailNote('Le lien est valable 24 heures. Si tu n’as pas créé de compte sur Jason Marinho, ignore simplement cet e-mail.'),
      o.isInvestor ? '' : emailAnnuairesPromo(),
    ].join(''),
    signature: o.isInvestor
      ? 'Ravi de te compter parmi les membres. Si tu as un projet d’achat en tête, réponds-moi en deux lignes : je te dis par où commencer.'
      : 'Ravi de te compter parmi les hôtes. Dis-moi en répondant à cet e-mail ce qui te prend le plus de temps aujourd’hui : c’est comme ça que je choisis quoi construire.',
  })
  return { subject: 'Confirme ton adresse e-mail', html }
}

/** Mot de passe oublié : sobre, sans signature (e-mail de sécurité) */
export function resetPasswordEmail(link: string): { subject: string; html: string } {
  const html = buildEmail({
    etiquette: 'Sécurité',
    title: 'Choisis un nouveau mot de passe',
    preview: 'Un lien pour choisir un nouveau mot de passe, valable 1 heure.',
    body: [
      emailP('Tu as demandé à réinitialiser le mot de passe de ton compte Jason Marinho.'),
      emailBtn(link, 'Choisir un nouveau mot de passe'),
      emailNote('Le lien est valable 1 heure. Si la demande ne vient pas de toi, ignore cet e-mail : ton mot de passe ne change pas.'),
    ].join(''),
  })
  return { subject: 'Réinitialise ton mot de passe', html }
}

/**
 * Invitation d'un pro dont la fiche avait perdu son compte (06/12/2026, outil
 * admin « Créer le compte et inviter ») : le compte est créé, la fiche rattachée,
 * il ne reste qu'à choisir un mot de passe.
 */
export function invitationProEmail(o: { prenom: string | null; nomFiche: string; espaceLabel: string; link: string }): { subject: string; html: string } {
  const prenom = (o.prenom ?? '').trim()
  const html = buildEmail({
    etiquette: 'Ton compte',
    title: 'Ton espace est prêt',
    preview: 'Ta fiche, ton abonnement et tes demandes sont intacts : choisis ton mot de passe.',
    body: [
      emailP(`Bonjour${prenom ? ` ${escHtml(prenom)}` : ''},`, 10),
      emailP(`Un souci technique de mon côté avait détaché ta fiche « ${escHtml(o.nomFiche)} » de ton compte. C’est réparé : ton espace ${escHtml(o.espaceLabel)} est prêt, avec ta fiche, ton abonnement et tes demandes reçues, tout est intact.`),
      emailP('Il te reste juste à choisir ton mot de passe :'),
      emailBtn(o.link, 'Choisir mon mot de passe'),
      emailNote('Le lien ne sert qu’une fois. S’il a expiré, va sur app.jasonmarinho.com, clique sur « Mot de passe oublié » et indique ton adresse e-mail.'),
    ].join(''),
    signature: 'Merci de faire partie des pros fondateurs de l’annuaire.',
  })
  return { subject: 'Ton espace Jason Marinho est prêt', html }
}
