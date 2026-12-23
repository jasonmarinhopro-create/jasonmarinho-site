// « Mes clients » des pros (23/12/2026) : histoire de chaque client, personnes à
// recontacter, liste collée. Calcul pur, testé dans carnet.test.ts.
import type { ProClient } from '@/components/pros/ClientsCrm'

export interface CarnetDoc {
  id: string; status: string; number: string | null; title: string | null; total_ttc: number
  client_id: string | null; client_email: string | null; client_name: string | null
  issue_date: string | null; valid_until: string | null; sent_at: string | null; accepted_at: string | null; refused_at: string | null; created_at: string
  public_token?: string | null
}
export interface CarnetDemande { id: string; created_at: string; contact_email: string | null; message: string | null }
export interface CarnetAvis { note: number; created_at: string; email: string | null }

export interface Evenement { cle: string; type: 'devis' | 'attente' | 'refus' | 'demande' | 'avis' | 'ajout'; date: string; titre: string; detail?: string; doc?: string }
export interface ClientSuivi extends ProClient { montant: number; histoire: Evenement[]; attente: { id: string; depuis: string } | null }

const mail = (x: string | null | undefined) => (x ?? '').trim().toLowerCase()
const nomNet = (x: string | null | undefined) => (x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
const jour = (iso: string) => Date.parse(`${iso.slice(0, 10)}T12:00:00Z`)
export const joursDepuis = (iso: string, today: string) => Math.round((jour(today) - jour(iso)) / 86_400_000)
const euros = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).replace(/[\u202f\u00a0]/g, ' ')} €`

/** Un devis est au client s'il lui est relié, sinon s'il porte le même e-mail (ou le même nom, sans aucun e-mail) */
function estALui(c: ProClient, d: CarnetDoc): boolean {
  if (d.client_id) return d.client_id === c.id
  if (mail(d.client_email)) return mail(d.client_email) === mail(c.email)
  return !mail(c.email) && !!nomNet(d.client_name) && nomNet(d.client_name) === nomNet(c.nom)
}

export function suivreClients(clients: ProClient[], docs: CarnetDoc[], demandes: CarnetDemande[], avis: CarnetAvis[], today: string): ClientSuivi[] {
  return clients.map(c => {
    const h: Evenement[] = []
    let montant = 0
    let attente: ClientSuivi['attente'] = null
    for (const d of docs) {
      if (d.status === 'brouillon' || !estALui(c, d)) continue
      const base = { doc: d.id, detail: d.title || (d.number ? `Devis ${d.number}` : undefined) }
      const envoi = d.sent_at ?? d.issue_date ?? d.created_at
      if (d.status === 'accepte') {
        montant += d.total_ttc
        h.push({ ...base, cle: `d${d.id}`, type: 'devis', date: d.accepted_at ?? envoi, titre: `Devis accepté, ${euros(d.total_ttc)}` })
      } else if (d.status === 'refuse') h.push({ ...base, cle: `d${d.id}`, type: 'refus', date: d.refused_at ?? envoi, titre: `Devis refusé, ${euros(d.total_ttc)}` })
      else {
        const expire = !!d.valid_until && d.valid_until < today
        h.push({ ...base, cle: `d${d.id}`, type: 'attente', date: envoi, titre: `${expire ? 'Devis expiré' : 'Devis envoyé'}, ${euros(d.total_ttc)}` })
        if (!expire && (!attente || envoi < attente.depuis)) attente = { id: d.id, depuis: envoi }
      }
    }
    const siennes = demandes.filter(x => x.id === c.source_contact_id || (!!mail(c.email) && mail(x.contact_email) === mail(c.email)))
    for (const x of siennes) {
      const m = (x.message ?? '').replace(/\s+/g, ' ').trim()
      h.push({ cle: `m${x.id}`, type: 'demande', date: x.created_at, titre: 'Demande reçue', detail: m ? `« ${m.length > 90 ? `${m.slice(0, 88).trimEnd()}…` : m} »` : undefined })
    }
    for (const a of avis) if (mail(a.email) && (mail(a.email) === mail(c.email) || siennes.some(x => mail(x.contact_email) === mail(a.email)))) h.push({ cle: `a${a.created_at}`, type: 'avis', date: a.created_at, titre: `Avis reçu, ${a.note} sur 5` })
    if (!siennes.length) h.push({ cle: 'ajout', type: 'ajout', date: c.created_at, titre: 'Ajouté à ton carnet' })
    h.sort((a, b) => b.date.localeCompare(a.date))
    return { ...c, montant, histoire: h, attente }
  })
}

export type Raison = 'devis' | 'prospect' | 'ancien'
export interface ARecontacter { id: string; raison: Raison; texte: string; doc?: string }

export const SEUILS = { devis: 7, prospect: 14, ancien: 180, silenceProspect: 30, silenceClient: 90 }

export function duree(j: number): string {
  if (j < 14) return `${j} jour${j > 1 ? 's' : ''}`
  if (j < 60) return `${Math.floor(j / 7)} semaines`
  if (j < 730) return `${Math.floor(j / 30.4)} mois`
  return `${Math.floor(j / 365)} ans`
}

/** Qui relancer, le plus pressé d'abord. Quelqu'un à qui on vient d'écrire n'y revient pas tout de suite. */
export function aRecontacter(clients: ClientSuivi[], today: string): ARecontacter[] {
  const out: Array<ARecontacter & { j: number }> = []
  for (const c of clients) {
    const silence = c.recontacte_at ? joursDepuis(c.recontacte_at, today) : Infinity
    if (c.attente) {
      const j = joursDepuis(c.attente.depuis, today)
      if (j >= SEUILS.devis && silence >= SEUILS.devis) out.push({ id: c.id, raison: 'devis', texte: `Devis sans réponse, ${duree(j)}`, doc: c.attente.id, j })
      continue
    }
    const dernier = c.histoire[0]?.date ?? c.created_at
    const j = joursDepuis(dernier, today)
    if (c.statut === 'prospect') {
      if (j >= SEUILS.prospect && silence >= SEUILS.silenceProspect) out.push({ id: c.id, raison: 'prospect', texte: `Prospect, il y a ${duree(j)}`, j })
    } else if (j >= SEUILS.ancien && silence >= SEUILS.silenceClient) out.push({ id: c.id, raison: 'ancien', texte: `Sans nouvelles depuis ${duree(j)}`, j })
  }
  const rang: Record<Raison, number> = { devis: 0, prospect: 1, ancien: 2 }
  return out.sort((a, b) => rang[a.raison] - rang[b.raison] || b.j - a.j).map(({ j: _j, ...x }) => x)
}

/** Message du pro à l'hôte : vouvoiement, à ajuster avant l'envoi */
export function messageClient(raison: Raison | null, c: Pick<ProClient, 'logement'>, metier: 'photographe' | 'menage' | 'depannage', signature: string, devis?: { lien?: string; montant?: number; envoye?: string | null }): string {
  const pour = c.logement ? ` pour «\u00a0${c.logement}\u00a0»` : ''
  // « mon devis du 11 décembre (450 €) »
  const quel = [devis?.envoye ? ` du ${new Date(devis.envoye.length === 10 ? `${devis.envoye}T12:00:00Z` : devis.envoye).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}` : '', devis?.montant ? ` (${euros(devis.montant)})` : ''].join('')
  const service = { photographe: 'de nouvelles photos', menage: 'd’un coup de main pour le ménage', depannage: 'd’une intervention' }[metier]
  const corps = raison === 'devis' ? `avez-vous pu regarder mon devis${quel}${pour} ? Je reste disponible si vous avez une question ou un changement à faire.${devis?.lien ? `\n\nLe devis est ici : ${devis.lien}` : ''}`
    : raison === 'prospect' ? `votre projet${pour} est-il toujours d’actualité ? Je peux vous faire un devis rapidement.`
    : raison === 'ancien' ? `j’espère que tout va bien${pour}. Si vous avez besoin ${service} dans les prochaines semaines, ce sera avec plaisir.`
    : ''
  return `Bonjour,\n\n${corps ? `${corps.charAt(0).toUpperCase()}${corps.slice(1)}` : ''}\n\n${signature}`.trim()
}

/** Première réponse du pro à une demande reçue : à ajuster avant l'envoi */
export const messageReponse = (signature: string) =>
  `Bonjour,\n\nMerci pour votre message. Quelles dates vous arrangeraient ?\n\nDonnez-moi aussi l’adresse et la surface du logement : je vous prépare un devis.\n\n${signature}`.trim()

/** Numéro pour un lien WhatsApp (chiffres, indicatif compris), ou null */
export function numeroWhatsapp(tel: string | null): string | null {
  let n = (tel ?? '').replace(/\(0\)/g, '').replace(/[^\d+]/g, '')
  if (n.startsWith('+')) n = n.slice(1)
  else if (n.startsWith('00')) n = n.slice(2)
  else if (/^0[1-9]\d{8}$/.test(n)) n = `33${n.slice(1)}`
  else return null
  return /^\d{9,15}$/.test(n) ? n : null
}

export interface LigneCollee { nom: string; email: string; telephone: string; ville: string; logement: string; doublon: boolean }

const MAX_LIGNES = 200
const EMAIL = /[^\s,;<>()"]+@[^\s,;<>()"]+\.[a-z]{2,}/i
const TEL = /(?:\+|00)?\d[\d\s.\-()]{7,}\d/

/** Une ligne par client, dans n'importe quel ordre pour l'e-mail et le téléphone, puis nom, ville, logement */
export function lireListe(texte: string, deja: Array<Pick<ProClient, 'nom' | 'email' | 'telephone'>> = []): LigneCollee[] {
  const chiffres = (t: string | null | undefined) => (t ?? '').replace(/\D/g, '').slice(-9)
  const cles = (x: { nom: string; email?: string | null; telephone?: string | null }) => [mail(x.email) && `e${mail(x.email)}`, chiffres(x.telephone) && `t${chiffres(x.telephone)}`, !mail(x.email) && !chiffres(x.telephone) && nomNet(x.nom) && `n${nomNet(x.nom)}`].filter(Boolean) as string[]
  const vus = new Set(deja.flatMap(cles))
  const out: LigneCollee[] = []
  for (const brute of texte.split(/\r?\n/)) {
    let l = brute.replace(/^[\s•*\-–]+/, '').trim()
    if (!l) continue
    const email = l.match(EMAIL)?.[0] ?? ''
    l = l.replace(email, ' ')
    const telephone = (l.match(TEL)?.[0] ?? '').trim()
    l = l.replace(telephone, ' ').replace(/[<>"]/g, ' ')
    const bouts = l.split(/[,;\t|]/).map(x => x.replace(/\s+/g, ' ').replace(/^[\s:\-–]+|[\s:\-–]+$/g, '').trim()).filter(Boolean)
    // Ligne de titres d'un tableur
    if (!email && !telephone && /^(nom|pr[ée]nom|name|client)s?$/i.test(bouts[0] ?? '')) continue
    const nom = bouts[0] ?? (email ? email.split('@')[0] : telephone)
    if (!nom) continue
    const x = { nom: nom.slice(0, 120), email, telephone: telephone.slice(0, 40), ville: (bouts[1] ?? '').slice(0, 100), logement: bouts.slice(2).join(', ').slice(0, 200) }
    const k = cles(x)
    out.push({ ...x, doublon: k.some(i => vus.has(i)) })
    k.forEach(i => vus.add(i))
    if (out.length >= MAX_LIGNES) break
  }
  return out
}
