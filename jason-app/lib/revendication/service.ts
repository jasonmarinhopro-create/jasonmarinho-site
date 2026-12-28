// Fiches non revendiquées (14/12/2026, accord de Jason) : import, retrait,
// revendication, inscription dans la séquence d'e-mails, état.
// Cadre : docs/claude/fiches-non-revendiquees.md. Réponses en nombres
// seulement (journaux des workflows publics) : jamais de nom ni d'adresse.
import 'server-only'
import { allRows } from '@/lib/supabase/all-rows'
import type { SupabaseClient } from '@supabase/supabase-js'
import { activiteCoherente, interrogerSirene } from '@/lib/pros/identite'
import { findSiretOnSite } from '@/lib/outreach/sources'
import { enroll, stopEnrollments, suppress } from '@/lib/outreach/service'
import { slugifyCity } from '@/lib/visibility/city-page'
import { slugFiche } from './ville'
import type { ProKind } from '@/lib/pros/metiers'
import { contactEligible, lireIdentifiant, METIER_AUDIENCE, nomAffiche, sequenceDuTest, versionDe, type StatutFiche, type VersionEmail } from './rules'

type Db = SupabaseClient<any, 'public', any>

export interface FicheNonRevendiquee {
  id: string
  metier: ProKind
  nom: string
  ville: string
  ville_slug: string
  site_web: string | null
  statut: StatutFiche
  public_id: string
  claim_token: string
  outreach_contact_id: string | null
  collecte_at: string
  source_detail: string | null
  siret: string
  retrait_origine: string | null
  expire_le: string | null
}

const COLS = 'id, metier, nom, ville, ville_slug, site_web, statut, public_id, claim_token, outreach_contact_id, collecte_at, source_detail, siret, retrait_origine, expire_le'
const pause = (ms: number) => new Promise(r => setTimeout(r, ms))

// ─── Lecture ────────────────────────────────────────────────────────────────

export async function chercherFiche(db: Db, raw: string): Promise<{ fiche: FicheNonRevendiquee; parJeton: boolean } | null> {
  const id = lireIdentifiant(raw)
  if (!id) return null
  const { data } = await db.from('pros_non_revendiques').select(COLS)
    .eq(id.kind === 'jeton' ? 'claim_token' : 'public_id', id.value).maybeSingle()
  return data ? { fiche: data as FicheNonRevendiquee, parJeton: id.kind === 'jeton' } : null
}

/** Adresse du pro, pour préremplir son inscription : seulement quand il vient de l'e-mail (jeton) */
export async function emailDuContact(db: Db, contactId: string | null): Promise<string | null> {
  if (!contactId) return null
  const { data } = await db.from('outreach_contacts').select('email').eq('id', contactId).maybeSingle()
  return (data?.email as string | undefined) ?? null
}

/** Tous les identifiants encore visibles (annuaires et pages de ville : masquage immédiat d'une fiche retirée) */
export async function tousIdsVisibles(db: Db): Promise<string[]> {
  const { data, error } = await db.from('pros_non_revendiques').select('public_id').eq('statut', 'visible')
    .or(`expire_le.is.null,expire_le.gt.${new Date().toISOString()}`).limit(5000)
  if (error) throw new Error(error.message)
  return (data ?? []).map(r => r.public_id as string)
}

/** Identifiants encore visibles d'une ville (lu par les pages de ville pour masquer tout de suite une fiche retirée) */
export async function idsVisibles(db: Db, villeSlug: string): Promise<string[]> {
  const { data, error } = await db.from('pros_non_revendiques').select('public_id').eq('ville_slug', villeSlug).eq('statut', 'visible')
    .or(`expire_le.is.null,expire_le.gt.${new Date().toISOString()}`).limit(500)
  if (error) throw new Error(error.message)
  return (data ?? []).map(r => r.public_id as string)
}

// ─── Retrait (droit d'opposition) ───────────────────────────────────────────

/**
 * Retrait immédiat, sans justification. Depuis le lien de l'e-mail
 * (`email`), c'est le pro : opposition à tout e-mail de prospection, gardée
 * pour toujours. Depuis la page (`page`) : fiche retirée, relances de la
 * fiche arrêtées. Dans les deux cas, le SIREN n'est plus jamais réimporté.
 */
export async function retirerFiche(db: Db, ficheId: string, origine: 'email' | 'page' | 'admin'): Promise<boolean> {
  const { data: f } = await db.from('pros_non_revendiques').select('id, siret, statut, outreach_contact_id').eq('id', ficheId).maybeSingle()
  if (!f) return false
  if (f.statut === 'visible') {
    const { error } = await db.from('pros_non_revendiques')
      .update({ statut: 'retire', retire_at: new Date().toISOString(), retrait_origine: origine, updated_at: new Date().toISOString() })
      .eq('id', f.id).eq('statut', 'visible')
    if (error) throw new Error(error.message)
  }
  await db.from('pros_non_revendiques_retraits').upsert({ siren: String(f.siret).slice(0, 9) }, { onConflict: 'siren', ignoreDuplicates: true })
  if (f.outreach_contact_id) {
    if (origine === 'email') {
      const { data: c } = await db.from('outreach_contacts').select('email').eq('id', f.outreach_contact_id).maybeSingle()
      if (c?.email) await suppress(db, c.email, 'desinscrit')
    } else {
      await stopEnrollments(db, [f.outreach_contact_id], 'fiche_retiree')
    }
  }
  return true
}

// ─── Import d'une ville ─────────────────────────────────────────────────────

export interface BilanImport {
  ville: string
  contacts: number
  deja_en_fiche: number
  a_traiter: number
  traites: number
  reste: number
  sans_siret: number
  ferme: number
  diffusion_partielle: number
  activite_autre: number
  insee_indisponible: number
  deja_retire_ou_inscrit: number
  ajoutes: number
}

/**
 * Pros d'une ville déjà trouvés par la prospection (site et e-mail publiés
 * par le pro). Une fiche n'est créée que si le site du pro publie un SIRET
 * actif, en diffusion complète à l'INSEE, d'une activité cohérente avec le
 * métier, jamais retiré, et sans compte pro existant. `limite` contacts par
 * appel (le workflow rappelle tant que `reste` > 0). `essai` : rien n'est écrit.
 */
export async function importerVille(db: Db, villeNom: string, opts: { limite?: number; essai?: boolean } = {}): Promise<BilanImport> {
  const villeSlug = slugFiche(villeNom)
  const apiKey = process.env.INSEE_API_KEY
  if (!apiKey) throw new Error('INSEE_API_KEY absente : import impossible')
  const b: BilanImport = { ville: villeSlug, contacts: 0, deja_en_fiche: 0, a_traiter: 0, traites: 0, reste: 0, sans_siret: 0, ferme: 0, diffusion_partielle: 0, activite_autre: 0, insee_indisponible: 0, deja_retire_ou_inscrit: 0, ajoutes: 0 }

  const { data: contacts, error } = await db.from('outreach_contacts')
    .select('id, audience, email, email_norm, nom, entreprise, ville, site_web, stage')
    .in('audience', Object.keys(METIER_AUDIENCE)).ilike('ville', villeNom.replace(/[%_\\,]/g, '\\$&'))
    .not('site_web', 'is', null).not('email', 'is', null).limit(1000)
  if (error) throw new Error(error.message)
  const dansVille = (contacts ?? []).filter(c => slugifyCity(c.ville ?? '') === slugifyCity(villeNom))
  b.contacts = dansVille.length

  const emails = dansVille.map(c => c.email_norm).filter(Boolean) as string[]
  const { data: supp } = emails.length ? await db.from('outreach_suppressions').select('email_norm').in('email_norm', emails) : { data: [] }
  const bloques = new Set((supp ?? []).map(s => s.email_norm))
  const { data: existantes, error: e2 } = await db.from('pros_non_revendiques').select('outreach_contact_id').in('outreach_contact_id', dansVille.map(c => c.id))
  if (e2) throw new Error(e2.message)
  const dejaFiche = new Set((existantes ?? []).map(r => r.outreach_contact_id))
  b.deja_en_fiche = dejaFiche.size

  const file = dansVille.filter(c => !dejaFiche.has(c.id) && contactEligible(c, bloques.has(c.email_norm)))
  b.a_traiter = file.length
  const lot = file.slice(0, Math.max(1, Math.min(opts.limite ?? 8, 20)))
  b.reste = file.length - lot.length

  // Pro écarté : noté une fois pour toutes (ligne jamais affichée), sinon il
  // reviendrait en tête de file à chaque appel. INSEE indisponible compris :
  // relancer à la main en supprimant ces lignes si besoin (retrait_origine).
  const ecarter = async (c: { id: string; site_web: string | null }, metier: ProKind, nom: string, motif: string) => {
    if (opts.essai) return
    await db.from('pros_non_revendiques').insert({ metier, nom, ville: villeNom, ville_slug: villeSlug, siret: `x${c.id.replace(/-/g, '').slice(0, 13)}`, site_web: c.site_web, outreach_contact_id: c.id, statut: 'retire', retrait_origine: `ecarte_${motif}`, source_detail: `Écarté : ${motif}` })
  }

  for (const c of lot) {
    b.traites++
    const metier = METIER_AUDIENCE[c.audience]
    const nom = nomAffiche(c.entreprise, c.nom)
    if (!nom) { b.sans_siret++; await ecarter(c, metier, '?', 'sans_nom'); continue }
    const { sirets } = await findSiretOnSite(c.site_web!)
    if (!sirets.length) {
      b.sans_siret++
      await ecarter(c, metier, nom, 'sans_siret')
      continue
    }
    let ajoute = false
    let motif: keyof BilanImport = 'sans_siret'
    for (const siret of sirets) {
      const siren = siret.slice(0, 9)
      const [{ data: retrait }, { data: compte }, { data: memeSiret }] = await Promise.all([
        db.from('pros_non_revendiques_retraits').select('siren').eq('siren', siren).maybeSingle(),
        db.from('pro_identifiants').select('valeur').eq('type', 'siret').eq('valeur', siret).maybeSingle(),
        db.from('pros_non_revendiques').select('id').eq('metier', metier).eq('siret', siret).maybeSingle(),
      ])
      if (retrait || compte || memeSiret) { motif = 'deja_retire_ou_inscrit'; continue }
      await pause(2100) // API Sirene : 30 requêtes par minute (44 refus à Paris le 14/12 avec 400 ms)
      const r = await interrogerSirene(siret, apiKey)
      if (r.statut === 'non_diffusible') { motif = 'diffusion_partielle'; continue }
      if (r.statut !== 'ok') { motif = r.statut === 'introuvable' ? 'ferme' : 'insee_indisponible'; continue }
      if (!r.infos.actif) { motif = 'ferme'; continue }
      if (r.infos.diffusionPartielle) { motif = 'diffusion_partielle'; continue }
      if (activiteCoherente(metier, r.infos.naf) === false) { motif = 'activite_autre'; continue }
      if (!opts.essai) {
        const { error: e3 } = await db.from('pros_non_revendiques').insert({
          metier, nom, ville: villeNom, ville_slug: villeSlug, siret, site_web: c.site_web, outreach_contact_id: c.id,
          source: 'site_sirene', source_detail: 'Site du professionnel et répertoire SIRENE (INSEE)',
        })
        if (e3) { motif = 'deja_retire_ou_inscrit'; continue }
      }
      ajoute = true
      break
    }
    if (ajoute) b.ajoutes++
    else { (b[motif] as number)++; await ecarter(c, metier, nom, motif) }
  }
  return b
}

// ─── E-mails ────────────────────────────────────────────────────────────────

/**
 * Inscrit les pros des fiches visibles dans la séquence « revendication » de
 * leur audience. N'envoie rien : seules les séquences actives partent, et
 * elles sont installées en pause (Jason les active après avoir relu l'e-mail).
 * Jamais un contact qui a déjà un parcours en cours ou qui a reçu un e-mail
 * dans les 21 derniers jours.
 */
export async function preparerEnvois(db: Db, opts: { villes?: string[] } = {}): Promise<{ fiches: number; inscrits: number; ecartes_recents: number; sequences_absentes: number }> {
  let q = db.from('pros_non_revendiques').select('outreach_contact_id, ville_slug').eq('statut', 'visible').not('outreach_contact_id', 'is', null)
  if (opts.villes?.length) q = q.in('ville_slug', opts.villes.map(slugFiche))
  const { data: fiches, error } = await q
  if (error) throw new Error(error.message)
  const ids = (fiches ?? []).map(f => f.outreach_contact_id as string)
  const out = { fiches: ids.length, inscrits: 0, ecartes_recents: 0, sequences_absentes: 0 }
  if (!ids.length) return out
  const [{ data: contacts }, { data: actifs }, { data: seqs }] = await Promise.all([
    db.from('outreach_contacts').select('id, audience, last_contacted_at').in('id', ids).order('id'),
    db.from('outreach_enrollments').select('contact_id').in('contact_id', ids).eq('status', 'en_cours'),
    db.from('outreach_sequences').select('id, playbook_key').like('playbook_key', 'revendication_%'),
  ])
  const enCours = new Set((actifs ?? []).map(a => a.contact_id))
  const seqParCle = new Map((seqs ?? []).map(s => [s.playbook_key as string, s.id as string]))
  const limite = Date.now() - 21 * 86_400_000
  const parSeq = new Map<string, string[]>()
  const rang = new Map<string, number>()
  for (const c of contacts ?? []) {
    if (enCours.has(c.id) || (c.last_contacted_at && new Date(c.last_contacted_at).getTime() > limite)) { out.ecartes_recents++; continue }
    const n = rang.get(c.audience) ?? 0
    const seq = seqParCle.get(sequenceDuTest(c.audience, n))
    if (!seq) { out.sequences_absentes++; continue }
    rang.set(c.audience, n + 1)
    parSeq.set(seq, [...(parSeq.get(seq) ?? []), c.id])
  }
  for (const [seq, cids] of Array.from(parSeq)) out.inscrits += await enroll(db, seq, cids)
  return out
}

// ─── État (admin et workflow) ───────────────────────────────────────────────

export interface EtatRevendication {
  migration: boolean
  visibles: number
  revendiquees: number
  retirees: number
  sans_siret: number
  par_ville: Array<{ ville: string; visibles: number }>
  sequences: Array<{ cle: string; active: boolean; envoyes: number; en_cours: number }>
}

export async function etatRevendication(db: Db): Promise<EtatRevendication> {
  const { data, error } = await db.from('pros_non_revendiques').select('ville_slug, statut, retrait_origine').limit(5000)
  if (error) return { migration: false, visibles: 0, revendiquees: 0, retirees: 0, sans_siret: 0, par_ville: [], sequences: [] }
  const rows = data ?? []
  const parVille = new Map<string, number>()
  for (const r of rows) if (r.statut === 'visible') parVille.set(r.ville_slug, (parVille.get(r.ville_slug) ?? 0) + 1)
  const { data: seqs } = await db.from('outreach_sequences').select('id, playbook_key, enabled').like('playbook_key', 'revendication_%')
  const sequences = await Promise.all((seqs ?? []).map(async s => {
    const [{ count: envoyes }, { count: enCours }] = await Promise.all([
      db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('sequence_id', s.id).eq('status', 'envoye'),
      db.from('outreach_enrollments').select('id', { count: 'exact', head: true }).eq('sequence_id', s.id).eq('status', 'en_cours'),
    ])
    return { cle: s.playbook_key as string, active: !!s.enabled, envoyes: envoyes ?? 0, en_cours: enCours ?? 0 }
  }))
  return {
    migration: true,
    visibles: rows.filter(r => r.statut === 'visible').length,
    revendiquees: rows.filter(r => r.statut === 'revendique').length,
    retirees: rows.filter(r => r.statut === 'retire' && !String(r.retrait_origine ?? '').startsWith('ecarte_') && r.retrait_origine !== 'sans_siret').length,
    sans_siret: rows.filter(r => String(r.retrait_origine ?? '').startsWith('ecarte_') || r.retrait_origine === 'sans_siret').length,
    par_ville: Array.from(parVille, ([ville, visibles]) => ({ ville, visibles })).sort((a, b) => b.visibles - a.visibles),
    sequences,
  }
}

// ─── Onglet « Fiches » de l'admin (15/12/2026, Jason : « bien séparer les deux
// pour avoir un aperçu de ce qui se passe ») ─────────────────────────────────

export interface FicheAdminRow {
  id: string
  nom: string
  metier: ProKind
  ville: string
  statut: StatutFiche
  origine: string | null
  collecte_at: string
  expire_le: string | null
  email1_at: string | null
  relance_at: string | null
  stage: string | null
  /** Page « C'est vous ? » (/fiche-pro/<public_id>) */
  public_id: string | null
  site_web: string | null
  contact_id: string | null
}

export interface FichesAdmin {
  migration: boolean
  /** E-mails partis aujourd'hui (heure de Paris), fiches et prospection séparées */
  aujourdhui: { fiches: number; prospection: number; plafond: number }
  /** E-mails dus aujourd'hui ou en retard, pas encore partis */
  attente: { fiches: number; prospection: number }
  compteurs: { visibles: number; revendiquees: number; retirees_par_le_pro: number; retirees_auto: number; ecartees: number }
  sequences: Array<{ cle: string; active: boolean }>
  /** Test des e-mails : pros contactés et fiches revendiquées, par version */
  versions: Array<{ version: VersionEmail; contactes: number; revendiquees: number }>
  fiches: FicheAdminRow[]
}

export async function fichesAdmin(db: Db, opts: { today: string; dayStart: string; plafond: number }): Promise<FichesAdmin> {
  const vide: FichesAdmin = { migration: false, aujourdhui: { fiches: 0, prospection: 0, plafond: opts.plafond }, attente: { fiches: 0, prospection: 0 }, compteurs: { visibles: 0, revendiquees: 0, retirees_par_le_pro: 0, retirees_auto: 0, ecartees: 0 }, sequences: [], versions: [], fiches: [] }
  const { rows, error } = await allRows<Record<string, unknown>>((from, to) => db.from('pros_non_revendiques')
    .select('id, nom, metier, ville, statut, retrait_origine, collecte_at, expire_le, outreach_contact_id, public_id, site_web').order('collecte_at', { ascending: false }).order('id').range(from, to), 20_000)
  if (error) return vide
  const ecarte = (o: unknown) => typeof o === 'string' && (o.startsWith('ecarte_') || o === 'sans_siret')
  const utiles = rows.filter(r => !ecarte(r.retrait_origine))

  const { data: seqs } = await db.from('outreach_sequences').select('id, playbook_key, enabled')
  const revIds = (seqs ?? []).filter(x => String(x.playbook_key ?? '').startsWith('revendication_')).map(x => x.id as string)
  const autresActives = (seqs ?? []).filter(x => x.enabled && !revIds.includes(x.id as string)).map(x => x.id as string)
  const revActives = (seqs ?? []).filter(x => x.enabled && revIds.includes(x.id as string)).map(x => x.id as string)

  const compte = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0
  const [envRev, envTout, dusRev, dusAutres] = await Promise.all([
    revIds.length ? compte(db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye').gte('sent_at', opts.dayStart).in('sequence_id', revIds)) : 0,
    compte(db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye').gte('sent_at', opts.dayStart)),
    revActives.length ? compte(db.from('outreach_enrollments').select('id', { count: 'exact', head: true }).eq('status', 'en_cours').lte('next_send_on', opts.today).in('sequence_id', revActives)) : 0,
    autresActives.length ? compte(db.from('outreach_enrollments').select('id', { count: 'exact', head: true }).eq('status', 'en_cours').lte('next_send_on', opts.today).in('sequence_id', autresActives)) : 0,
  ])

  // Dates des e-mails de chaque fiche (1er e-mail et relance)
  const contactIds = utiles.map(r => r.outreach_contact_id).filter(Boolean) as string[]
  const versionSeq = new Map((seqs ?? []).filter(x => revIds.includes(x.id as string)).map(x => [x.id as string, versionDe(x.playbook_key as string)]))
  const versionContact = new Map<string, VersionEmail>()
  const envois = new Map<string, { e1: string | null; e2: string | null }>()
  for (let i = 0; i < contactIds.length && revIds.length; i += 200) {
    const { data } = await db.from('outreach_sends').select('contact_id, sequence_id, step_position, sent_at').eq('status', 'envoye').in('sequence_id', revIds).in('contact_id', contactIds.slice(i, i + 200))
    for (const s of data ?? []) {
      const cur = envois.get(s.contact_id as string) ?? { e1: null, e2: null }
      if (s.step_position === 0) { cur.e1 = s.sent_at as string; versionContact.set(s.contact_id as string, versionSeq.get(s.sequence_id as string) ?? 'avant') } else cur.e2 = s.sent_at as string
      envois.set(s.contact_id as string, cur)
    }
  }
  const stages = new Map<string, string>()
  for (let i = 0; i < contactIds.length; i += 200) {
    const { data } = await db.from('outreach_contacts').select('id, stage').in('id', contactIds.slice(i, i + 200))
    for (const c of data ?? []) stages.set(c.id as string, c.stage as string)
  }

  return {
    migration: true,
    aujourdhui: { fiches: envRev, prospection: envTout - envRev, plafond: opts.plafond },
    attente: { fiches: dusRev, prospection: dusAutres },
    compteurs: {
      visibles: utiles.filter(r => r.statut === 'visible').length,
      revendiquees: utiles.filter(r => r.statut === 'revendique').length,
      retirees_par_le_pro: utiles.filter(r => r.statut === 'retire' && r.retrait_origine !== 'expire').length,
      retirees_auto: utiles.filter(r => r.statut === 'retire' && r.retrait_origine === 'expire').length,
      ecartees: rows.length - utiles.length,
    },
    sequences: (seqs ?? []).filter(x => revIds.includes(x.id as string)).map(x => ({ cle: x.playbook_key as string, active: !!x.enabled })),
    versions: (['avant', 'a', 'b'] as const).map(version => {
      const siennes = utiles.filter(r => versionContact.get(r.outreach_contact_id as string) === version)
      return { version, contactes: siennes.length, revendiquees: siennes.filter(r => r.statut === 'revendique').length }
    }),
    fiches: utiles.map(r => {
      const cid = r.outreach_contact_id as string | null
      const e = cid ? envois.get(cid) : undefined
      return {
        id: r.id as string, nom: r.nom as string, metier: r.metier as ProKind, ville: r.ville as string,
        statut: r.statut as StatutFiche, origine: (r.retrait_origine as string | null) ?? null,
        collecte_at: r.collecte_at as string, expire_le: (r.expire_le as string | null) ?? null,
        email1_at: e?.e1 ?? null, relance_at: e?.e2 ?? null, stage: cid ? stages.get(cid) ?? null : null,
        public_id: (r.public_id as string | null) ?? null, site_web: (r.site_web as string | null) ?? null, contact_id: cid,
      }
    }),
  }
}
