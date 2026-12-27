// Factures de la page Ventes : lecture du PDF, conversion en euros, rangement,
// et relève automatique dans le Gmail de Jason (27/12/2026, à sa demande).
// SERVER ONLY. Gmail : lecture seule, seulement les e-mails de facture des
// fournisseurs de ses outils (estMailFacture). Rien n'est envoyé ni modifié.
import 'server-only'
import { randomUUID } from 'crypto'
import PostalMime from 'postal-mime'
import { getServiceClient } from '@/lib/supabase/service'
import { clientGmail, gmailBranche } from '@/lib/mail/gmail'
import { choisirPdf, estDouble, estMailFacture, lireFacture, motsOutils, rechercheGmail } from './compta'
import { convertir } from './change'

export const BUCKET = 'admin-factures'
export const CHEMIN = /^[0-9a-f-]{36}\.(jpg|png|webp|heic|pdf)$/
const MAX = 6 * 1024 * 1024

/** Le texte d'un PDF, vide si c'est une photo ou s'il ne se lit pas */
async function texteDe(chemin: string): Promise<string> {
  if (!chemin.endsWith('.pdf')) return ''
  try {
    const { data } = await getServiceClient().storage.from(BUCKET).download(chemin)
    if (!data) return ''
    const { extractText } = await import('unpdf')
    return (await extractText(new Uint8Array(await data.arrayBuffer()), { mergePages: true })).text.slice(0, 60_000)
  } catch { return '' }
}

async function lire(chemin: string, couts: Array<{ id: string; nom: string }>) {
  const lu = lireFacture(await texteDe(chemin), couts)
  if (lu.montant === null && lu.montant_devise !== null && lu.devise && lu.jour) lu.montant = await convertir(lu.montant_devise, lu.devise, lu.jour)
  return lu
}

const nombre = (v: unknown) => v === null || v === undefined ? null : Number(v)
type Etat = 'rangee' | 'a_completer' | 'double'

/** Range un fichier déjà dans le stockage. Lève si la base refuse (le fichier est alors retiré). */
export async function rangerFichier(chemin: string, origine: 'mail' | null = null): Promise<Etat> {
  const db = getServiceClient()
  const retirer = () => db.storage.from(BUCKET).remove([chemin])
  const { data: couts } = await db.from('admin_couts').select('id, nom').limit(100)
  const lu = await lire(chemin, couts ?? [])
  if (lu.libelle && lu.jour) {
    const { data } = await db.from('admin_pieces').select('montant, devise, montant_devise').eq('sens', 'depense').eq('libelle', lu.libelle).eq('jour', lu.jour).limit(20)
    if (estDouble((data ?? []).map(d => ({ montant: nombre(d.montant), devise: d.devise, montant_devise: nombre(d.montant_devise) })), lu)) { await retirer(); return 'double' }
  }
  const { error } = await db.from('admin_pieces').insert({ ...lu, sens: 'depense', chemin, origine })
  if (error) { await retirer(); throw new Error('rangement refusé') }
  return lu.libelle && lu.jour && lu.montant !== null ? 'rangee' : 'a_completer'
}

/** Factures déjà rangées sans montant : relues et converties. Un montant saisi par Jason n'est jamais touché. */
async function completer(): Promise<number> {
  const db = getServiceClient()
  const [{ data }, { data: couts }] = await Promise.all([
    db.from('admin_pieces').select('id, chemin, jour').eq('sens', 'depense').is('montant', null).like('chemin', '%.pdf').order('created_at', { ascending: false }).limit(10),
    db.from('admin_couts').select('id, nom').limit(100),
  ])
  let n = 0
  for (const p of data ?? []) {
    const lu = await lire(p.chemin as string, couts ?? [])
    if (lu.montant === null) continue
    const { error } = await db.from('admin_pieces').update({ montant: lu.montant, devise: lu.devise, montant_devise: lu.montant_devise }).eq('id', p.id).is('montant', null)
    if (!error) n++
  }
  return n
}

let enCours = false
/** Au plus une fois par heure depuis la tâche automatique ; tout de suite avec `force`. Null : rien à faire cette fois. */
export async function releverFactures(force = false): Promise<{ ajoutees: number; completees: number } | null> {
  if (enCours || !gmailBranche()) return null
  enCours = true
  const db = getServiceClient()
  try {
    const { data: etat, error } = await db.from('admin_mail_etat').select('factures_ok_at').eq('id', 1).maybeSingle()
    if (error) return null // migration 251 pas encore passée
    if (!force && etat?.factures_ok_at && Date.now() - Date.parse(etat.factures_ok_at) < 55 * 60_000) return null
    try {
      const completees = await completer()
      const ajoutees = await relever()
      await db.from('admin_mail_etat').update({ factures_ok_at: new Date().toISOString(), factures_erreur: null }).eq('id', 1)
      return { ajoutees, completees }
    } catch (e) {
      const refus = !!(e as { authenticationFailed?: boolean }).authenticationFailed
      await db.from('admin_mail_etat').update({ factures_erreur: refus ? 'Google refuse la connexion à ta boîte mail' : 'Ta boîte mail n’a pas répondu au dernier essai' }).eq('id', 1)
      console.error('[factures] relève impossible', refus ? 'refus' : e instanceof Error ? e.name : '')
      throw e
    }
  } finally { enCours = false }
}

async function relever(): Promise<number> {
  const db = getServiceClient()
  const { data: couts, error } = await db.from('admin_couts').select('nom').limit(100)
  if (error) throw new Error('outils illisibles')
  const mots = motsOutils(couts)
  const g = clientGmail()
  let ajoutees = 0
  try {
    await g.connect()
    const dossiers = await g.list()
    const lock = await g.getMailboxLock(dossiers.find(f => f.specialUse === '\\All')?.path ?? 'INBOX', { readOnly: true })
    try {
      const uids = await g.search({ gmraw: rechercheGmail(mots) }, { uid: true })
      if (!Array.isArray(uids) || !uids.length) return 0
      const trouves: Array<{ uid: number; id: string }> = []
      for await (const m of g.fetch(uids, { uid: true, envelope: true }, { uid: true })) {
        const de = m.envelope?.from?.[0], id = m.envelope?.messageId
        if (id && estMailFacture({ adresse: de?.address ?? '', nom: de?.name ?? '', objet: m.envelope?.subject ?? '' }, mots)) trouves.push({ uid: m.uid, id: id.slice(0, 500) })
      }
      if (!trouves.length) return 0
      const { data: vus, error: e2 } = await db.from('admin_factures_mails').select('message_id').in('message_id', trouves.map(t => t.id))
      if (e2) throw new Error('suivi des factures illisible')
      const deja = new Set((vus ?? []).map(v => v.message_id as string))
      for (const t of trouves.filter(x => !deja.has(x.id)).slice(0, 15)) {
        const m = await g.fetchOne(String(t.uid), { source: true }, { uid: true })
        if (!m || !m.source) continue
        const pdf = choisirPdf((await PostalMime.parse(m.source, { attachmentEncoding: 'arraybuffer' })).attachments)
        const octets = pdf ? new Uint8Array(pdf.content as ArrayBuffer) : null
        if (octets && octets.length <= MAX) {
          const chemin = `${randomUUID()}.pdf`
          const { error: e3 } = await db.storage.from(BUCKET).upload(chemin, octets, { contentType: 'application/pdf' })
          if (e3) throw new Error('stockage refusé')
          if (await rangerFichier(chemin, 'mail') !== 'double') ajoutees++
        }
        // Noté seulement une fois rangé : une panne sera retentée
        const { error: e4 } = await db.from('admin_factures_mails').upsert({ message_id: t.id })
        if (e4) throw new Error('suivi des factures non écrit')
      }
      return ajoutees
    } finally { lock.release() }
  } finally { await g.logout().catch(() => g.close()) }
}
