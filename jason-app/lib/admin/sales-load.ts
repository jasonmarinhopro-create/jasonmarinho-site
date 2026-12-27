// Chargement de la page « Ventes » de l'admin. Appelée après vérification du
// rôle admin : service role pour compter sur tous les comptes. Calculs :
// compta.ts (testé), prix : revenue.ts.
import 'server-only'
import { getServiceClient } from '@/lib/supabase/service'
import { STRIPE_PLANS } from '@/lib/constants/stripe-plans'
import { getAffilaeOverview } from '@/lib/affiliation/affilae'
import { getPartnerStackOverview } from '@/lib/affiliation/partnerstack'
import { splitDemo } from '@/lib/pros/demo'
import { hostAnnualPrice, isPaidPro, proAnnualPrice, type ProRow } from './revenue'
import type { Cout } from './couts'
import { bilanAn, facturesManquantes, jourParis, parMoisStripe, plusMois, somme, trimestre, type BilanAn, type Piece, type Trimestre } from './compta'
import { argentStripe, type AboStripe } from './stripe-argent'

export interface CoutLigne extends Cout { facture_mois: number | null; gain_an: number | null }
export interface VentesData {
  aujourdhui: string
  bilan: BilanAn; nbHotes: number; nbPros: number
  /** Partenaires lisibles, et commissions encore en attente (euros) */
  partenairesOk: boolean; enAttente: number
  aPayer: number; gratuits: number
  stripe: null | { lu: string; mois: Array<{ mois: string; recu: number }>; recu: number; frais: number; vire: number; solde: number; depuis: string | null; abos: Array<Omit<AboStripe, 'userId'> & { nom: string }> }
  trimestres: Trimestre[]
  couts: CoutLigne[]; coutsLisibles: boolean
  /** Relève automatique de Gmail : dernière réussite et dernière erreur */
  releve: { le: string | null; erreur: string | null }
  pieces: Piece[]; piecesLisibles: boolean; manquantes: ReturnType<typeof facturesManquantes>
}

const MENSUELS: Array<string | null> = [STRIPE_PLANS.STANDARD_PUBLIC_MONTHLY, STRIPE_PLANS.STANDARD_FOUNDING_MONTHLY]
const num = (v: unknown) => v === null || v === undefined ? null : Number(v)

export async function loadVentes(): Promise<VentesData> {
  const db = getServiceClient(), aujourdhui = jourParis(new Date())
  const fiches = 'user_id, tier, status, stripe_subscription_status'
  const [std, adm, ph, cl, dep, co, pi, me, argent, affilae, ps] = await Promise.all([
    db.from('profiles').select('id, stripe_price_id').eq('plan', 'standard').neq('role', 'admin').limit(1000),
    db.from('profiles').select('id').eq('role', 'admin').limit(50),
    db.from('photographers').select(fiches).limit(1000),
    db.from('cleaners').select(fiches).limit(1000),
    db.from('depannage_pros').select(fiches).limit(1000),
    // « * » : les colonnes de la migration 249 peuvent manquer quelques minutes
    db.from('admin_couts').select('*').order('ordre').order('nom').limit(100),
    db.from('admin_pieces').select('*').order('jour', { ascending: false, nullsFirst: true }).order('created_at', { ascending: false }).limit(1000),
    db.from('admin_mail_etat').select('*').eq('id', 1).maybeSingle(),
    argentStripe(),
    getAffilaeOverview().catch(() => null),
    getPartnerStackOverview().catch(() => null),
  ])
  for (const r of [std, adm, ph, cl, dep]) if (r.error) throw new Error(`Lecture des ventes impossible : ${r.error.message}`)
  // Fiches d'exemple des comptes admin écartées (lib/pros/demo.ts)
  const admins = new Set((adm.data ?? []).map(a => a.id as string))
  const pros = [ph, cl, dep].flatMap(r => splitDemo((r.data ?? []) as ProRow[], admins).real)
  const payes = pros.filter(isPaidPro), hotes = (std.data ?? []) as Array<{ stripe_price_id: string | null }>

  const couts: CoutLigne[] = ((co.data ?? []) as CoutLigne[]).map(c => ({ id: c.id, nom: c.nom, montant: num(c.montant), periode: c.periode, detail: c.detail, conseil: c.conseil, facture_mois: c.facture_mois ?? null, gain_an: num(c.gain_an) }))
  const pieces: Piece[] = (pi.data ?? []).map(p => ({ id: p.id, sens: p.sens, libelle: p.libelle, jour: p.jour, montant: num(p.montant), cout_id: p.cout_id, fichier: !!p.chemin, devise: p.devise ?? null, montant_devise: num(p.montant_devise) }))

  // Commissions gagnées sur les 12 derniers mois ; une vente sans date compte aussi
  const unAn = plusMois(aujourdhui.slice(0, 7), -11), sources = [affilae, ps].flatMap(o => o?.state === 'ok' ? [o.summary] : [])
  const partenaires = sources.reduce((s, x) => s + Object.entries(x.gagneParMois).reduce((t, [m, c]) => t + (m === '?' || m >= unAn ? c : 0), 0), 0) / 100

  const noms = new Map<string, string>()
  const ids = [...new Set((argent?.abos ?? []).flatMap(a => a.userId ? [a.userId] : []))].slice(0, 500)
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await db.from('profiles').select('id, full_name').in('id', ids.slice(i, i + 100))
    for (const p of data ?? []) if (p.full_name) noms.set(p.id, p.full_name)
  }
  const mvts = argent?.mvts ?? [], versements = pieces.filter(p => p.sens === 'recette')
  return {
    aujourdhui, nbHotes: hotes.length, nbPros: payes.length,
    bilan: bilanAn({
      hotes: hotes.map(h => ({ annuel: hostAnnualPrice(h.stripe_price_id), paiements: MENSUELS.includes(h.stripe_price_id ?? '') ? 12 : 1 })),
      pros: payes.map(p => ({ annuel: proAnnualPrice(p.tier), paiements: 1 })),
      partenaires, couts, fraisStripe: argent ? somme(mvts, 'frais', `${unAn}-01`) : null,
    }),
    partenairesOk: sources.length > 0, enAttente: sources.reduce((s, x) => s + x.totals.byStatus.en_attente, 0) / 100,
    aPayer: pros.filter(p => !isPaidPro(p) && /pending_payment$/.test(p.status ?? '')).length,
    gratuits: pros.filter(p => !isPaidPro(p) && p.tier === 'gratuit' && p.status === 'active').length,
    stripe: argent && {
      lu: argent.lu,
      mois: parMoisStripe(mvts, aujourdhui), recu: somme(mvts, 'recette'), frais: somme(mvts, 'frais'), vire: somme(mvts, 'virement'), solde: argent.solde,
      depuis: mvts.reduce<string | null>((m, x) => !m || x.jour < m ? x.jour : m, null),
      abos: argent.abos.map(({ userId, ...a }) => ({ ...a, nom: (userId && noms.get(userId)) || 'Sans nom' })).sort((a, b) => a.fin.localeCompare(b.fin)),
    },
    trimestres: [trimestre(mvts, versements, aujourdhui, -1), trimestre(mvts, versements, aujourdhui)],
    couts, coutsLisibles: !co.error,
    releve: { le: me.data?.factures_ok_at ?? null, erreur: me.data?.factures_erreur ?? null },
    pieces, piecesLisibles: !pi.error, manquantes: pi.error ? [] : facturesManquantes(couts, pieces, aujourdhui),
  }
}
