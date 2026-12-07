// Parrainage entre pros (06/12/2026, Jason). Règles pures, testées (regles.test.ts).
// - Parrain payant (Standard ou Fondateur) : chaque filleul qui PAIE = 20 % de
//   réduction sur son prochain renouvellement annuel, 5 filleuls au plus par
//   période (100 % = une année offerte), compteur remis à zéro au renouvellement.
//   Un Fondateur gagne 20 % de son propre tarif (39,98 €) : la réduction est un
//   pourcentage de son abonnement.
// - Filleul : 20 % sur sa première année Standard (79,98 € → 63,98 €), rien sur
//   l'offre Fondateur ; il compte quand même pour son parrain.
// Méthode Stripe : coupons « once » posés sur l'abonnement (docs.stripe.com/billing/subscriptions/coupons).
import { buildEmail, EMAIL_COLORS, EMAIL_SANS, escHtml } from '@/lib/email/template'
import { PCT_PAR_FILLEUL, FILLEULS_MAX, pctParrain, euros, type Etape } from './affichage'
export { PCT_PAR_FILLEUL, FILLEULS_MAX, pctParrain, euros, ETAPES, texteBarre, type Etape } from './affichage'

export const PCT_FILLEUL = 20

/** Coupons Stripe (créés au besoin par le serveur, identiques en test et en réel) */
export const couponParrain = (pct: number) => `parrainage-parrain-${pct}`
export const COUPON_FILLEUL = 'parrainage-filleul-20'
export const estCouponParrain = (id: string | null | undefined) => !!id && /^parrainage-parrain-\d+$/.test(id)


/** Montant après réduction, en centimes (Stripe arrondit au centime le plus proche) */
export const montantReduit = (centimes: number, pct: number) => Math.round(centimes * (100 - pct) / 100)


const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
/** Code de parrainage : 8 caractères sans lettres ambiguës */
export function nouveauCode(rand: (n: number) => Uint8Array): string {
  return Array.from(rand(8), b => ALPHABET[b % ALPHABET.length]).join('')
}
export const codeValide = (c: unknown): c is string => typeof c === 'string' && /^[a-z0-9]{6,12}$/.test(c)


export function etapeFilleul(p: { statut: string; paye_at: string | null }, ficheComplete: boolean | null): Etape {
  if (p.statut === 'refuse') return 'refuse'
  if (p.paye_at) return 'payant'
  return ficheComplete ? 'fiche_complete' : 'inscrit'
}

export const MOTIFS_REFUS: Record<string, string> = {
  meme_fiche: 'ta propre fiche', meme_compte: 'ton propre compte', meme_email: 'la même adresse e-mail que toi',
  meme_siret: 'le même SIRET que toi', meme_telephone: 'le même téléphone que toi', parrain_gratuit: 'ta fiche était gratuite',
  meme_paiement: 'le même moyen de paiement que toi', paiement_nul: 'paiement à 0 €', parrain_inactif: 'ton abonnement n’était pas actif',
}

export interface Decision { recompense: 'accordee' | 'plafond' | 'refusee'; pct: number; motif?: string }

/**
 * Récompense d'un filleul qui vient de payer.
 * `dejaCettePeriode` : filleuls déjà récompensés depuis le dernier renouvellement du parrain.
 */
export function decisionRecompense(o: { montantPaye: number; memePaiement: boolean; parrainActif: boolean; dejaCettePeriode: number }): Decision {
  if (o.montantPaye <= 0) return { recompense: 'refusee', pct: 0, motif: 'paiement_nul' }
  if (o.memePaiement) return { recompense: 'refusee', pct: 0, motif: 'meme_paiement' }
  if (!o.parrainActif) return { recompense: 'refusee', pct: 0, motif: 'parrain_inactif' }
  if (o.dejaCettePeriode >= FILLEULS_MAX) return { recompense: 'plafond', pct: pctParrain(FILLEULS_MAX) }
  return { recompense: 'accordee', pct: pctParrain(o.dejaCettePeriode + 1) }
}

/** Filleuls récompensés dans la période en cours (celle qui finit à `periodeFin`) */
export function filleulsDeLaPeriode(rows: Array<{ recompense: string | null; periode_fin: string | null }>, periodeFin: string | null): number {
  if (!periodeFin) return 0
  const fin = new Date(periodeFin).getTime()
  return rows.filter(r => r.recompense === 'accordee' && r.periode_fin && Math.abs(new Date(r.periode_fin).getTime() - fin) < 60_000).length
}


// ── E-mail au parrain ────────────────────────────────────────────────

const C = EMAIL_COLORS
export function filleulPayeEmail(o: { prenom: string; pct: number; montantCentimes: number; normalCentimes: number; dateRenouvellement: string; espaceUrl: string; desinscriptionUrl: string }): { subject: string; html: string; text: string } {
  const reste = Math.max(0, FILLEULS_MAX - o.pct / PCT_PAR_FILLEUL)
  const suite = reste ? `Plus que ${reste} filleul${reste > 1 ? 's' : ''} pour une année offerte.` : 'Ton prochain renouvellement est offert : une année entière.'
  const subject = `Bravo, -20 % de plus : ton prochain renouvellement passe à ${euros(o.montantCentimes)} €`
  const p = (h: string) => `<p style="margin:0 0 18px;font-family:${EMAIL_SANS};font-size:15px;line-height:1.65;color:${C.text};">${h}</p>`
  const body = [
    p(`Bonjour ${escHtml(o.prenom)}, un pro que tu as parrainé vient de prendre son abonnement. Ta réduction passe à <strong>-${o.pct} %</strong>.`),
    `<div style="margin:0 0 18px;padding:16px 18px;background:${C.tint};border-radius:14px;font-family:${EMAIL_SANS};font-size:15px;line-height:1.6;color:${C.ink};">Prochain paiement le ${escHtml(o.dateRenouvellement)} : <strong>${euros(o.montantCentimes)} €</strong> au lieu de ${euros(o.normalCentimes)} €.</div>`,
    p(escHtml(suite)),
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 0;"><tr><td align="center" style="background:${C.green};border-radius:12px;"><a href="${escHtml(o.espaceUrl)}" style="display:block;padding:15px 22px;font-family:${EMAIL_SANS};font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;text-align:center;">Voir mes filleuls</a></td></tr></table>`,
  ].join('')
  const footer = `Tu reçois cet e-mail car tu parraines des pros sur jasonmarinho.com.<br><a href="${escHtml(o.desinscriptionUrl)}" style="color:${C.green};text-decoration:none;font-weight:600;">Ne plus recevoir ces e-mails</a>`
  const html = buildEmail({ preview: suite, etiquette: 'Parrainage', title: escHtml(subject), body, signature: true, footer, track: 'demande-pro' })
  const text = `Bonjour ${o.prenom},\n\nBravo, -20 % de plus : ton prochain renouvellement passe à ${euros(o.montantCentimes)} € au lieu de ${euros(o.normalCentimes)} € (le ${o.dateRenouvellement}). ${suite}\n\n${o.espaceUrl}\n\nNe plus recevoir ces e-mails : ${o.desinscriptionUrl}`
  return { subject, html, text }
}
