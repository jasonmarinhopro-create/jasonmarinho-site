// Vue admin de l'espace d'un pro (22/12/2026, Jason : « voir comme si j'étais à
// leur place »). La politique de confidentialité promet que les demandes et le
// carnet d'un pro ne sont pas lus : ces colonnes sont les SEULES demandées à la
// base, le reste est remplacé ici. Ne jamais ajouter une colonne qui contient un
// nom, une coordonnée, un message, une note ou un texte libre (test à côté).
import type { ProContact } from '@/components/pros/DemandesRecues'
import type { ProClient } from '@/components/pros/ClientsCrm'

export const COLONNES_CONTACTS = 'id, status, created_at'
export const COLONNES_CLIENTS = 'id, statut, created_at'
export const COLONNES_DOCS = 'id, kind, number, status, issue_date, valid_until, vat_mode, vat_rate, total_ht, total_tva, total_ttc, sent_at, accepted_at, refused_at, created_at, updated_at'

/** Ménages notés à la main : ni logement, ni client, ni adresse */
export const COLONNES_MANUELS = 'id, date, heure, hebdo, fin, faits, exclus'

/** « Hôte 3 » : le plus ancien porte le numéro 1, le numéro ne bouge plus ensuite */
function numeroter<T extends { id: string; created_at: string }>(rows: T[]): Map<string, number> {
  const tri = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
  return new Map(tri.map((r, i) => [r.id, i + 1]))
}

export function masquerContacts(rows: Array<{ id: string; status: string; created_at: string; verrouillee?: boolean | null }>): ProContact[] {
  const n = numeroter(rows)
  return rows.map(r => ({
    id: r.id, status: r.status, created_at: r.created_at,
    contact_name: `Hôte ${n.get(r.id)}`, contact_email: 'Coordonnées masquées', contact_phone: null,
    message: r.verrouillee ? 'Demande réservée à l’abonnement : le pro n’en voit pas les coordonnées.' : 'Message masqué : seul le pro peut le lire.', pro_notes: null,
    verrouillee: !!r.verrouillee, apercu: null, deblocable: false,
  }))
}

export function masquerClients(rows: Array<{ id: string; statut: string; created_at: string }>): ProClient[] {
  const n = numeroter(rows)
  return rows.map(r => ({
    id: r.id, statut: r.statut, created_at: r.created_at,
    nom: `Client ${n.get(r.id)}`, email: null, telephone: null, ville: null, logement: null, notes: null,
  }))
}

export function masquerDocs(rows: Array<Record<string, unknown> & { id: string; created_at: string }>): Array<Record<string, unknown>> {
  const n = numeroter(rows)
  return rows.map(r => {
    const garde = Object.fromEntries(COLONNES_DOCS.split(', ').map(c => [c, r[c] ?? null]))
    return {
      ...garde, client_name: `Client ${n.get(r.id)}`, client_id: null, client_email: null, client_address: null,
      client_is_pro: false, client_siren: null, title: null, service_date: null, lines: [], notes: null,
      seller: null, public_token: '', accepted_name: null,
    }
  })
}

/** Ménages : ni nom d'hôte, ni nom de logement, ni adresse, ni identifiant d'hôte */
export function masquerMenages<T extends { id: string; client: string; logement: string; adresse: string | null }>(parHote: T[][]): T[] {
  return parHote.flatMap((slots, h) => {
    const noms = [...new Set(slots.map(s => s.logement))].sort()
    return slots.map((s, i) => ({ ...s, id: `h${h + 1}-${i}`, client: `Hôte ${h + 1}`, logement: `Logement ${h + 1}${String.fromCharCode(65 + (noms.indexOf(s.logement) % 26))}`, adresse: null }))
  })
}
