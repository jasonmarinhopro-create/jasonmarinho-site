// Comptabilité de la page Ventes (27/12/2026, demande de Jason : « voir
// l'argent qui rentre », « un peu comme Pennylane »). Calculs purs, testés.
// Montants en euros, sauf `cents`. Jours et mois à l'heure de Paris.
import { COTISATIONS_ESTIMATE, STRIPE_FIXED, STRIPE_PCT } from './sales'
import { PRICES } from './revenue'
import { parMois, type Abonnement, type Cout } from './couts'

const r2 = (n: number) => Math.round(n * 100) / 100
export const jourParis = (d: Date) => d.toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' })
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
export const nomMois = (m: string, court = false) => (court ? MOIS_COURT : MOIS)[Number(m.slice(5, 7)) - 1]
/** Décale un mois « AAAA-MM » */
export function plusMois(m: string, n: number): string {
  const t = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}

// ── Stripe ───────────────────────────────────────────────────────────────

export interface Mouvement { jour: string; type: 'recette' | 'frais' | 'virement'; cents: number }

/** Un mouvement du solde Stripe : argent reçu avant frais (remboursements en moins), frais, virement vers la banque */
export function mouvements(t: { created: number; amount: number; fee: number; reporting_category: string }): Mouvement[] {
  const jour = jourParis(new Date(t.created * 1000)), c = t.reporting_category, out: Mouvement[] = []
  if (['charge', 'charge_failure', 'refund', 'refund_failure', 'partial_capture_reversal', 'dispute', 'dispute_reversal', 'platform_earning', 'platform_earning_refund'].includes(c)) out.push({ jour, type: 'recette', cents: t.amount })
  else if (c === 'fee') out.push({ jour, type: 'frais', cents: -t.amount })
  else if (c === 'payout' || c === 'payout_reversal') out.push({ jour, type: 'virement', cents: -t.amount })
  if (t.fee) out.push({ jour, type: 'frais', cents: t.fee })
  return out
}

export const somme = (m: Mouvement[], type: Mouvement['type'], depuis = '', avant = '9999') =>
  m.reduce((s, x) => s + (x.type === type && x.jour >= depuis && x.jour < avant ? x.cents : 0), 0) / 100

/** Recettes des derniers mois, le premier mois vide écarté */
export function parMoisStripe(m: Mouvement[], aujourdhui: string, max = 12): Array<{ mois: string; recu: number }> {
  const fin = aujourdhui.slice(0, 7)
  const l = Array.from({ length: max }, (_, i) => plusMois(fin, i - max + 1)).map(mois => ({ mois, recu: r2(somme(m, 'recette', mois, plusMois(mois, 1))) }))
  const d = l.findIndex(x => x.recu !== 0)
  return d < 0 ? [] : l.slice(d)
}

// ── Rentable ou pas, sur un an ───────────────────────────────────────────

export interface BilanAn { hotes: number; pros: number; partenaires: number; outils: number; cotisations: number; stripe: number; reste: number; pct: number; manque: { pros: number; indy: number; hotes: number } | null; sansPrix: string[] }

/** Ce que laisse un abonnement : la micro-entreprise cotise sur le prix entier, avant les frais Stripe */
export const net = (prix: number) => r2(prix * (1 - COTISATIONS_ESTIMATE - STRIPE_PCT) - STRIPE_FIXED)
/** Indy : 10 € l'inscription et 120 € l'offre EI / Immobilier (e-mail d'Indy du 12/10/2026) */
export const INDY_VENTE = 130
export const netPartenaire = (montant: number) => r2(montant * (1 - COTISATIONS_ESTIMATE))

export function bilanAn(x: { hotes: Abonnement[]; pros: Abonnement[]; partenaires: number; couts: Cout[]; /** frais Stripe réels des 12 derniers mois, null si illisibles */ fraisStripe: number | null }): BilanAn {
  const tot = (l: Abonnement[]) => l.reduce((s, a) => s + a.annuel, 0)
  const hotes = tot(x.hotes), pros = tot(x.pros), rentre = hotes + pros + x.partenaires
  const stripe = x.fraisStripe ?? [...x.hotes, ...x.pros].reduce((s, a) => s + a.annuel * STRIPE_PCT + a.paiements * STRIPE_FIXED, 0)
  const cotisations = rentre * COTISATIONS_ESTIMATE
  const outils = x.couts.reduce((s, c) => s + parMois(c) * 12, 0)
  const reste = r2(rentre - stripe - cotisations - outils), sort = stripe + cotisations + outils
  const m = -reste
  return {
    hotes: r2(hotes), pros: r2(pros), partenaires: r2(x.partenaires), outils: r2(outils), cotisations: r2(cotisations), stripe: r2(stripe), reste,
    pct: sort > 0 ? Math.round((rentre / sort) * 100) : 100,
    manque: reste < 0 ? { pros: Math.ceil(m / net(PRICES.proFondateur)), indy: Math.ceil(m / netPartenaire(INDY_VENTE)), hotes: Math.ceil(m / net(PRICES.standard)) } : null,
    sansPrix: x.couts.filter(c => c.montant === null).map(c => c.nom),
  }
}

// ── À déclarer ───────────────────────────────────────────────────────────

export interface Trimestre { nom: string; limite: string; mois: Array<{ mois: string; montant: number }>; total: number; /** versements hors Stripe compris dans le total */ ajoutes: number }

/** Recettes encaissées d'un trimestre, avant frais. Décalage 0 = en cours, -1 = précédent. */
export function trimestre(m: Mouvement[], versements: Array<{ jour: string | null; montant: number | null }>, aujourdhui: string, decalage = 0): Trimestre {
  const mo = Number(aujourdhui.slice(5, 7)) - 1
  const debut = plusMois(aujourdhui.slice(0, 7), -(mo % 3) + decalage * 3), fin = plusMois(debut, 3)
  const hors = (a: string, b: string) => versements.reduce((s, v) => s + (v.jour && v.jour >= a && v.jour < b ? v.montant ?? 0 : 0), 0)
  const mois = [0, 1, 2].map(i => { const a = plusMois(debut, i), b = plusMois(a, 1); return { mois: a, montant: r2(somme(m, 'recette', a, b) + hors(a, b)) } }).filter(x => x.mois <= aujourdhui.slice(0, 7))
  const an = fin.slice(0, 4), f = Number(fin.slice(5, 7))
  return {
    nom: `${nomMois(debut)} à ${nomMois(plusMois(debut, 2))} ${debut.slice(0, 4)}`,
    // Urssaf : fin du mois qui suit le trimestre
    limite: `${new Date(Date.UTC(Number(an), f, 0)).getUTCDate()} ${MOIS[f - 1]} ${an}`,
    mois, total: r2(mois.reduce((s, x) => s + x.montant, 0)), ajoutes: r2(hors(debut, fin)),
  }
}

// ── Statut ───────────────────────────────────────────────────────────────

/** Seuils 2026 des prestations de services (Urssaf, service-public) et repère de Jason pour refaire le calcul */
export const SEUIL_TVA = 37_500
export const SEUIL_MICRO = 83_600
export const SEUIL_REVOIR = 10_000
export const avisStatut = (recettes: number): 'rester' | 'revoir' | 'tva' | 'limite' =>
  recettes >= SEUIL_MICRO * 0.9 ? 'limite' : recettes >= SEUIL_TVA * 0.9 ? 'tva' : recettes >= SEUIL_REVOIR ? 'revoir' : 'rester'

// ── Factures ─────────────────────────────────────────────────────────────

export interface Piece { id: string; sens: 'depense' | 'recette'; libelle: string; jour: string | null; montant: number | null; cout_id: string | null; fichier: boolean }
export const aCompleter = (p: Piece) => !p.libelle || !p.jour || p.montant === null

/** Premier mois tenu dans l'app : rien n'est réclamé avant */
export const COMPTA_DEPUIS = '2026-12'

/** Factures attendues et pas encore déposées. Le mois en cours compte à partir du 25. */
export function facturesManquantes(couts: Array<Cout & { facture_mois?: number | null }>, pieces: Piece[], aujourdhui: string): Array<{ cout: string; nom: string; mois: string | null }> {
  const dernier = Number(aujourdhui.slice(8, 10)) >= 25 ? aujourdhui.slice(0, 7) : plusMois(aujourdhui.slice(0, 7), -1)
  const out: Array<{ cout: string; nom: string; mois: string | null }> = []
  for (const c of couts) {
    const siennes = pieces.filter(p => p.sens === 'depense' && p.cout_id === c.id && p.jour).map(p => p.jour!.slice(0, 7))
    const tous = c.facture_mois ?? (c.periode === 'an' ? 12 : 1)
    if (tous > 1) { if (!siennes.some(m => plusMois(m, tous) >= aujourdhui.slice(0, 7))) out.push({ cout: c.id, nom: c.nom, mois: null }); continue }
    for (let m = plusMois(dernier, -11); m <= dernier; m = plusMois(m, 1)) if (m >= COMPTA_DEPUIS && !siennes.includes(m)) out.push({ cout: c.id, nom: c.nom, mois: m })
  }
  return out
}

const MOIS_LUS: Record<string, number> = { jan: 1, fev: 2, feb: 2, mar: 3, avr: 4, apr: 4, mai: 5, may: 5, juin: 6, jun: 6, juil: 7, jul: 7, aou: 8, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }
const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const MOT = '(?:jan|fev|feb|mar|avr|apr|mai|may|juin|jun|juil|jul|aou|aug|sep|oct|nov|dec)[a-z]*'
const DATE = `(?:(\\d{1,2})(?:er)? (${MOT})\\.? (\\d{4})|(${MOT})\\.? (\\d{1,2}),? (\\d{4})|(\\d{1,2})[/.](\\d{1,2})[/.](\\d{4})|(\\d{4})-(\\d{2})-(\\d{2}))`

function dateDe(m: RegExpExecArray): string | null {
  const g = m.slice(-12), num = (s: string) => MOIS_LUS[Object.keys(MOIS_LUS).sort((a, b) => b.length - a.length).find(k => s.startsWith(k)) ?? ''] ?? 0
  const [a, mo, j] = g[0] ? [g[2], num(g[1]), g[0]] : g[3] ? [g[5], num(g[3]), g[4]] : g[6] ? [g[8], Number(g[7]), g[6]] : [g[9], Number(g[10]), g[11]]
  const jj = Number(j), an = Number(a)
  return an >= 2015 && an <= 2100 && mo >= 1 && mo <= 12 && jj >= 1 && jj <= 31 ? `${an}-${String(mo).padStart(2, '0')}-${String(jj).padStart(2, '0')}` : null
}

function nombre(s: string): number | null {
  const t = s.replace(/[\s\u00a0\u202f]/g, '')
  const n = Number(/[.,]\d{2}$/.test(t) ? `${t.slice(0, -3).replace(/[.,]/g, '')}.${t.slice(-2)}` : t.replace(/[.,]/g, ''))
  return Number.isFinite(n) && n > 0 && n < 100_000 ? r2(n) : null
}

/** Fournisseurs reconnus : ce qu'on lit dans la facture, le nom affiché, le coût correspondant */
const CONNUS: Array<{ lu: RegExp; nom: string; cout: RegExp }> = [
  { lu: /anthropic/, nom: 'Claude', cout: /claude|anthropic/ },
  { lu: /supabase/, nom: 'Supabase', cout: /supabase/ },
  { lu: /ovh[\s\S]*\bvps\b|\bvps\b[\s\S]*ovh/, nom: 'OVH, serveur', cout: /serveur|vps/ },
  { lu: /ovh[\s\S]*noms? de domaine|noms? de domaine[\s\S]*ovh/, nom: 'OVH, noms de domaine', cout: /domaine/ },
  { lu: /\bovh/, nom: 'OVH', cout: /\bovh/ },
  { lu: /vercel/, nom: 'Vercel', cout: /vercel/ }, { lu: /brevo|sendinblue/, nom: 'Brevo', cout: /brevo/ }, { lu: /resend/, nom: 'Resend', cout: /resend/ },
  { lu: /google/, nom: 'Google', cout: /google/ },
]

/** Lit le fournisseur, la date et le montant payé d'une facture. Rien n'est deviné : ce qui n'est pas trouvé reste vide. */
export function lireFacture(brut: string, couts: Array<Pick<Cout, 'id' | 'nom'>>): { libelle: string; jour: string | null; montant: number | null; cout_id: string | null; devise: string | null } {
  const t = sansAccent(brut).toLowerCase().replace(/[\u00a0\u202f]/g, ' ').replace(/[’]/g, "'")
  const f = CONNUS.find(c => c.lu.test(t))
  const cout = couts.find(c => { const n = sansAccent(c.nom).toLowerCase(); return f ? f.cout.test(n) : n.length > 3 && t.includes(n) })
  const etiq = "(?:date d'emission|date de (?:la )?facture|date de facturation|date of issue|invoice date|facture du|date)"
  const d = new RegExp(`${etiq}\\s*:?\\s*${DATE}`).exec(t) ?? new RegExp(DATE).exec(t)
  const N = '(\\d[\\d .,]*\\d|\\d)', D = '(€|\\$|£|eur\\b|usd\\b)'
  let montant: number | null = null, devise: string | null = null
  for (const e of ['total[^\\n]{0,40}?ttc', 'montant ttc', 'net a payer', 'amount paid', 'amount due', 'montant (?:paye|du|total)', 'total a payer', '(?:^|\\n)\\s*total']) {
    const m = new RegExp(`${e}\\s*:?\\s*(?:${D}\\s?${N}|${N}\\s?${D})`).exec(t)
    if (!m) continue
    montant = nombre(m[2] ?? m[3]); const s = m[1] ?? m[4]
    devise = s === '€' || s === 'eur' ? 'EUR' : s === '$' || s === 'usd' ? 'USD' : 'GBP'
    if (montant !== null) break
  }
  // Autre monnaie : le montant en euros est celui du relevé bancaire
  return { libelle: f?.nom ?? cout?.nom ?? '', jour: d ? dateDe(d) : null, montant: devise === 'EUR' ? montant : null, cout_id: cout?.id ?? null, devise }
}

/** Saisie d'une facture ou d'un versement : erreur en clair, sinon la ligne propre */
export function lirePiece(x: { libelle?: unknown; jour?: unknown; montant?: unknown; cout_id?: unknown }): { ok: true; piece: { libelle: string; jour: string; montant: number; cout_id: string | null } } | { ok: false; erreur: string } {
  const libelle = typeof x.libelle === 'string' ? x.libelle.trim().slice(0, 80) : ''
  if (!libelle) return { ok: false, erreur: 'Écris de qui ça vient.' }
  const jour = typeof x.jour === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.jour) && !Number.isNaN(Date.parse(x.jour)) ? x.jour : null
  if (!jour) return { ok: false, erreur: 'Choisis la date.' }
  const s = typeof x.montant === 'string' ? x.montant.replace(/[\s€]/g, '').replace(',', '.') : ''
  const montant = s === '' ? NaN : Number(s)
  if (!Number.isFinite(montant) || montant < 0 || montant > 100_000) return { ok: false, erreur: 'Le montant doit être un nombre, par exemple 21,60.' }
  const cout_id = typeof x.cout_id === 'string' && /^[0-9a-f-]{36}$/i.test(x.cout_id) ? x.cout_id : null
  return { ok: true, piece: { libelle, jour, montant: r2(montant), cout_id } }
}

/** Tableau CSV lisible par Excel en français. Une cellule ne peut pas devenir une formule. */
export function csv(lignes: Array<Array<string | number>>): string {
  const cel = (v: string | number) => {
    const s = typeof v === 'number' ? v.toFixed(2).replace('.', ',') : /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return '\ufeff' + lignes.map(l => l.map(cel).join(';')).join('\r\n')
}
