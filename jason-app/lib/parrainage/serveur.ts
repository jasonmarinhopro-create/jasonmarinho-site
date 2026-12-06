import 'server-only'
// Parrainage entre pros, côté serveur (06/12/2026). Règles pures : regles.ts.
//
// Méthode Stripe (doc « Coupons and promotion codes »,
// https://docs.stripe.com/billing/subscriptions/coupons) : des coupons
// `duration: once` en pourcentage. Celui du parrain (20, 40… 100 %) est posé
// sur SON abonnement : « A discount-only update takes effect at a future
// billing event », il ne s'applique qu'à la prochaine facture (le
// renouvellement) puis disparaît, ce qui remet le compteur à zéro. Pas de
// crédit sur le solde du client : le même client Stripe peut porter
// l'abonnement hôte, qui consommerait le crédit. Le filleul Standard paie sa
// première année avec le coupon de 20 % (`discounts` de Checkout).
import { randomBytes } from 'node:crypto'
import { Resend } from 'resend'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe/client'
import { getServiceClient } from '@/lib/supabase/service'
import { logger } from '@/lib/logger'
import { sendAdminEmail } from '@/lib/email/admin'
import { EMAIL_FROM, EMAIL_REPLY_TO } from '@/lib/email/template'
import { emailTags } from '@/lib/email/tracking'
import { lienDesinscription, entetesDesinscription, estDesinscrit } from '@/lib/email/desinscription-lien'
import { METIERS, isProKind, type ProKind } from '@/lib/pros/metiers'
import {
  COUPON_FILLEUL, PCT_FILLEUL, FILLEULS_MAX, couponParrain, estCouponParrain, pctParrain, montantReduit, nouveauCode, codeValide,
  decisionRecompense, filleulsDeLaPeriode, etapeFilleul, filleulPayeEmail, type Etape,
} from './regles'

const log = logger('parrainage')
const APP = 'https://app.jasonmarinho.com'
const LIVE = new Set(['active', 'trialing'])

export interface FicheParrainage {
  kind: ProKind; id: string; user_id: string | null; email: string | null; tier: string | null; status: string | null
  fiche_complete: boolean | null; stripe_subscription_id: string | null; stripe_subscription_status: string | null
  stripe_customer_id: string | null; full_name: string | null; pseudo: string | null; prenom: string | null
}
const FICHE_COLS = 'kind, id, user_id, email, tier, status, fiche_complete, stripe_subscription_id, stripe_subscription_status, stripe_customer_id, full_name, pseudo, prenom'

async function fiche(kind: string, id: string): Promise<FicheParrainage | null> {
  const { data } = await getServiceClient().from('pros_fiches').select(FICHE_COLS).eq('kind', kind).eq('id', id).maybeSingle()
  return (data as FicheParrainage | null) ?? null
}

export const estPayant = (f: Pick<FicheParrainage, 'tier' | 'stripe_subscription_status'>) => f.tier !== 'gratuit' && LIVE.has(f.stripe_subscription_status ?? '')
export const lienParrainage = (code: string) => `${APP}/parrainage/${code}`

/** Coupon Stripe créé au besoin (même identifiant en test et en réel) */
export async function assurerCoupon(id: string, pct: number): Promise<string> {
  try {
    await stripe.coupons.retrieve(id)
  } catch (e) {
    if ((e as { code?: string }).code !== 'resource_missing') throw e
    await stripe.coupons.create({ id, percent_off: pct, duration: 'once', name: id.startsWith('parrainage-filleul') ? 'Parrainage : 1re année -20 %' : `Parrainage : -${pct} % sur le renouvellement` })
  }
  return id
}

/** Code du pro payant (créé à la première visite) ; null pour une fiche gratuite ou non payée */
export async function codeDuPro(f: FicheParrainage): Promise<string | null> {
  if (!estPayant(f)) return null
  const db = getServiceClient()
  const { data } = await db.from('parrainage_codes').select('code').eq('fiche_kind', f.kind).eq('fiche_id', f.id).maybeSingle()
  if (data?.code) return data.code as string
  for (let i = 0; i < 3; i++) {
    const code = nouveauCode(n => randomBytes(n))
    const { error } = await db.from('parrainage_codes').insert({ code, fiche_kind: f.kind, fiche_id: f.id, user_id: f.user_id })
    if (!error) return code
    if (error.code === '23505') {
      const { data: d2 } = await db.from('parrainage_codes').select('code').eq('fiche_kind', f.kind).eq('fiche_id', f.id).maybeSingle()
      if (d2?.code) return d2.code as string
      continue
    }
    if (!/parrainage_codes/.test(error.message)) log.error('code', { err: error.message })
    return null
  }
  return null
}

/** Nom affiché du parrain d'un code (page d'arrivée du lien) */
export async function parrainDuCode(code: string): Promise<{ nom: string; kind: ProKind } | null> {
  if (!codeValide(code)) return null
  const { data } = await getServiceClient().from('parrainage_codes').select('fiche_kind, fiche_id').eq('code', code).maybeSingle()
  if (!data || !isProKind(data.fiche_kind)) return null
  const f = await fiche(data.fiche_kind, data.fiche_id as string)
  if (!f || !estPayant(f)) return null
  return { nom: (f.pseudo || f.full_name || 'Un pro').split(' ')[0], kind: f.kind }
}

/** Inscription d'un filleul (création de la fiche) : contrôles en base (même compte, e-mail, SIREN, téléphone) */
export async function enregistrerFilleul(code: unknown, kind: ProKind, ficheId: string): Promise<string | null> {
  if (!codeValide(code)) return null
  const { data, error } = await getServiceClient().rpc('enregistrer_filleul', { p_code: code, p_kind: kind, p_fiche: ficheId })
  if (error) { log.error('enregistrement du filleul', { err: error.message }); return null }
  return data as string
}

/** Coupon du filleul pour sa première année Standard (rien pour l'offre Fondateur, rien s'il a déjà payé) */
export async function remiseFilleul(kind: ProKind, ficheId: string): Promise<string | null> {
  const { data } = await getServiceClient().from('parrainages').select('statut, paye_at').eq('filleul_kind', kind).eq('filleul_fiche_id', ficheId).maybeSingle()
  if (!data || data.statut !== 'inscrit' || data.paye_at) return null
  try { return await assurerCoupon(COUPON_FILLEUL, PCT_FILLEUL) } catch (e) { log.error('coupon filleul', { err: String(e) }); return null }
}

const idDe = (x: string | { id: string } | null | undefined) => (typeof x === 'string' ? x : x?.id ?? null)

async function empreinte(sub: Stripe.Subscription): Promise<string | null> {
  const pm = sub.default_payment_method
  const p = typeof pm === 'string' ? await stripe.paymentMethods.retrieve(pm).catch(() => null) : pm
  if (!p) return null
  return p.card?.fingerprint ?? p.sepa_debit?.fingerprint ?? null
}

const finDePeriode = (sub: Stripe.Subscription): string | null => {
  const t = sub.items?.data?.[0]?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end
  return t ? new Date(t * 1000).toISOString() : null
}

const prixAnnuel = (sub: Stripe.Subscription) => (sub.items?.data ?? []).reduce((n, it) => n + (it.price?.unit_amount ?? 0) * (it.quantity ?? 1), 0)

/** Prochaine facture du parrain : montant réel chez Stripe (réductions comprises), sinon calculé */
async function prochainMontant(sub: Stripe.Subscription, pct: number): Promise<number> {
  try {
    const inv = await stripe.invoices.createPreview({ subscription: sub.id })
    return inv.amount_due
  } catch {
    return montantReduit(prixAnnuel(sub), pct)
  }
}

const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

/**
 * Un filleul vient de payer (webhook de son abonnement, ou rattrapage du cron) :
 * contrôle du paiement et du moyen de paiement, puis réduction du parrain.
 * Idempotent : un filleul n'est récompensé qu'une fois.
 */
export async function recompenserFilleul(kind: ProKind, ficheId: string): Promise<'rien' | 'attente' | 'accordee' | 'plafond' | 'refusee'> {
  const db = getServiceClient()
  const { data: p, error } = await db.from('parrainages').select('*').eq('filleul_kind', kind).eq('filleul_fiche_id', ficheId).maybeSingle()
  if (error) { if (!/parrainages/.test(error.message)) log.error('lecture', { err: error.message }); return 'rien' }
  if (!p || p.statut !== 'inscrit' || p.recompense) return 'rien'
  const fi = await fiche(kind, ficheId)
  if (!fi || !estPayant(fi) || !fi.stripe_subscription_id) return 'rien'
  // Fiche complète exigée (même règle que l'annuaire) : le cron réessaie chaque jour
  if (fi.fiche_complete === false) return 'attente'

  const subF = await stripe.subscriptions.retrieve(fi.stripe_subscription_id, { expand: ['latest_invoice', 'default_payment_method'] })
  const inv = subF.latest_invoice && typeof subF.latest_invoice !== 'string' ? subF.latest_invoice : null
  const montantPaye = inv?.status === 'paid' ? inv.amount_paid : 0
  if (!p.paye_at && montantPaye > 0) {
    await db.from('parrainages').update({ paye_at: new Date().toISOString(), montant_paye: montantPaye }).eq('id', p.id).is('paye_at', null)
  }

  const pa = await fiche(p.parrain_kind, p.parrain_fiche_id)
  const subP = pa?.stripe_subscription_id ? await stripe.subscriptions.retrieve(pa.stripe_subscription_id, { expand: ['default_payment_method', 'discounts'] }).catch(() => null) : null
  const parrainActif = !!pa && !!subP && pa.tier !== 'gratuit' && LIVE.has(subP.status)
  const [eF, eP] = subP ? await Promise.all([empreinte(subF), empreinte(subP)]) : [null, null]
  const memePaiement = (!!eF && eF === eP) || (!!subP && idDe(subF.customer) === idDe(subP.customer))
  const periodeFin = subP ? finDePeriode(subP) : null
  const { data: deja } = await db.from('parrainages').select('recompense, periode_fin').eq('parrain_kind', p.parrain_kind).eq('parrain_fiche_id', p.parrain_fiche_id).neq('id', p.id)
  const d = decisionRecompense({ montantPaye, memePaiement, parrainActif, dejaCettePeriode: filleulsDeLaPeriode(deja ?? [], periodeFin) })

  if (d.recompense === 'refusee') {
    // Paiement pas encore encaissé : on attend (rattrapage du cron) ; sinon refus définitif
    if (d.motif === 'paiement_nul' && inv?.status !== 'paid') return 'attente'
    await db.from('parrainages').update({ recompense: 'refusee', recompense_motif: d.motif, recompense_at: new Date().toISOString() }).eq('id', p.id).is('recompense', null)
    await sendAdminEmail({ subject: 'Parrainage refusé', text: `Un filleul a payé, mais la récompense du parrain est refusée (${d.motif}).\n\n${APP}/dashboard/admin/suivi` }).catch(() => {})
    return 'refusee'
  }

  // Écrit d'abord (sous condition), puis recompte : deux filleuls simultanés donnent bien 40 %
  const { data: pris } = await db.from('parrainages').update({ recompense: d.recompense, recompense_at: new Date().toISOString(), recompense_pct: d.pct, periode_fin: periodeFin }).eq('id', p.id).is('recompense', null).select('id')
  if (!pris?.length) return 'rien'
  if (d.recompense === 'plafond' || !subP) return d.recompense
  const { data: tous } = await db.from('parrainages').select('id, recompense, periode_fin, recompense_at').eq('parrain_kind', p.parrain_kind).eq('parrain_fiche_id', p.parrain_fiche_id).eq('recompense', 'accordee')
  const periode = (tous ?? []).filter(r => filleulsDeLaPeriode([r], periodeFin) === 1).sort((a, b) => String(a.recompense_at).localeCompare(String(b.recompense_at)))
  const rang = periode.findIndex(r => r.id === p.id) + 1
  if (rang > FILLEULS_MAX) {
    await db.from('parrainages').update({ recompense: 'plafond' }).eq('id', p.id)
    return 'plafond'
  }
  const pct = pctParrain(periode.length)
  try {
    const coupon = await assurerCoupon(couponParrain(pct), pct)
    // Les autres réductions déjà posées sur l'abonnement sont gardées ; seule celle du parrainage change
    // discounts développés (expand) : sinon Stripe ne renvoie que des identifiants et l'ancienne réduction de parrainage resterait (essai en mode test du 06/12/2026)
    const autres = (subP.discounts ?? []).map(x => (typeof x === 'string' ? { id: x, coupon: null as string | null } : { id: x.id, coupon: idDe(x.source?.coupon ?? null) }))
      .filter(x => !estCouponParrain(x.coupon)).map(x => ({ discount: x.id }))
    await stripe.subscriptions.update(subP.id, { discounts: [...autres, { coupon }], proration_behavior: 'none' })
    await db.from('parrainages').update({ recompense_pct: pct }).eq('id', p.id)
  } catch (e) {
    // Réduction pas posée : la ligne revient « à faire », le cron réessaie
    log.error('réduction du parrain', { err: e instanceof Error ? e.message : String(e) })
    await db.from('parrainages').update({ recompense: null, recompense_at: null, recompense_pct: null, periode_fin: null }).eq('id', p.id)
    return 'attente'
  }

  // E-mail au parrain
  const key = process.env.RESEND_API_KEY
  if (key && pa?.email && !(await estDesinscrit(db, pa.email))) {
    const normal = prixAnnuel(subP)
    const montant = await prochainMontant(subP, pct)
    const m = filleulPayeEmail({ prenom: (pa.prenom || pa.pseudo || pa.full_name || '').split(' ')[0], pct, montantCentimes: montant, normalCentimes: normal, dateRenouvellement: periodeFin ? dateFr(periodeFin) : 'au renouvellement', espaceUrl: `${APP}${METIERS[pa.kind].espace}/parrainage`, desinscriptionUrl: lienDesinscription(pa.email) })
    await new Resend(key).emails.send({ tags: emailTags('demande-pro'), from: EMAIL_FROM, to: pa.email, replyTo: EMAIL_REPLY_TO, subject: m.subject, html: m.html, text: m.text, headers: entetesDesinscription(pa.email) })
      .catch(e => log.error('e-mail au parrain', { err: e instanceof Error ? e.message : String(e) }))
  }
  await sendAdminEmail({ subject: `Parrainage : filleul payant, parrain à -${pct} %`, text: `${APP}/dashboard/admin/suivi` }).catch(() => {})
  return 'accordee'
}

/** Cron : filleuls payants pas encore traités (webhook manqué, fiche complétée depuis) */
export async function rattraperParrainages(budgetMs = 8000): Promise<number> {
  const t0 = Date.now()
  const { data, error } = await getServiceClient().from('parrainages').select('filleul_kind, filleul_fiche_id').eq('statut', 'inscrit').is('recompense', null).limit(50)
  if (error) return 0
  let n = 0
  for (const r of data ?? []) {
    if (Date.now() - t0 > budgetMs) break
    if (!isProKind(r.filleul_kind)) continue
    const out = await recompenserFilleul(r.filleul_kind, r.filleul_fiche_id as string).catch(e => { log.error('rattrapage', { err: String(e) }); return 'rien' as const })
    if (out === 'accordee' || out === 'plafond' || out === 'refusee') n++
  }
  return n
}

// ── Bloc « Parrainage » de l'espace pro ──────────────────────────────

export interface FilleulVue { nom: string; metier: string; etape: Etape; depuis: string; recompense: string | null }
export interface EtatParrainage {
  payant: boolean
  lien: string | null
  filleuls: FilleulVue[]
  nPeriode: number
  pct: number
  prochain: { date: string; montant: number; normal: number } | null
}

export async function etatParrainage(kind: ProKind, ficheId: string): Promise<EtatParrainage> {
  const vide: EtatParrainage = { payant: false, lien: null, filleuls: [], nPeriode: 0, pct: 0, prochain: null }
  const f = await fiche(kind, ficheId)
  if (!f) return vide
  const code = await codeDuPro(f)
  const db = getServiceClient()
  const { data: rows } = await db.from('parrainages').select('filleul_kind, filleul_fiche_id, statut, paye_at, created_at, recompense, periode_fin').eq('parrain_kind', kind).eq('parrain_fiche_id', ficheId).order('created_at', { ascending: false }).limit(100)
  const liste = rows ?? []
  const fiches = liste.length ? ((await db.from('pros_fiches').select('kind, id, full_name, pseudo, fiche_complete').in('id', liste.map(r => r.filleul_fiche_id))).data ?? []) : []
  const byId = new Map(fiches.map(x => [`${x.kind}:${x.id}`, x]))
  const filleuls: FilleulVue[] = liste.map(r => {
    const x = byId.get(`${r.filleul_kind}:${r.filleul_fiche_id}`)
    const nom = String(x?.pseudo || x?.full_name || 'Fiche supprimée')
    return { nom: nom.split(' ').length > 1 ? `${nom.split(' ')[0]} ${nom.split(' ')[1].charAt(0)}.` : nom, metier: isProKind(r.filleul_kind) ? METIERS[r.filleul_kind].pro : '', etape: etapeFilleul(r, x?.fiche_complete ?? null), depuis: r.created_at as string, recompense: (r.recompense as string | null) ?? null }
  })
  let prochain: EtatParrainage['prochain'] = null
  let nPeriode = 0
  if (estPayant(f) && f.stripe_subscription_id) {
    try {
      const sub = await stripe.subscriptions.retrieve(f.stripe_subscription_id)
      const fin = finDePeriode(sub)
      nPeriode = filleulsDeLaPeriode(liste as Array<{ recompense: string | null; periode_fin: string | null }>, fin)
      const normal = prixAnnuel(sub)
      if (fin && !sub.cancel_at_period_end) prochain = { date: fin, montant: nPeriode ? await prochainMontant(sub, pctParrain(nPeriode)) : normal, normal }
    } catch (e) { log.warn('abonnement du parrain', { err: e instanceof Error ? e.message : String(e) }) }
  }
  return { payant: estPayant(f), lien: code ? lienParrainage(code) : null, filleuls, nPeriode, pct: pctParrain(nPeriode), prochain }
}
