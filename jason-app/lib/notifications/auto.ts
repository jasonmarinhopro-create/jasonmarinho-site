import 'server-only'
// « Sans que tu aies à y penser » : envois automatiques, éteints au départ
// (28/12/2026). Une caution ne part jamais toute seule. Plafond par passage :
// l'app envoie 100 e-mails par jour au plus, tous membres compris.
import { getServiceClient } from '@/lib/supabase/service'
import { loadMessagesData } from '@/lib/messages/load'
import { preparer, sourcesMessages } from '@/lib/messages/prets'
import { messagesDus } from '@/lib/messages/rappels'
import { addDaysIso, parisToday } from '@/lib/stripe/deposit-window'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { DOC_COLUMNS, normalizeDoc } from '@/lib/pros/billing-server'
import { sendDocumentToClient } from '@/lib/email/pro-documents'
import { sellerDisplayName } from '@/lib/pros/billing'
import { createNotification } from './create'
import { envoyerMessage, relancerSignature } from './envois'
import { DEVIS_JOURS } from './afaire'
import { heureParis } from './afaire-load'

const PLAFOND = 30
const CONTRAT_JOURS = 3

/** À 10 h, heure de Paris (le serveur appelle à 8 h et 9 h UTC). Retourne le nombre d'envois. */
export async function envoisAutomatiques(forcer = false): Promise<number> {
  if (!forcer && heureParis() !== 10) return 0
  const db = getServiceClient(), today = parisToday()
  const { data: regles, error } = await db.from('notification_reglages').select('user_id, auto_arrivee, auto_contrat, auto_devis').or('auto_arrivee.eq.true,auto_contrat.eq.true,auto_devis.eq.true').limit(500)
  if (error || !regles?.length) return 0
  let n = 0
  const dire = (userId: string, title: string, href: string, cle: string) => createNotification({ recipientId: userId, category: 'system', type: 'envoi_auto', title, body: 'Parti tout seul, comme tu l’as demandé.', ctaLabel: 'Voir', ctaHref: href, severity: 'success', dedupKey: `envoi_auto:${cle}` })
  /** Une seule fois par contrat ou par devis : la trace est posée avant l'envoi */
  const premiere = async (userId: string, cle: string) => !(await db.from('notification_relances').insert({ user_id: userId, cle })).error

  for (const r of regles) {
    if (n >= PLAFOND) break
    const id = r.user_id as string
    try {
      if (r.auto_arrivee) {
        const [data, { data: p }] = await Promise.all([loadMessagesData(db as never, id, today), db.from('profiles').select('full_name, email').eq('id', id).maybeSingle()])
        const items = data.tablesReady ? messagesDus(data, today).filter(i => i.moment === 'veille-arrivee' && i.stay.email) : []
        if (items.length) {
          const prets = preparer(items, data, await sourcesMessages(db as never, id, data, p?.full_name ?? null))
          for (const m of prets) {
            // Une info manque : rien ne part, le message reste dans « À faire »
            if (n >= PLAFOND || m.trous.length) continue
            const res = await envoyerMessage(id, m, { nom: p?.full_name ?? null, email: p?.email ?? null })
            if (res.ok && !res.deja) { n++; await dire(id, `Message d’arrivée envoyé à ${m.prenom ?? 'ton voyageur'}`, '/dashboard/gabarits', m.id) }
          }
        }
      }
      if (r.auto_contrat) {
        const { data: l } = await db.from('contracts').select('id, locataire_prenom').eq('user_id', id).eq('statut', 'en_attente').not('locataire_email', 'is', null)
          .gte('date_arrivee', today).lte('created_at', `${addDaysIso(today, -CONTRAT_JOURS)}T23:59:59Z`).limit(20)
        // Contrat déjà relancé à la main : on n'en rajoute pas
        const { data: deja } = await db.from('notification_relances').select('cle').eq('user_id', id).like('cle', 'contrat:%')
        const mains = new Set((deja ?? []).map(x => x.cle))
        for (const c of l ?? []) {
          if (n >= PLAFOND || mains.has(`contrat:${c.id}`) || !(await premiere(id, `auto-contrat:${c.id}`))) continue
          if ((await relancerSignature(id, c.id)).ok) { n++; await dire(id, `Contrat relancé : ${c.locataire_prenom ?? 'ton voyageur'}`, '/dashboard/contrats', `contrat:${c.id}`) }
        }
      }
      if (r.auto_devis) {
        for (const kind of Object.keys(METIERS) as ProKind[]) {
          const { data: f } = await db.from(METIERS[kind].table).select('id, email').eq('user_id', id).maybeSingle()
          if (!f) continue
          const { data: docs } = await db.from('pro_documents').select(DOC_COLUMNS).eq('owner_kind', kind).eq('owner_id', f.id).eq('kind', 'devis').eq('status', 'envoye')
            .not('client_email', 'is', null).lte('sent_at', `${addDaysIso(today, -DEVIS_JOURS)}T23:59:59Z`).gte('sent_at', `${addDaysIso(today, -30)}T00:00:00Z`).limit(20)
          for (const raw of docs ?? []) {
            const doc = normalizeDoc(raw as unknown as Record<string, unknown>)
            if (n >= PLAFOND || !doc.seller || (doc.valid_until && doc.valid_until < today) || !(await premiere(id, `auto-devis:${doc.id}`))) continue
            const s = await sendDocumentToClient({ doc, sellerName: doc.seller.trade_name || sellerDisplayName(doc.seller), replyTo: doc.seller.email || f.email, reminder: true, message: null })
            if (!s.ok) continue
            await db.from('pro_documents').update({ sent_at: new Date().toISOString() }).eq('id', doc.id)
            n++
            await dire(id, `Devis relancé : ${doc.client_name ?? 'ton client'}`, `${METIERS[kind].espace}/devis/${doc.id}`, `devis:${doc.id}`)
          }
        }
      }
    } catch (e) { console.error('[envois automatiques]', e instanceof Error ? e.message : e) }
  }
  return n
}

/** Le matin : ce qui est arrivé la nuit, en une fois ; le lundi, le résumé de la semaine (réglage éteint au départ) */
export async function telephoneDuMatin(): Promise<number> {
  const { rattrapageNuit, resumeLundi, REGLAGES_TEL_DEFAUT } = await import('./push-rules')
  const { sendPushToUser } = await import('./push')
  const db = getServiceClient(), today = parisToday()
  const { data: subs } = await db.from('push_subscriptions').select('user_id').limit(1000)
  const ids = [...new Set((subs ?? []).map(s => s.user_id as string))]
  if (!ids.length) return 0
  const lundi = new Date(`${today}T12:00:00Z`).getUTCDay() === 1
  // 21 h hier et 8 h ce matin, heure de Paris (décalage lu, été comme hiver)
  const decalage = Math.round((Date.parse(`${new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).replace(' ', 'T')}Z`) - Date.now()) / 3600_000)
  const paris = (jour: string, h: number) => new Date(Date.parse(`${jour}T00:00:00Z`) + (h - decalage) * 3600_000).toISOString()
  const [{ data: regles }, { data: nuit }, { data: semaine }] = await Promise.all([
    db.from('notification_reglages').select('user_id, tel_actions, tel_nouvelles, tel_resume').in('user_id', ids),
    db.from('notifications').select('recipient_id, type, title, body, cta_href').in('recipient_id', ids).is('read_at', null).gte('created_at', paris(addDaysIso(today, -1), 21)).lt('created_at', paris(today, 8)).order('created_at').limit(500),
    lundi ? db.from('notifications').select('recipient_id, type, title').in('recipient_id', ids).is('read_at', null).gte('created_at', paris(addDaysIso(today, -7), 8)).order('created_at').limit(500) : Promise.resolve({ data: [] as Array<{ recipient_id: string; type: string; title: string }> }),
  ])
  let n = 0
  for (const id of ids) {
    const r = { ...REGLAGES_TEL_DEFAUT, ...(regles?.find(x => x.user_id === id) ?? {}) }
    const a = rattrapageNuit((nuit ?? []).filter(x => x.recipient_id === id), r)
    if (a) n += await sendPushToUser(id, { ...a, tag: `nuit:${today}` })
    const b = lundi && r.tel_resume ? resumeLundi((semaine ?? []).filter(x => x.recipient_id === id)) : null
    if (b) n += await sendPushToUser(id, { ...b, url: '/dashboard/notifications', tag: `semaine:${today}` })
  }
  return n
}
