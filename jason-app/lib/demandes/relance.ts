// Relance de l'hôte 48 h après sa demande (06/12/2026, Jason) : « Avez-vous
// trouvé votre prestataire ? », trois réponses en un clic par lien signé.
// Règles pures et e-mail, testés (relance.test.ts). Envoi : relance-serveur.ts.
import { signerLien, verifierLien } from '@/lib/liens-signes'
import { buildEmail, EMAIL_COLORS, EMAIL_SANS, escHtml } from '@/lib/email/template'

export const RELANCE_HOTE_APRES_H = 48
/** Au-delà, plus de relance (une demande ancienne au moment de la mise en ligne n'en reçoit pas) */
export const RELANCE_HOTE_MAX_JOURS = 7
/** Durée de validité des liens de l'e-mail */
export const LIEN_RELANCE_JOURS = 30

export type ReponseHote = 'trouve' | 'pas_encore' | 'plus_besoin'
export const REPONSES: readonly ReponseHote[] = ['trouve', 'pas_encore', 'plus_besoin']

export interface DemandeRelance {
  status: string
  created_at: string
  host_closed_at?: string | null
  relance_hote_at?: string | null
  hote_reponse?: string | null
  sent_to: Array<{ id: string }>
}

/** La relance part-elle maintenant ? Une seule fois, jamais si l'hôte a déjà répondu ou fermé sa demande. */
export function relanceDue(d: DemandeRelance, now: Date): boolean {
  if (d.relance_hote_at || d.hote_reponse || d.host_closed_at) return false
  if (d.status !== 'envoyee' && d.status !== 'elargie') return false
  if (!prosDeLaDemande(d).length) return false
  const h = (now.getTime() - new Date(d.created_at).getTime()) / 3_600_000
  return h >= RELANCE_HOTE_APRES_H && h <= RELANCE_HOTE_MAX_JOURS * 24
}

/** Pros qui ont reçu la demande en entier (relais compris), sans doublon, dans l'ordre d'envoi */
export function prosDeLaDemande(d: Pick<DemandeRelance, 'sent_to'>): string[] {
  return [...new Set((d.sent_to ?? []).map(s => s.id).filter(Boolean))]
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function lienRelance(demandeId: string, reponse: ReponseHote, proId: string | null, secret: string, now = new Date()): string {
  const exp = new Date(now.getTime() + LIEN_RELANCE_JOURS * 86_400_000)
  return signerLien('relance-hote', [demandeId, reponse, proId ?? '0'], exp, secret)
}

export type LienRelanceLu = { ok: true; demandeId: string; reponse: ReponseHote; proId: string | null } | { ok: false; raison: 'invalide' | 'expire' }

/** Ne vaut que pour la demande, la réponse et le pro signés */
export function lireLienRelance(token: string, secret: string, now = new Date()): LienRelanceLu {
  const v = verifierLien('relance-hote', token, 3, secret, now)
  if (!v.ok) return v
  const [demandeId, reponse, pro] = v.parts
  if (!UUID.test(demandeId) || !REPONSES.includes(reponse as ReponseHote)) return { ok: false, raison: 'invalide' }
  const proId = pro === '0' ? null : pro
  if (reponse === 'trouve' ? !proId || !UUID.test(proId) : proId !== null) return { ok: false, raison: 'invalide' }
  return { ok: true, demandeId, reponse: reponse as ReponseHote, proId }
}

// ── E-mail ───────────────────────────────────────────────────────────

const C = EMAIL_COLORS
export const QUI: Record<string, string> = { photographe: 'photographe', menage: 'équipe de ménage', depannage: 'pro du dépannage' }
export const prenomDe = (nom: string) => (nom.trim().split(/\s+/)[0] || '').replace(/^./, c => c.toUpperCase())

export function bouton(href: string, label: string, plein: boolean): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 10px;"><tr><td align="center" style="${plein ? `background:${C.green};` : `border:1px solid ${C.green};`}border-radius:12px;">
<a href="${escHtml(href)}" style="display:block;padding:14px 20px;font-family:${EMAIL_SANS};font-size:15px;font-weight:600;color:${plein ? '#FFFFFF' : C.green};text-decoration:none;text-align:center;">${escHtml(label)}</a>
</td></tr></table>`
}

export function pied(desinscriptionUrl: string, raison: string): string {
  return `${escHtml(raison)}<br><a href="${escHtml(desinscriptionUrl)}" style="color:${C.green};text-decoration:none;font-weight:600;">Ne plus recevoir ces e-mails</a><br>Jason Marinho &middot; <a href="https://guidhote.fr/confidentialite" style="color:${C.green};text-decoration:none;">Confidentialité</a>`
}

export function relanceHoteEmail(o: {
  nom: string; metier: string; ville: string
  pros: Array<{ nom: string; url: string | null; lien: string }>
  pasEncoreUrl: string; plusBesoinUrl: string; desinscriptionUrl: string
  /** 2e et dernier e-mail, au jour 5 (26/12/2026) */
  dernier?: boolean
}): { subject: string; html: string; text: string } {
  const prenom = prenomDe(o.nom)
  const qui = QUI[o.metier] ?? 'prestataire'
  const subject = o.dernier ? `Dernier rappel : as-tu trouvé ton ${qui} à ${o.ville} ?` : `As-tu trouvé ton ${qui} à ${o.ville} ?`
  const depuis = o.dernier ? 'il y a quelques jours' : 'il y a deux jours'
  const fin = o.dernier ? ' C’est mon dernier e-mail à ce sujet.' : ''
  const body = `<p style="margin:0 0 18px;font-family:${EMAIL_SANS};font-size:15px;line-height:1.65;color:${C.text};">Bonjour${prenom ? ` ${escHtml(prenom)}` : ''}, ta demande à ${escHtml(o.ville)} est partie ${depuis}. Un clic suffit pour me dire où tu en es : je m’occupe du reste.${fin}</p>
<p style="margin:0 0 10px;font-family:${EMAIL_SANS};font-size:12px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:${C.soft};">Oui, j’ai trouvé avec</p>
${o.pros.map(p => bouton(p.lien, p.nom, true)).join('')}
<div style="height:10px;font-size:0;">&nbsp;</div>
${bouton(o.pasEncoreUrl, 'Pas encore : envoie ma demande à d’autres', false)}
${bouton(o.plusBesoinUrl, 'Je n’en ai plus besoin', false)}
<p style="margin:16px 0 0;font-family:${EMAIL_SANS};font-size:13px;line-height:1.6;color:${C.soft};">Pas encore ? Ta demande repart aussitôt chez d’autres ${escHtml(qui === 'équipe de ménage' ? 'équipes' : 'pros')} proches. Trouvé ? Tu pourras laisser un avis après la mission, pour aider les autres hôtes.</p>`
  const html = buildEmail({ preview: 'Un clic pour me dire où tu en es.', etiquette: 'Ta demande', title: escHtml(subject), body, signature: true, footer: pied(o.desinscriptionUrl, 'Tu reçois cet e-mail car tu as fait une demande sur guidhote.fr.'), track: 'demande-hote' })
  const text = [
    `Bonjour${prenom ? ` ${prenom}` : ''},`, '', `Ta demande à ${o.ville} est partie ${depuis}. Où en es-tu ?${fin}`, '',
    ...o.pros.map(p => `Oui, avec ${p.nom} : ${p.lien}`),
    `Pas encore : ${o.pasEncoreUrl}`, `Je n'en ai plus besoin : ${o.plusBesoinUrl}`, '', `Ne plus recevoir ces e-mails : ${o.desinscriptionUrl}`,
  ].join('\n')
  return { subject, html, text }
}

// ── Statistiques de l'admin ──────────────────────────────────────────

export interface LigneStat { metier: string; ville: string; relance_hote_at: string | null; hote_reponse: string | null }
export interface StatRelance { cle: string; relancees: number; reponses: number; trouves: number; tauxReponse: number | null; tauxReussite: number | null }

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null)

/** Taux de réponse aux relances et de mises en relation réussies, par clé (ville ou métier) */
export function statsRelances(rows: LigneStat[], cle: (r: LigneStat) => string): StatRelance[] {
  const m = new Map<string, StatRelance>()
  for (const r of rows) {
    if (!r.relance_hote_at) continue
    const k = cle(r)
    const s = m.get(k) ?? { cle: k, relancees: 0, reponses: 0, trouves: 0, tauxReponse: null, tauxReussite: null }
    s.relancees++
    if (r.hote_reponse) s.reponses++
    if (r.hote_reponse === 'trouve') s.trouves++
    m.set(k, s)
  }
  return [...m.values()].map(s => ({ ...s, tauxReponse: pct(s.reponses, s.relancees), tauxReussite: pct(s.trouves, s.relancees) }))
    .sort((a, b) => b.relancees - a.relancees || a.cle.localeCompare(b.cle))
}
