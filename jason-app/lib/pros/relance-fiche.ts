// Relance « fiche incomplète » (09/12/2026, Jason : « me faciliter le travail avec
// un bouton qui envoie un mail pour leur rappeler qu'il manque tel ou tel truc »).
// Envoyée seulement par un clic de Jason dans l'admin Pros (son accord, e-mail à
// un tiers). Une relance par fiche et par 24 h au plus.
import { buildEmail, emailBtn, emailNote, emailP, escHtml } from '@/lib/email/template'
import { liste } from '@/lib/pros/fiche-visible'

export const RELANCE_DELAI_MS = 24 * 3600_000

/** Encore trop tôt pour relancer ? (calcul pur, testé) */
export function relanceTropTot(relanceAt: string | null | undefined, nowMs = Date.now()): boolean {
  const t = relanceAt ? Date.parse(relanceAt) : NaN
  return Number.isFinite(t) && nowMs - t < RELANCE_DELAI_MS
}

export function relanceFicheEmail(o: { prenom: string | null; nomFiche: string; manques: string[]; lien: string }): { subject: string; html: string; text: string } {
  const prenom = (o.prenom ?? '').trim()
  const manques = o.manques.length ? o.manques : ['quelques informations']
  const html = buildEmail({
    etiquette: 'Ta fiche',
    title: 'Ta fiche n’apparaît pas encore dans l’annuaire',
    preview: `Il manque ${liste(manques)} pour que les hôtes te trouvent.`,
    body: [
      emailP(`Bonjour${prenom ? ` ${escHtml(prenom)}` : ''},`, 10),
      emailP(`Merci pour ton inscription. Ta fiche « ${escHtml(o.nomFiche)} » est bien créée, mais elle n’apparaît pas encore dans l’annuaire : les hôtes ne peuvent pas te trouver.`),
      emailP(`Il manque ${escHtml(liste(manques))}. Ça prend deux minutes depuis ton espace, dans Ma fiche :`),
      emailBtn(o.lien, 'Compléter ma fiche'),
      emailNote('Dès que ta fiche est complète, elle apparaît dans l’annuaire, sans validation à attendre. Une question ? Réponds simplement à cet e-mail.'),
    ].join(''),
    signature: true,
  })
  const text = [
    `Bonjour${prenom ? ` ${prenom}` : ''},`,
    `Merci pour ton inscription. Ta fiche « ${o.nomFiche} » est bien créée, mais elle n’apparaît pas encore dans l’annuaire : les hôtes ne peuvent pas te trouver.`,
    `Il manque ${liste(manques)}. Ça prend deux minutes depuis ton espace, dans Ma fiche : ${o.lien}`,
    'Dès que ta fiche est complète, elle apparaît dans l’annuaire, sans validation à attendre. Une question ? Réponds simplement à cet e-mail.',
    'Jason',
  ].join('\n\n')
  return { subject: 'Guidhôte - Il manque peu de chose pour que ta fiche soit en ligne', html, text }
}
