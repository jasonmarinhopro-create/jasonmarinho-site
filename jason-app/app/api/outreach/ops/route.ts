// Opérations de prospection lancées hors du navigateur (workflow GitHub
// « Prospection », .github/workflows/prospection.yml) : état, import de pros
// depuis Google Maps + e-mail publié sur leur site, activation des séquences,
// passage d'envoi. Même secret que la publication des réseaux sociaux
// (CRON_SECRET ou SOCIAL_CRON_SECRET) ; refus si aucun n'est défini.
// Les réponses ne contiennent que des nombres et des noms de séquences :
// les journaux du workflow sont publics (dépôt public), jamais d'adresse.

import { fixInstalledTexts } from '@/lib/outreach/playbook'
import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase/service'
import { outreachConfig } from '@/lib/outreach/mailer'
import { envoyerValides, handleInbox, installPlaybookSequences, loadSettings, runOutreach, sendTest, syncPlaybookSequences, warmupStats } from '@/lib/outreach/service'
import { relaunchOutreach } from '@/lib/outreach/relaunch'
import { checkSpf } from '@/lib/outreach/spf'
import { searchGooglePlaces, findEmailOnSite } from '@/lib/outreach/sources'
import { placesUsage } from '@/lib/google/places-budget'
import type { Audience } from '@/lib/outreach/engine'
import { allRows } from '@/lib/supabase/all-rows'
import { parisToday } from '@/lib/stripe/deposit-window'
import { etatRevendication, importerVille, preparerEnvois } from '@/lib/revendication/service'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const AUDIENCES: Audience[] = ['photographe', 'menage', 'depannage', 'hote']
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function authorized(req: Request): boolean {
  const secrets = [process.env.CRON_SECRET, process.env.SOCIAL_CRON_SECRET].filter(Boolean)
  if (!secrets.length) return false
  return secrets.some(s => req.headers.get('authorization') === `Bearer ${s}`)
}

const hostOf = (u: string) => { try { return new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, '') } catch { return null } }

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({})) as { candidats?: unknown; op?: string; audience?: Audience; query?: string; ville?: string; audiences?: Audience[]; daily_cap?: number; force?: boolean; send_only?: boolean; relaunch?: boolean; jours?: number; limite?: number; essai?: boolean; villes?: string[] }
  const db = getServiceClient()
  try {
    switch (body.op) {
      case 'status': return NextResponse.json(await status(db))
      case 'import': return NextResponse.json(await importFromMaps(db, body.audience, body.query))
      case 'import_osm': return NextResponse.json(await importFromOsm(db, body.audience, body.ville))
      // 10/11/2026 : depuis le serveur de l'app, OpenStreetMap ne répond plus à
      // temps (délai dépassé à chaque ville). Le workflow « Prospection :
      // réserve » interroge OpenStreetMap lui-même et envoie ici la liste ;
      // l'app ne fait plus que chercher l'e-mail sur le site de chaque pro.
      case 'import_candidats': return NextResponse.json(await importFromList(db, body.audience, body.ville, body.candidats))
      case 'activate': return NextResponse.json(await activate(db, body.audiences ?? ['photographe', 'menage'], body.daily_cap))
      case 'test': {
        // E-mail d'essai (1er e-mail du premier contact photographes) envoyé à la boîte d'envoi elle-même
        const { data: seq } = await db.from('outreach_sequences').select('id').eq('playbook_key', 'photo_premier_contact').maybeSingle()
        const { data: step } = seq ? await db.from('outreach_steps').select('subject, body').eq('sequence_id', seq.id).order('position').limit(1).maybeSingle() : { data: null }
        if (!step) throw new Error('séquence « Photographes : premier contact » introuvable')
        const res = await sendTest(step.subject, step.body, await loadSettings(db))
        return NextResponse.json({ ok: res.ok, envoye_a_la_boite_d_envoi: res.ok, error: res.error ?? null })
      }
      case 'boite': {
        // Relit la boîte sur une fenêtre plus large (14 jours par défaut) avec
        // la reconnaissance par adresse, fil de discussion et domaine. Réponse :
        // nombres seulement (journaux publics).
        const jours = Math.max(1, Math.min(90, Number(body.jours) || 14))
        const r = await handleInbox(db, await loadSettings(db), { sinceDays: jours })
        return NextResponse.json({ ok: true, jours, messages_lus: r.scanned, dossiers: r.folders.length, reponses_passees_en_ont_repondu: r.replies, stop_desinscrits: r.optOuts, non_merci_pas_interesses: r.notInterested, textes_de_reponse_gardes: r.texts, tes_reponses_trouvees: r.mine, envoyes_lus: r.sentScanned, reconnues_par: r.matchedBy, reponses_sans_contact_retrouve: r.unmatched, rebonds: r.bounces })
      }
      case 'run': {
        // Le workflow programmé « Prospection : envois » rappelle cette route
        // tant qu'il reste des envois (relaunch: false, force: false : jours
        // d'envoi respectés). Bouton manuel du workflow : force par défaut.
        const force = body.force ?? true
        const summary = await runOutreach(db, { budgetMs: 45_000, force, sendOnly: body.send_only === true })
        const relaunched = summary.more && body.relaunch !== false ? await relaunchOutreach(1, force) : false
        return NextResponse.json({ ok: true, relaunched, ...summary })
      }
      // Réponses et rappels dont le texte a été validé d'avance : 3 par appel, nombres seulement
      case 'relances_validees': return NextResponse.json({ ok: true, essai: !!body.essai, ...(await envoyerValides(db, { essai: !!body.essai })) })
      case 'fix_texts': {
        // Corrections des e-mails déjà enregistrés (objet et texte, nombre de
        // villes compris). Réponse : nombres seulement, jamais de contenu.
        const { lus, corriges } = await fixInstalledTexts(db)
        return NextResponse.json({ ok: true, emails_lus: lus, emails_corriges: corriges })
      }
      case 'sync_playbook': {
        // Textes du playbook recopiés dans les séquences installées (nombres seulement)
        return NextResponse.json({ ok: true, ...(await syncPlaybookSequences(db)) })
      }
      // Fiches non revendiquées (14/12/2026, docs/claude/fiches-non-revendiquees.md) : nombres seulement
      case 'revendication_etat': return NextResponse.json({ ok: true, ...(await etatRevendication(db)) })
      case 'revendication_import': {
        if (!body.ville || body.ville.length > 60) return NextResponse.json({ error: 'ville manquante' }, { status: 400 })
        return NextResponse.json({ ok: true, essai: !!body.essai, ...(await importerVille(db, body.ville, { limite: body.limite, essai: !!body.essai })) })
      }
      case 'revendication_preparer': {
        // Installe les séquences qui manquent (en pause) puis y inscrit les pros des fiches visibles.
        // N'envoie rien : seule une séquence activée par Jason part.
        const installees = await installPlaybookSequences(db)
        return NextResponse.json({ ok: true, sequences_installees: installees, ...(await preparerEnvois(db, { villes: body.villes })) })
      }
      default: return NextResponse.json({ error: 'op inconnue (status, import, import_osm, import_candidats, activate, test, run, relances_validees, fix_texts, sync_playbook, revendication_etat, revendication_import, revendication_preparer)' }, { status: 400 })
    }
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message.slice(0, 300) : 'erreur' }, { status: 500 })
  }
}

type Db = ReturnType<typeof getServiceClient>

async function status(db: Db) {
  const tables = await db.from('outreach_sequences').select('id', { count: 'exact', head: true })
  if (tables.error) return { ok: false, migration115: false, error: tables.error.message.slice(0, 200) }
  const m116 = await db.from('outreach_contacts').select('next_action').limit(1)
  const { data: settings } = await db.from('outreach_settings').select('*').eq('id', 1).maybeSingle()
  const { data: seqs } = await db.from('outreach_sequences').select('id, nom, audience, enabled, trigger')
  const { rows: enr } = await allRows<{ sequence_id: string }>((from, to) => db.from('outreach_enrollments').select('sequence_id').eq('status', 'en_cours').order('id').range(from, to))
  const inSeq = new Map<string, number>()
  for (const e of enr ?? []) inSeq.set(e.sequence_id, (inSeq.get(e.sequence_id) ?? 0) + 1)
  const contacts: Record<string, Record<string, number>> = {}
  for (const a of AUDIENCES) {
    const { rows: data } = await allRows<{ stage: string }>((from, to) => db.from('outreach_contacts').select('stage').eq('audience', a).order('id').range(from, to))
    const by: Record<string, number> = {}
    for (const c of data ?? []) by[c.stage] = (by[c.stage] ?? 0) + 1
    contacts[a] = by
  }
  const { count: sentTotal } = await db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye')
  // Envois des dernières 24 h : doublons éventuels (même contact, même étape)
  const { rows: recent } = await allRows<{ contact_id: string; sequence_id: string; step_position: number; status: string }>((from, to) => db.from('outreach_sends').select('contact_id, sequence_id, step_position, status').gte('sent_at', new Date(Date.now() - 24 * 3600_000).toISOString()).order('id').range(from, to))
  const okRecent = (recent ?? []).filter(r => r.status === 'envoye')
  const perKey = new Map<string, number>()
  for (const r of okRecent) { const k = `${r.contact_id}|${r.sequence_id}|${r.step_position}`; perKey.set(k, (perKey.get(k) ?? 0) + 1) }
  const dupKeys = Array.from(perKey.values()).filter(n => n > 1)
  const envois24h = {
    envoyes: okRecent.length, erreurs: (recent ?? []).length - okRecent.length,
    contacts_distincts: new Set(okRecent.map(r => r.contact_id)).size,
    doublons: dupKeys.reduce((a, n) => a + n - 1, 0), contacts_en_double: dupKeys.length,
  }
  const cfg = outreachConfig()
  const spf = cfg ? await checkSpf(cfg.fromEmail, cfg.smtpHost) : null
  return {
    ok: true,
    migration115: true,
    migration116: !m116.error,
    // Montée en charge (migration 135) : réglage, signaux 7 jours et dernière décision, nombres seulement
    montee_en_charge: settings && 'warmup_enabled' in settings ? {
      active: settings.warmup_enabled, plafond: settings.daily_cap, maximum: settings.warmup_ceiling,
      signaux_7j: await warmupStats(db, parisToday()).catch(() => null),
      derniere_decision: Array.isArray(settings.warmup_log) && settings.warmup_log[0]
        ? { date: settings.warmup_log[0].date, action: settings.warmup_log[0].action, de: settings.warmup_log[0].from, a: settings.warmup_log[0].to, niveau: settings.warmup_log[0].level }
        : null,
    } : 'migration 135 absente',
    boite_configuree: !!cfg,
    serveur_smtp: cfg?.smtpHost ?? null,
    spf_ok: spf?.ok ?? false,
    cle_google_maps: !!process.env.GOOGLE_PLACES_API_KEY,
    // Appels Google Places du mois et plafonds (sous la part gratuite)
    google_ce_mois: await placesUsage().catch(e => ({ error: String((e as Error)?.message ?? e).slice(0, 120) })),
    reglages: settings ? { plafond: settings.daily_cap, jours: settings.send_days, pause: settings.paused, dernier_passage: settings.last_run_at, resume: settings.last_run_summary } : null,
    contacts,
    sequences: (seqs ?? []).map(s => ({ nom: s.nom, audience: s.audience, active: s.enabled, declencheur: s.trigger, en_cours: inSeq.get(s.id) ?? 0 })),
    envoyes_total: sentTotal ?? 0,
    envois_24h: envois24h,
  }
}

type Candidate = { nom: string | null; entreprise: string | null; ville: string | null; departement: string | null; site_web: string | null; telephone: string | null; detail: string }

/** Une recherche Google Maps (20 résultats), e-mail publié sur le site de chaque pro, ajout en « À contacter ». */
async function importFromMaps(db: Db, audience: Audience | undefined, query: string | undefined) {
  if (!audience || !AUDIENCES.includes(audience)) throw new Error('audience manquante')
  if (!query || query.trim().length < 3) throw new Error('recherche manquante')
  const started = Date.now()
  const { results } = await searchGooglePlaces({ audience, query })
  const cands: Candidate[] = results.map(r => ({ nom: r.nom ?? null, entreprise: r.entreprise ?? null, ville: r.ville ?? null, departement: r.departement ?? null, site_web: r.site_web ?? null, telephone: r.telephone ?? null, detail: r.source_detail ?? 'Google Maps' }))
  return { recherche: query, ...(await importCandidates(db, audience, cands, started)) }
}

/**
 * OpenStreetMap (Overpass, gratuit, sans clé) : photographes (craft=photographer,
 * shop=photo) ou entreprises de ménage / nettoyage / conciergerie d'une ville,
 * avec leur site web. L'e-mail vient toujours du site du pro (pas des données
 * OSM), pour que la mention d'origine du premier e-mail reste exacte.
 */
async function importFromOsm(db: Db, audience: Audience | undefined, ville: string | undefined) {
  if (!audience || !['photographe', 'menage', 'depannage'].includes(audience)) throw new Error('audience photographe, menage ou depannage')
  const city = (ville ?? '').replace(/["\\]/g, '').trim()
  if (city.length < 2) throw new Error('ville manquante')
  const started = Date.now()
  const re = 'ménage|menage|nettoyage|conciergerie|cleaning|propreté|proprete'
  // 01/10/2026 : élargi à tout lieu qui a un site et un nom parlant (avant :
  // seulement quelques étiquettes, d'où 7 équipes de ménage pour 20 villes)
  // Dépannage (01/11/2026) : artisans indépendants (étiquettes craft d'OSM :
  // plombier, électricien, serrurier, chauffagiste, multiservice) et noms qui
  // parlent de dépannage. Pas les magasins de bricolage ni les grandes
  // entreprises du bâtiment : ceux qui interviennent vite chez un hôte.
  const dep = 'd[ée]pann|multi.?services?|plomb|[ée]lectric|serrur|chauffag|bricolage [àa] domicile|petits travaux'
  // 10/11/2026 (Jason : « la partie dépannage est encore à 0 ») : la requête
  // dépannage dépassait le délai à chaque ville depuis son lancement (aucun
  // contact importé). Elle cherchait un nom parlant parmi TOUS les lieux de
  // la ville qui ont un site. Découpée : d'abord les étiquettes de métier
  // (recherche indexée, rapide), puis les noms parlants seulement s'il reste
  // du temps ; un échec de la seconde ne fait plus perdre la première.
  const CRAFTS = '^(plumber|electrician|locksmith|hvac|handyman|heating_engineer)$'
  const parts: string[] = audience === 'depannage'
    ? [
      `nwr["craft"~"${CRAFTS}"]["website"](area.a);nwr["craft"~"${CRAFTS}"]["contact:website"](area.a);nwr["shop"="locksmith"]["website"](area.a);`,
      `nwr["name"~"${dep}",i]["website"][!"shop"][!"amenity"](area.a);nwr["name"~"${dep}",i]["contact:website"][!"shop"][!"amenity"](area.a);`,
    ]
    : audience === 'photographe'
    // 17/10/2026 : vidéastes aussi (nom parlant + site, sans les cinémas)
    ? [`nwr["craft"="photographer"](area.a);nwr["shop"="photo"](area.a);nwr["name"~"photograph",i]["website"](area.a);nwr["name"~"photograph",i]["contact:website"](area.a);nwr["name"~"vid[eé]aste|vid[eé]o|drone",i]["website"][!"amenity"](area.a);nwr["name"~"vid[eé]aste|vid[eé]o|drone",i]["contact:website"][!"amenity"](area.a);`]
    : [`nwr["craft"="cleaning"](area.a);nwr["office"]["name"~"${re}",i](area.a);nwr["craft"]["name"~"${re}",i](area.a);nwr["shop"]["name"~"conciergerie|ménage|menage",i](area.a);nwr["name"~"${re}|airbnb|location saisonnière|gestion locative",i]["website"](area.a);nwr["name"~"${re}|airbnb|gestion locative",i]["contact:website"](area.a);`]
  // Serveur principal souvent saturé (504, 429, 01/10/2026 : une ville sur deux
  // en échec) : 4 serveurs essayés, 14 s chacun au plus, 32 s en tout.
  // Le message d'erreur dit ce que chaque serveur a répondu (nombres seulement).
  const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
  type OsmElement = { tags?: Record<string, string> }
  const elements: OsmElement[] = []
  const diag: string[] = []
  for (let i = 0; i < parts.length; i++) {
    const ql = `[out:json][timeout:14];area["name"="${city}"]["boundary"="administrative"]["admin_level"="8"]->.a;(${parts[i]});out tags 300;`
    let got: OsmElement[] | null = null
    for (const endpoint of ENDPOINTS) {
      const left = 32_000 - (Date.now() - started)
      if (left < 4_000) { diag.push('temps'); break }
      try {
        const r = await fetch(endpoint, {
          method: 'POST', body: `data=${encodeURIComponent(ql)}`,
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'JasonMarinhoBot/1.0 (+https://guidhote.fr)' },
          cache: 'no-store', signal: AbortSignal.timeout(Math.min(14_000, left)),
        })
        if (!r.ok) { diag.push(String(r.status)); continue }
        const j = await r.json() as { elements?: OsmElement[]; remark?: string }
        // Délai dépassé côté Overpass : réponse 200 avec une remarque et rien dedans
        if (j.remark && !(j.elements ?? []).length) { diag.push('remarque'); continue }
        got = j.elements ?? []
        break
      } catch (e) { diag.push(e instanceof Error && e.name === 'TimeoutError' ? 'délai' : 'réseau') }
    }
    if (got) elements.push(...got)
    else if (i === 0) throw new Error(`OpenStreetMap indisponible (${diag.join(', ') || 'délai dépassé'})`)
  }
  const data = { elements }
  const cands: Candidate[] = (data.elements ?? []).map(e => {
    const t = e.tags ?? {}
    const site = t.website || t['contact:website'] || t.url || null
    const cp = t['addr:postcode'] || null
    return {
      nom: t.name ?? null, entreprise: t.name ?? null, ville: t['addr:city'] || city, departement: cp ? cp.slice(0, 2) : null,
      site_web: site, telephone: t.phone || t['contact:phone'] || null, detail: `OpenStreetMap, ${city}`,
    }
  }).filter(c => c.nom)
  return { ville: city, ...(await importCandidates(db, audience, cands, started)) }
}

/** Liste venue du workflow (OpenStreetMap interrogé depuis GitHub) : nom, site, téléphone, code postal. */
async function importFromList(db: Db, audience: Audience | undefined, ville: string | undefined, raw: unknown) {
  if (!audience || !['photographe', 'menage', 'depannage'].includes(audience)) throw new Error('audience photographe, menage ou depannage')
  const city = (ville ?? '').trim().slice(0, 80)
  if (city.length < 2) throw new Error('ville manquante')
  if (!Array.isArray(raw)) throw new Error('candidats manquants')
  const str = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null)
  const cands: Candidate[] = raw.slice(0, 400).map(r => {
    const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>
    const cp = str(o.cp, 10)
    return {
      nom: str(o.nom, 200), entreprise: str(o.nom, 200), ville: str(o.ville, 80) || city, departement: cp ? cp.slice(0, 2) : null,
      site_web: str(o.site, 300), telephone: str(o.tel, 40), detail: `OpenStreetMap, ${city}`,
    }
  }).filter(c => c.nom && c.site_web)
  return { ville: city, ...(await importCandidates(db, audience, cands, Date.now())) }
}

/** Sites déjà connus ignorés, e-mail cherché sur chaque site (5 à la fois), ajout en « À contacter ». */
async function importCandidates(db: Db, audience: Audience, results: Candidate[], started: number) {
  const withSite = results.filter(r => r.site_web && hostOf(r.site_web))

  // Sites déjà connus (contact existant, toutes audiences) : pas de nouvelle visite
  const { rows: known } = await allRows<{ site_web: string | null }>((from, to) => db.from('outreach_contacts').select('site_web').not('site_web', 'is', null).order('id').range(from, to))
  const knownHosts = new Set((known ?? []).map(k => hostOf(k.site_web as string)).filter(Boolean))
  const seen = new Set<string>()
  const todo = withSite.filter(r => {
    const h = hostOf(r.site_web!)!
    if (knownHosts.has(h) || seen.has(h)) return false
    seen.add(h)
    return true
  })

  // Visite des sites, 5 à la fois, dans le temps disponible
  const found: Array<{ row: Candidate; email: string }> = []
  let crawled = 0
  for (let i = 0; i < todo.length; i += 5) {
    if (Date.now() - started > 40_000) break
    const batch = todo.slice(i, i + 5)
    const res = await Promise.all(batch.map(r => findEmailOnSite(r.site_web!).catch(() => ({ email: null, checked: 0 }))))
    crawled += batch.length
    res.forEach((r, j) => { if (r.email && EMAIL_OK.test(r.email)) found.push({ row: batch[j], email: r.email.toLowerCase() }) })
  }

  const emails = found.map(f => f.email)
  const { data: supp } = emails.length ? await db.from('outreach_suppressions').select('email_norm').in('email_norm', emails) : { data: [] }
  const blocked = new Set((supp ?? []).map(s => s.email_norm))
  let added = 0
  let duplicates = 0
  for (const f of found) {
    if (blocked.has(f.email)) { duplicates++; continue }
    const r = f.row
    const { error } = await db.from('outreach_contacts').insert({
      audience, email: f.email, nom: r.nom?.slice(0, 200) ?? null, entreprise: r.entreprise?.slice(0, 200) ?? null,
      ville: r.ville?.slice(0, 80) ?? null, departement: r.departement?.slice(0, 3) ?? null, site_web: r.site_web?.slice(0, 300) ?? null,
      telephone: r.telephone?.slice(0, 40) ?? null, source: 'site',
      source_detail: `E-mail publié sur ${r.site_web} (${r.detail})`.slice(0, 300),
      stage: 'a_contacter',
    })
    if (error) duplicates++
    else added++
  }
  return {
    ok: true, resultats: results.length, avec_site: withSite.length, sites_deja_connus: withSite.length - todo.length,
    sites_visites: crawled, reste_a_visiter: todo.length - crawled, emails_trouves: found.length, ajoutes: added, doublons_ou_opposes: duplicates,
    secondes: Math.round((Date.now() - started) / 1000),
  }
}

/** Installe les séquences proposées, active celles des audiences choisies, sort de pause avec un plafond prudent. */
async function activate(db: Db, audiences: Audience[], cap?: number) {
  const list = audiences.filter(a => AUDIENCES.includes(a))
  if (!list.length) throw new Error('aucune audience')
  const installed = await installPlaybookSequences(db)
  // Premier contact automatique : tout contact « À contacter » y entre, au rythme du plafond
  await db.from('outreach_sequences').update({ trigger: 'nouveau_contact', updated_at: new Date().toISOString() })
    .in('playbook_key', list.map(a => `${a === 'photographe' ? 'photo' : a}_premier_contact`)).eq('trigger', 'manuel')
  const { data: seqs, error } = await db.from('outreach_sequences').update({ enabled: true, updated_at: new Date().toISOString() }).in('audience', list).select('nom, audience')
  if (error) throw new Error(error.message)
  // Montée en charge : 25 par jour par défaut, jamais plus de 80 (boîte Hostinger gratuite : 100 par jour, messages de Jason compris)
  const dailyCap = Math.min(80, Math.max(5, Math.round(cap ?? 25)))
  await db.from('outreach_settings').update({ paused: false, daily_cap: dailyCap, send_days: [1, 2, 3, 4, 5], updated_at: new Date().toISOString() }).eq('id', 1)
  return { ok: true, sequences_installees: installed, sequences_actives: (seqs ?? []).map(s => `${s.audience} : ${s.nom}`), plafond_par_jour: dailyCap }
}
