// Refonte d'annonce : commandes, paiement, réponses, envoi et suivi. Tout passe
// par le service role, toujours filtré par l'id ou le jeton de la commande.
import 'server-only'
import { randomBytes } from 'crypto'
import type Stripe from 'stripe'
import { getServiceClient } from '@/lib/supabase/service'
import { stripe } from '@/lib/stripe/client'
import { sendEmail } from '@/lib/email/send'
import { sendAdminEmail } from '@/lib/email/admin'
import { logger } from '@/lib/logger'
import { addDaysIso, parisToday } from '@/lib/stripe/deposit-window'
import { commandeEmail, enLigneEmail, invitationEmail, livraisonEmail, pointEmail, relanceEmail, remboursementEmail, renonciationEmail, rappelEmail, recuesEmail, reponseEmail, remarqueEmail, retrouverEmail } from './emails'
import { corriges, lireCorrections, noterCorrection, type Correction } from './espace'
import { changerSuivi, ETAPES_CLIENT, lireParrainage, lireSuivi, lireTelephone, peutRelancer, prochaineAction, type Changement, type Suivi } from './suivi'
import { A_CREER, blocages, CONSERVATION_JOURS, euros, jourDuPoint, jourLong, limiteLivraison, limiteRetractation, lireBrouillon, lireLien, lirePhotos, lireReponses, offre, peutRenoncer, PHOTOS_MAX, PHOTOS_MIN, type Statut, type Tarif } from './regles'

const log = logger('refonte')
const APP = (process.env.NEXT_PUBLIC_APP_URL || 'https://app.guidhote.fr').replace(/\/$/, '')
export const BUCKET = 'refonte-photos'
const COLS = 'id, numero, jeton, statut, tarif, prix_cents, lien, source, stripe_session_id, stripe_payment_intent, facture_num, paye_at, relance_at, reponses, photos, recu_at, brouillon, coches, mot, livre_at, feu_vert_at, en_ligne_at, point, point_at, retractation_at, rembourse_at, photos_supprimees_at, created_at, refontes_clients(prenom, nom_facture, email)'

export interface Refonte {
  id: string; numero: number; jeton: string; statut: Statut; tarif: Tarif; prix_cents: number; lien: string; source: string | null
  stripe_session_id: string | null; stripe_payment_intent: string | null; facture_num: number | null; paye_at: string | null; relance_at: string | null
  reponses: unknown; photos: unknown; recu_at: string | null; brouillon: unknown; coches: Record<string, unknown>; mot: string | null
  livre_at: string | null; feu_vert_at: string | null; en_ligne_at: string | null; point: string | null; point_at: string | null; retractation_at: string | null; rembourse_at: string | null; photos_supprimees_at: string | null; created_at: string
  client: { prenom: string; nom_facture: string | null; email: string }
}
export type Res = { ok: true } | { error: string }
const RATE = { error: 'Ça n’a pas marché. Réessaie dans un instant ou écris à contact@guidhote.fr.' }
const estJeton = (j: string) => /^[A-Za-z0-9_-]{32}$/.test(j)
export const urlCommande = (jeton: string) => `${APP}/refonte/${jeton}`

function ligne(d: unknown): Refonte | null {
  if (!d) return null
  const { refontes_clients: c, ...r } = d as Refonte & { refontes_clients: unknown }
  const client = (Array.isArray(c) ? c[0] : c) as Refonte['client'] | undefined
  return { ...r, client: client ?? { prenom: '', nom_facture: null, email: '' } }
}
async function un(col: 'id' | 'jeton', v: string): Promise<Refonte | null> {
  const { data, error } = await getServiceClient().from('refontes').select(COLS).eq(col, v).maybeSingle()
  if (error) throw new Error(error.message)
  return ligne(data)
}
export const parJeton = async (j: string) => (estJeton(j) ? un('jeton', j) : null)
export const parId = (id: string) => un('id', id)

/** Ventes ouvertes ou non, places et prix du moment. Erreur : fermé, jamais un faux compteur. */
export async function offreActuelle(): Promise<{ ouvert: boolean } & ReturnType<typeof offre>> {
  const db = getServiceClient()
  const [reg, nb] = await Promise.all([
    db.from('refontes_reglages').select('ouvert').eq('id', true).maybeSingle(),
    db.from('refontes').select('id', { count: 'exact', head: true }).eq('tarif', 'lancement').not('paye_at', 'is', null).neq('statut', 'remboursee'),
  ])
  if (reg.error || nb.error || nb.count === null) {
    log.warn('offre illisible', { err: reg.error?.message ?? nb.error?.message })
    return { ouvert: false, ...offre(10) }
  }
  return { ouvert: reg.data?.ouvert === true, ...offre(nb.count) }
}

export async function creerCommande(x: { creation?: boolean; lien: string; prenom: string; email: string; accord: boolean; prix: number; source: string; telephone?: string }): Promise<{ url: string } | { error: string; prix?: number }> {
  const lien = x.creation ? A_CREER : lireLien(x.lien), nom = x.creation ? 'Création d’annonce Airbnb' : 'Refonte d’annonce Airbnb', prenom = x.prenom.trim().slice(0, 60), email = x.email.trim().toLowerCase()
  if (!lien) return { error: 'Colle le lien de ton annonce : il contient « /rooms/ » suivi d’un numéro.' }
  if (!prenom) return { error: 'Écris ton prénom.' }
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email) || email.length > 160) return { error: 'Vérifie ton adresse e-mail.' }
  const telephone = lireTelephone(x.telephone)
  if (telephone === undefined) return { error: 'Vérifie ton numéro de téléphone, ou laisse la case vide.' }
  if (!x.accord) return { error: 'Coche la case pour continuer.' }
  const o = await offreActuelle()
  if (!o.ouvert) return { error: 'Les commandes ne sont pas ouvertes pour le moment.' }
  // Dernière place prise entre l'affichage et le clic : le client revoit le prix avant de payer
  if (o.prix !== x.prix) return { error: `Le prix vient de changer : ${euros(o.prix)}. Vérifie, puis valide à nouveau.`, prix: o.prix }
  const db = getServiceClient(), jeton = randomBytes(24).toString('base64url')
  const { data, error } = await db.from('refontes').insert({ jeton, tarif: o.tarif, prix_cents: o.prix, lien, source: /^[a-z0-9-]{1,40}$/.test(x.source) ? x.source : null }).select('id').single()
  if (error || !data) { log.error('commande non enregistrée', { err: error?.message }); return RATE }
  const { error: e2 } = await db.from('refontes_clients').insert({ refonte_id: data.id, prenom, email, ...(telephone ? { telephone } : {}) })
  if (e2) { log.error('client non enregistré', { err: e2.message }); return RATE }
  try {
    const metadata = { type: 'refonte', refonte_id: data.id as string }
    const s = await stripe.checkout.sessions.create({
      mode: 'payment', payment_method_types: ['card'], locale: 'fr', customer_email: email,
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: o.prix, product_data: { name: nom, images: [`https://guidhote.fr/img/refonte/${x.creation ? 'paiement-creation' : 'paiement'}.jpg`],
        description: `J’envoie ton annonce ${x.creation ? 'prête' : 'refaite'} en 5 jours ouvrés au plus. Tu regardes, puis je la mets en ligne pour toi si elle te plaît. Un seul paiement, aucun abonnement.` } } }],
      // Sans choix de devise, l'image s'affiche en grand ; sans Link, pas d'écran « Confirmez votre identité » avant le paiement
      adaptive_pricing: { enabled: false }, wallet_options: { link: { display: 'never' } },
      custom_text: { submit: { message: '14 jours pour changer d’avis : je te rembourse tout, même après la livraison. Une question ? contact@guidhote.fr' } },
      success_url: `${urlCommande(jeton)}?paye=1`, cancel_url: `${APP}/refonte/commander?annule=1${x.creation ? '&quoi=creation' : ''}`,
      metadata, payment_intent_data: { metadata, description: nom },
    }, { idempotencyKey: `refonte-${data.id}` })
    if (!s.url) return RATE
    await db.from('refontes').update({ stripe_session_id: s.id }).eq('id', data.id)
    return { url: s.url }
  } catch (e) {
    log.error('page de paiement', { err: String((e as Error).message) })
    return { error: 'Impossible d’ouvrir le paiement. Réessaie dans un instant.' }
  }
}

/** Paiement confirmé par Stripe (webhook ou retour du client) : e-mails envoyés une seule fois */
export async function confirmerPaiement(s: Stripe.Checkout.Session): Promise<void> {
  const id = s.metadata?.refonte_id
  if (s.metadata?.type !== 'refonte' || !id || s.payment_status !== 'paid') return
  const pi = typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id ?? null
  const { data: premier, error } = await getServiceClient().rpc('refonte_payee', { p_id: id, p_session: s.id, p_intent: pi, p_nom: s.customer_details?.name ?? null })
  if (error) throw new Error(`refonte_payee : ${error.message}`)
  if (!premier) return
  const r = await parId(id)
  if (!r?.paye_at) return
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...commandeEmail({ prenom: r.client.prenom, prix: r.prix_cents, numero: r.numero, annonce: r.lien === A_CREER ? 'À créer' : r.lien, creation: r.lien === A_CREER, url: urlCommande(r.jeton), limite: limiteRetractation(r.paye_at) }) })
  if (!env.ok) log.error('e-mail de commande non envoyé', { numero: r.numero, err: env.error })
  await prevenir(r, r.lien === A_CREER ? 'Nouvelle création payée' : 'Nouvelle refonte payée', `${r.lien === A_CREER ? 'Création' : 'Refonte'} n° ${r.numero} payée ${euros(r.prix_cents)}. J’attends maintenant les réponses et les photos du client.${r.lien === A_CREER ? '\n\nSon annonce n’existe pas encore : envoie-lui dès maintenant le message pour créer son compte Airbnb et t’inviter comme co-hôte. Il est prêt dans l’admin.' : ''}${env.ok ? '' : '\n\nAttention : l’e-mail de confirmation n’est pas parti. Envoie-lui le lien de sa commande depuis l’admin.'}`)
}
/** Retour du client avant le webhook : on demande à Stripe */
export async function verifierPaiement(r: Refonte): Promise<Refonte> {
  if (r.statut !== 'attente_paiement' || !r.stripe_session_id) return r
  try {
    await confirmerPaiement(await stripe.checkout.sessions.retrieve(r.stripe_session_id))
    return await parId(r.id) ?? r
  } catch (e) { log.warn('paiement non vérifié', { err: String((e as Error).message) }); return r }
}
const prevenir = (r: Refonte, sujet: string, texte: string) => sendAdminEmail({ subject: `${sujet} (n° ${r.numero})`, text: `${texte}\n\n${APP}/dashboard/admin/refontes?n=${r.numero}` })

// ─── Côté client ──────────────────────────────────────────────────────

const attendClient = (r: Refonte | null): r is Refonte => !!r && r.statut === 'attend_client' && !r.retractation_at

/** Entre l'envoi des réponses et la livraison : d'autres photos peuvent encore arriver */
const enCours = (r: Refonte | null): r is Refonte => !!r && ['a_preparer', 'a_relire'].includes(r.statut) && !r.retractation_at

export async function preparerPhoto(jeton: string, type: string): Promise<{ chemin: string; token: string } | { error: string }> {
  const r = await parJeton(jeton), ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[type]
  if (!attendClient(r) && !enCours(r)) return { error: 'Ton annonce est déjà prête. Envoie tes photos à contact@guidhote.fr.' }
  if (!ext) return { error: 'Envoie des photos JPEG, PNG ou WebP.' }
  const st = getServiceClient().storage.from(BUCKET)
  const { data: deja } = await st.list(r.id, { limit: PHOTOS_MAX * 3 })
  if ((deja?.length ?? 0) >= PHOTOS_MAX * 3) return { error: 'Trop de photos envoyées. Écris à contact@guidhote.fr.' }
  const { data, error } = await st.createSignedUploadUrl(`${r.id}/${randomBytes(9).toString('base64url')}.${ext}`)
  return error || !data ? RATE : { chemin: data.path, token: data.token }
}

export async function recevoirReponses(jeton: string, brut: unknown, photosBrutes: unknown): Promise<Res> {
  const r = await parJeton(jeton)
  if (!attendClient(r)) return { error: 'Tes réponses sont déjà envoyées.' }
  const l = lireReponses(brut, r.lien === A_CREER)
  if (!l.ok) return { error: l.erreur }
  const db = getServiceClient(), { data: fichiers, error: eList } = await db.storage.from(BUCKET).list(r.id, { limit: PHOTOS_MAX * 3 })
  if (eList) return RATE
  const connus = new Set((fichiers ?? []).map(f => `${r.id}/${f.name}`))
  const photos = lirePhotos(photosBrutes).filter((p, i, t) => connus.has(p.chemin) && t.findIndex(q => q.chemin === p.chemin) === i)
  if (photos.length < PHOTOS_MIN) return { error: `Envoie au moins ${PHOTOS_MIN} photos de ton logement.` }
  const recu = new Date().toISOString()
  const { data, error } = await db.from('refontes').update({ reponses: l.r, photos, recu_at: recu, statut: 'a_preparer' }).eq('id', r.id).eq('statut', 'attend_client').select('id')
  if (error || !data?.length) return RATE
  // Photos retirées par le client avant l'envoi
  const reste = [...connus].filter(c => !photos.some(p => p.chemin === c))
  if (reste.length) await db.storage.from(BUCKET).remove(reste)
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...recuesEmail({ creation: r.lien === A_CREER, prenom: r.client.prenom, url: urlCommande(r.jeton), photos: photos.length, limite: limiteLivraison(recu) }) })
  if (!env.ok) log.warn('accusé de réception non envoyé', { numero: r.numero, err: env.error })
  await prevenir(r, 'Réponses reçues', `Les réponses et ${photos.length} photos sont arrivées. À livrer au plus tard le ${jourLong(limiteLivraison(recu))}.`)
  return { ok: true }
}

export const enRetard = (r: Refonte, now = new Date()) => !!r.recu_at && !r.livre_at && r.statut !== 'remboursee' && parisToday(now) > limiteLivraison(r.recu_at)

export async function renoncer(jeton: string): Promise<Res> {
  const r = await parJeton(jeton)
  if (!r || r.retractation_at) return { error: 'Ta demande est déjà enregistrée.' }
  if (!peutRenoncer(r) && !enRetard(r)) return { error: 'Le délai de 14 jours est passé. Écris à contact@guidhote.fr.' }
  const quand = new Date()
  const { data, error } = await getServiceClient().from('refontes').update({ retractation_at: quand.toISOString() }).eq('id', r.id).is('retractation_at', null).select('id')
  if (error || !data?.length) return RATE
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...renonciationEmail({ prenom: r.client.prenom, numero: r.numero, prix: r.prix_cents, quand: quand.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' }) }) })
  if (!env.ok) log.error('accusé de renonciation non envoyé', { numero: r.numero, err: env.error })
  await prevenir(r, 'À rembourser', `Le client renonce à sa refonte. Rembourse ${euros(r.prix_cents)} depuis l’admin, avant le ${jourLong(addDaysIso(parisToday(quand), 14))}.`)
  return { ok: true }
}

/** Adresses temporaires des photos, dans l'ordre de l'annonce ('' si supprimée) */
export async function adressesPhotos(r: Refonte, secondes = 3600): Promise<string[]> {
  const p = lirePhotos(r.photos)
  if (!p.length || r.photos_supprimees_at) return p.map(() => '')
  const { data } = await getServiceClient().storage.from(BUCKET).createSignedUrls(p.map(x => x.chemin), secondes)
  return p.map((_, i) => data?.[i]?.signedUrl ?? '')
}

// ─── Côté Jason (rôle admin vérifié par les actions) ──────────────────

export async function toutes(): Promise<Refonte[]> {
  const { data, error } = await getServiceClient().from('refontes').select(COLS).neq('statut', 'attente_paiement').order('numero', { ascending: false }).limit(300)
  if (error) throw new Error(error.message)
  return (data ?? []).map(d => ligne(d)!)
}
export async function enregistrer(id: string, x: { brouillon: unknown; coches: Record<string, boolean>; mot: string }): Promise<Res> {
  const r = await parId(id)
  if (!r || !['a_relire', 'livree'].includes(r.statut)) return { error: 'Cette commande ne se modifie pas.' }
  const l = lireBrouillon(x.brouillon, lirePhotos(r.photos).length)
  if (!l) return RATE
  // Déjà livrée : le client voit la page tout de suite, une version incomplète ne passe pas
  if (r.statut === 'livree') { const b = blocages(l.erreurs, x.coches, x.mot); if (b.length) return { error: b.join(' · ') } }
  const mot = x.mot.trim().slice(0, 1500), db = getServiceClient()
  const { error } = await db.from('refontes').update({ brouillon: l.b, coches: x.coches, mot }).eq('id', id)
  if (error) return RATE
  // Déjà envoyée : la correction apparaît, datée, dans le journal du client
  const vu = r.statut === 'livree' ? lireBrouillon(r.brouillon, lirePhotos(r.photos).length) : null, quoi = vu ? corriges({ b: vu.b, mot: r.mot ?? '' }, { b: l.b, mot }) : []
  if (quoi.length) {
    const { error: e2 } = await db.from('refontes').update({ corrections: noterCorrection((await traces(id)).corrections, quoi, new Date().toISOString()) }).eq('id', id)
    if (e2) log.warn('correction non notée', { numero: r.numero, err: e2.message })
  }
  return { ok: true }
}
export async function livrer(id: string): Promise<Res> {
  const r = await parId(id)
  if (!r || r.statut !== 'a_relire' || r.retractation_at) return { error: 'Cette commande n’est pas à envoyer.' }
  const l = lireBrouillon(r.brouillon, lirePhotos(r.photos).length)
  const b = l ? blocages(l.erreurs, r.coches, r.mot) : ['Le brouillon']
  if (b.length) return { error: `Il reste : ${b.join(' · ')}` }
  const db = getServiceClient()
  const { data, error } = await db.from('refontes').update({ statut: 'livree', livre_at: new Date().toISOString() }).eq('id', id).eq('statut', 'a_relire').select('id')
  if (error || !data?.length) return RATE
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...livraisonEmail({ creation: r.lien === A_CREER, prenom: r.client.prenom, url: urlCommande(r.jeton), mot: r.mot ?? '' }) })
  if (!env.ok) {
    await db.from('refontes').update({ statut: 'a_relire', livre_at: null }).eq('id', id)
    return { error: 'L’e-mail n’est pas parti, rien n’est livré. Réessaie dans un instant.' }
  }
  return { ok: true }
}
/** Le client a vu son rapport et demande à Jason de tout mettre en ligne en co-hôte */
export async function donnerFeuVert(jeton: string): Promise<Res> {
  const r = await parJeton(jeton)
  if (!r || r.statut !== 'livree' || r.retractation_at) return { error: 'Cette commande n’est pas encore livrée.' }
  if (r.feu_vert_at) return { ok: true }
  const { data, error } = await getServiceClient().from('refontes').update({ feu_vert_at: new Date().toISOString() }).eq('id', r.id).is('feu_vert_at', null).select('id')
  if (error || !data?.length) return RATE
  await prevenir(r, 'À mettre en ligne', 'Le client valide sa refonte et t’invite comme co-hôte. Accepte l’invitation sur Airbnb, mets les textes en ligne, puis coche « C’est en ligne » dans l’admin et retire ton accès.')
  return { ok: true }
}
/** Annonce créée : son lien arrive ici, pour l'e-mail au client et le point à 30 jours */
export async function mettreEnLigne(id: string, lienCree?: string): Promise<Res> {
  const r = await parId(id)
  if (!r || r.statut !== 'livree' || !r.feu_vert_at || r.en_ligne_at || r.retractation_at) return { error: 'Cette commande n’est pas à mettre en ligne.' }
  const lien = r.lien === A_CREER ? lireLien(lienCree) : r.lien
  if (!lien) return { error: 'Colle le lien de l’annonce publiée : il contient « /rooms/ ».' }
  const db = getServiceClient()
  const { data, error } = await db.from('refontes').update({ en_ligne_at: new Date().toISOString(), lien }).eq('id', id).is('en_ligne_at', null).select('id')
  if (error || !data?.length) return RATE
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...enLigneEmail({ prenom: r.client.prenom, url: urlCommande(r.jeton), annonce: lien }) })
  if (!env.ok) { await db.from('refontes').update({ en_ligne_at: null, lien: r.lien }).eq('id', id); return { error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' } }
  return { ok: true }
}
/** Préparation et corrections, pour le journal. Lues à part : la page marche même sans la migration 260. */
export async function traces(id: string): Promise<{ prepare_at: string | null; corrections: Correction[] }> {
  const { data, error } = await getServiceClient().from('refontes').select('prepare_at, corrections').eq('id', id).maybeSingle()
  if (error) log.warn('journal illisible', { err: error.message })
  return { prepare_at: (data?.prepare_at as string | null) ?? null, corrections: lireCorrections(data?.corrections) }
}
/** Date du dernier message d'invitation. Lue à part : la page marche même sans la migration 257. */
export async function invitationEnvoyee(id: string): Promise<string | null> {
  const { data, error } = await getServiceClient().from('refontes').select('invitation_at').eq('id', id).maybeSingle()
  return error ? null : (data?.invitation_at as string | null) ?? null
}
/** Mêmes dates, pour toutes les commandes */
export async function datesInvitation(): Promise<Map<string, string>> {
  const { data } = await getServiceClient().from('refontes').select('id, invitation_at').not('invitation_at', 'is', null).limit(300)
  return new Map((data ?? []).map(x => [x.id as string, x.invitation_at as string]))
}
/** Jason envoie au client le message « crée ton compte et invite-moi comme co-hôte », tel qu'il l'a relu */
export async function envoyerInvitation(id: string, brut: string): Promise<Res> {
  const r = await parId(id), texte = String(brut ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 4000)
  if (!r?.paye_at || r.statut === 'remboursee' || r.retractation_at || r.en_ligne_at) return { error: 'Cette commande n’attend plus d’invitation.' }
  if (texte.length < 30) return { error: 'Le message est vide.' }
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...invitationEmail({ url: urlCommande(r.jeton), texte, creation: r.lien === A_CREER }) })
  if (!env.ok) return { error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' }
  const { error } = await getServiceClient().from('refontes').update({ invitation_at: new Date().toISOString() }).eq('id', id)
  if (error) log.warn('date d’invitation non notée', { numero: r.numero, err: error.message })
  return { ok: true }
}
/** Suivi des clients, par commande. Lu à part : les pages marchent même sans la migration 258. */
export async function suivis(ids: string[]): Promise<Map<string, Suivi & { telephone: string | null }>> {
  const m = new Map<string, Suivi & { telephone: string | null }>()
  if (!ids.length) return m
  const { data, error } = await getServiceClient().from('refontes_clients').select('refonte_id, suivi, telephone').in('refonte_id', ids)
  if (error) log.warn('suivi illisible', { err: error.message })
  for (const x of data ?? []) m.set(x.refonte_id as string, { ...lireSuivi(x.suivi), telephone: (x.telephone as string | null) ?? null })
  return m
}
async function suivre(r: Refonte, c: Changement, qui: 'client' | 'jason'): Promise<Res> {
  const db = getServiceClient(), { data, error } = await db.from('refontes_clients').select('suivi').eq('refonte_id', r.id).maybeSingle()
  if (error || !data) return RATE
  const s = changerSuivi(lireSuivi(data.suivi), c, qui, new Date().toISOString(), randomBytes(6).toString('hex'))
  if ('erreur' in s) return { error: s.erreur }
  const { error: e2 } = await db.from('refontes_clients').update({ suivi: s }).eq('refonte_id', r.id)
  return e2 ? RATE : { ok: true }
}
export async function suivreJason(id: string, c: Changement): Promise<Res> {
  const r = await parId(id)
  return r?.paye_at ? suivre(r, c, 'jason') : { error: 'Commande inconnue.' }
}
/** Le client coche une étape ou écrit une demande depuis sa page */
export async function suivreClient(jeton: string, c: Changement): Promise<Res> {
  const r = await parJeton(jeton)
  if (!r?.paye_at || r.statut === 'remboursee' || r.retractation_at) return { error: 'Cette commande est fermée. Écris à contact@guidhote.fr.' }
  if (c.type === 'etape' && !c.fait) return { error: 'Écris-moi si tu t’es trompé.' }
  const res = await suivre(r, c, 'client')
  if ('ok' in res) await prevenir(r, c.type === 'demande' ? 'Nouvelle demande d’un client' : ETAPES_CLIENT[(c as { cle: keyof typeof ETAPES_CLIENT }).cle], c.type === 'demande' ? 'Le client t’a écrit depuis sa page de commande. Lis sa demande dans l’admin.' : 'Le client vient de le cocher sur sa page de commande.')
  return res
}
/** Photos envoyées après les réponses : ajoutées à la suite, et Jason est prévenu */
export async function ajouterPhotos(jeton: string, brutes: unknown): Promise<Res> {
  const r = await parJeton(jeton)
  if (!enCours(r)) return { error: 'Ton annonce est déjà prête. Envoie tes photos à contact@guidhote.fr.' }
  const db = getServiceClient(), { data: fichiers, error: eList } = await db.storage.from(BUCKET).list(r.id, { limit: PHOTOS_MAX * 3 })
  if (eList) return RATE
  const connus = new Set((fichiers ?? []).map(f => `${r.id}/${f.name}`)), deja = lirePhotos(r.photos)
  const neuves = lirePhotos(brutes).filter((p, i, t) => connus.has(p.chemin) && !deja.some(q => q.chemin === p.chemin) && t.findIndex(q => q.chemin === p.chemin) === i).slice(0, Math.max(0, PHOTOS_MAX - deja.length))
  if (!neuves.length) return { error: deja.length >= PHOTOS_MAX ? `Tu as déjà envoyé ${PHOTOS_MAX} photos.` : 'Les photos ne sont pas arrivées. Réessaie.' }
  const { data, error } = await db.from('refontes').update({ photos: [...deja, ...neuves] }).eq('id', r.id).in('statut', ['a_preparer', 'a_relire']).select('id')
  if (error || !data?.length) return RATE
  const mot = neuves.length > 1 ? `J’ai ajouté ${neuves.length} photos.` : 'J’ai ajouté une photo.'
  const note = await suivre(r, { type: 'demande', texte: mot }, 'client')
  if ('error' in note) log.warn('photos ajoutées, non notées', { numero: r.numero })
  await prevenir(r, 'Nouvelles photos d’un client', `${mot} Elles sont à la suite des autres dans l’admin.`)
  return { ok: true }
}
/** Jason écrit le premier : e-mail au client, et remarque visible sur sa page */
export async function remarquer(id: string, brut: string): Promise<Res> {
  const r = await parId(id), s = (await suivis([id])).get(id)
  if (!r?.paye_at || !s || r.statut === 'remboursee') return { error: 'Cette commande est fermée.' }
  const c: Changement = { type: 'remarque', texte: brut }, vu = changerSuivi(s, c, 'jason', new Date().toISOString(), '')
  if ('erreur' in vu) return { error: vu.erreur }
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...remarqueEmail({ prenom: r.client.prenom, url: urlCommande(r.jeton), texte: vu.demandes[vu.demandes.length - 1].texte }) })
  if (!env.ok) return { error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' }
  const res = await suivre(r, c, 'jason')
  return 'ok' in res ? res : { error: 'L’e-mail est parti, mais ta remarque n’est pas notée sur sa page.' }
}
/** Jason répond à une demande : e-mail au client, et réponse visible sur sa page */
export async function repondre(id: string, demande: string, brut: string): Promise<Res> {
  const r = await parId(id), s = (await suivis([id])).get(id), d = s?.demandes.find(x => x.id === demande)
  if (!r?.paye_at || !s || !d) return { error: 'Cette demande n’existe plus.' }
  const c: Changement = { type: 'repondre', id: demande, texte: brut }, vu = changerSuivi(s, c, 'jason', new Date().toISOString(), '')
  if ('erreur' in vu) return { error: vu.erreur }
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...reponseEmail({ prenom: r.client.prenom, url: urlCommande(r.jeton), question: d.texte, reponse: vu.demandes.find(x => x.id === demande)!.reponse! }) })
  if (!env.ok) return { error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' }
  const res = await suivre(r, c, 'jason')
  return 'ok' in res ? res : { error: 'L’e-mail est parti, mais ta réponse n’est pas notée sur sa page.' }
}
/** Commandes d'un membre connecté. `email` doit être son adresse confirmée, jamais une adresse tapée. */
export async function commandesDe(email: string): Promise<Refonte[]> {
  const { data, error } = await getServiceClient().from('refontes_clients').select('refonte_id').eq('email', email.trim().toLowerCase()).limit(20)
  if (error) throw new Error(error.message)
  if (!data?.length) return []
  const { data: l, error: e2 } = await getServiceClient().from('refontes').select(COLS).in('id', data.map(x => x.refonte_id)).neq('statut', 'attente_paiement').order('numero', { ascending: false })
  if (e2) throw new Error(e2.message)
  return (l ?? []).map(d => ligne(d)!)
}
/** Lien perdu : renvoyé seulement à l'adresse de la commande. La page ne dit jamais si une commande existe. */
export async function retrouver(brut: string): Promise<void> {
  const email = brut.trim().toLowerCase(), db = getServiceClient()
  const { data, error } = await db.from('refontes_clients').select('prenom, refontes!inner(numero, jeton, statut, lien, paye_at)').eq('email', email).neq('refontes.statut', 'attente_paiement').limit(20)
  if (error) { log.warn('commande introuvable', { err: error.message }); return }
  const l = (data ?? []).map(x => ({ prenom: x.prenom as string, r: (Array.isArray(x.refontes) ? x.refontes[0] : x.refontes) as unknown as Refonte })).filter(x => x.r).sort((a, b) => b.r.numero - a.r.numero)
  if (!l.length) return
  const env = await sendEmail({ to: email, categorie: 'refonte', ...retrouverEmail({ prenom: l[0].prenom, commandes: l.slice(0, 5).map(x => ({ numero: x.r.numero, url: urlCommande(x.r.jeton) })) }) })
  if (!env.ok) log.warn('lien non renvoyé', { err: env.error })
}
/** Jason relance en un clic : l'e-mail dépend de ce que le client doit faire */
export async function relancer(id: string): Promise<Res> {
  const r = await parId(id)
  if (!r?.paye_at) return { error: 'Commande inconnue.' }
  const db = getServiceClient(), s = (await suivis([id])).get(id)
  if (!s) return RATE
  const creation = r.lien === A_CREER, etat = { ...r, paye_at: r.paye_at, creation, invitation_at: await invitationEnvoyee(id) }, { cle } = prochaineAction(etat, s, parisToday())
  if (!peutRelancer(etat, s, parisToday())) return { error: 'Tu l’as déjà relancé aujourd’hui, ou ce n’est pas à lui d’agir.' }
  const x = { creation, prenom: r.client.prenom, url: urlCommande(r.jeton) }
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...(cle === 'photos' ? relanceEmail(x) : rappelEmail({ ...x, quoi: cle === 'valider' ? 'valider' : cle === 'cohote' ? 'cohote' : 'compte' })) })
  if (!env.ok) return { error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' }
  const quand = new Date().toISOString()
  const { telephone: _t, ...suivi } = s
  const { error } = await db.from('refontes_clients').update({ suivi: { ...suivi, relance_at: quand } }).eq('refonte_id', id)
  if (error) log.warn('relance non notée', { numero: r.numero, err: error.message })
  // La relance automatique des 3 jours ne double pas celle-ci
  if (cle === 'photos') await db.from('refontes').update({ relance_at: quand }).eq('id', id)
  return { ok: true }
}
/** Lien de parrainage Airbnb de Jason : privé, lu seulement par l'admin */
export async function lienParrainage(): Promise<string | null> {
  const { data, error } = await getServiceClient().from('refontes_reglages').select('lien_parrainage').eq('id', true).maybeSingle()
  return error ? null : lireParrainage(data?.lien_parrainage)
}
export async function enregistrerParrainage(brut: string): Promise<Res> {
  const lien = lireParrainage(brut)
  if (brut.trim() && !lien) return { error: 'Colle ton lien Airbnb complet : il commence par « https://www.airbnb.fr/ ».' }
  const { error } = await getServiceClient().from('refontes_reglages').update({ lien_parrainage: lien }).eq('id', true)
  return error ? RATE : { ok: true }
}
export async function envoyerPoint(id: string, texte: string): Promise<Res> {
  const r = await parId(id), point = texte.trim().slice(0, 3000)
  if (!r || r.statut !== 'livree' || r.point_at || r.retractation_at) return { error: 'Le point est déjà parti ou la commande n’est pas livrée.' }
  if (point.length < 30) return { error: 'Écris au moins une phrase.' }
  const db = getServiceClient()
  const { data, error } = await db.from('refontes').update({ point, point_at: new Date().toISOString() }).eq('id', id).is('point_at', null).select('id')
  if (error || !data?.length) return RATE
  const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...pointEmail({ prenom: r.client.prenom, url: urlCommande(r.jeton), point }) })
  if (!env.ok) { await db.from('refontes').update({ point_at: null }).eq('id', id); return { error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' } }
  return { ok: true }
}
export async function rembourser(id: string): Promise<Res> {
  const r = await parId(id)
  if (!r?.stripe_payment_intent || r.statut === 'remboursee') return { error: 'Rien à rembourser sur cette commande.' }
  try { await stripe.refunds.create({ payment_intent: r.stripe_payment_intent, metadata: { type: 'refonte', refonte_id: r.id } }, { idempotencyKey: `refonte-remb-${r.id}` }) } catch (e) {
    if ((e as { code?: string }).code !== 'charge_already_refunded') { log.error('remboursement', { err: String((e as Error).message) }); return { error: 'Stripe a refusé le remboursement. Regarde le solde de ton compte Stripe.' } }
  }
  return marquerRemboursee(r)
}
async function marquerRemboursee(r: Refonte): Promise<Res> {
  const { data, error } = await getServiceClient().from('refontes').update({ statut: 'remboursee', rembourse_at: new Date().toISOString() }).eq('id', r.id).neq('statut', 'remboursee').select('id')
  if (error) return { error: 'Remboursé chez Stripe, mais pas noté ici. Clique à nouveau : le client ne sera pas remboursé deux fois.' }
  if (data?.length) await sendEmail({ to: r.client.email, categorie: 'refonte', ...remboursementEmail({ prenom: r.client.prenom, numero: r.numero, prix: r.prix_cents }) })
  return { ok: true }
}
/** Remboursement total fait directement dans Stripe */
export async function remboursementStripe(c: Stripe.Charge): Promise<void> {
  if (c.metadata?.type !== 'refonte' || !c.metadata.refonte_id || !c.refunded) return
  const r = await parId(c.metadata.refonte_id)
  if (r) await marquerRemboursee(r)
}
export async function ouvrir(ouvert: boolean): Promise<Res> {
  const { error } = await getServiceClient().from('refontes_reglages').upsert({ id: true, ouvert, updated_at: new Date().toISOString() })
  return error ? RATE : { ok: true }
}

// ─── Une fois par jour (cron notifications-engine) ────────────────────

export async function tachesRefontes(now = new Date()): Promise<{ relances: number; purges: number }> {
  const db = getServiceClient(), jour = parisToday(now), out = { relances: 0, purges: 0 }
  // Paiements abandonnés : adresse et commande effacées après 7 jours
  await db.from('refontes').delete().eq('statut', 'attente_paiement').lt('created_at', new Date(now.getTime() - 7 * 86400_000).toISOString())
  for (const r of await toutes()) {
    if (r.livre_at || r.rembourse_at) {
      const fin = parisToday(new Date(r.livre_at ?? r.rembourse_at!))
      if (!r.photos_supprimees_at && jour > addDaysIso(fin, CONSERVATION_JOURS)) {
        const { data: f, error: e1 } = await db.storage.from(BUCKET).list(r.id, { limit: 500 })
        const { error } = e1 || !f?.length ? { error: e1 } : await db.storage.from(BUCKET).remove(f.map(x => `${r.id}/${x.name}`))
        if (!error) {
          await db.from('refontes').update({ photos_supprimees_at: now.toISOString() }).eq('id', r.id)
          await db.from('refontes_clients').update({ suivi: {}, telephone: null }).eq('refonte_id', r.id)
          out.purges++
        }
      }
    }
    if (r.statut === 'remboursee') continue
    if (r.retractation_at) { if (jour >= addDaysIso(parisToday(new Date(r.retractation_at)), 3)) await prevenir(r, 'Toujours à rembourser', `Le client attend ${euros(r.prix_cents)}.`); continue }
    if (r.statut === 'attend_client' && r.paye_at && !r.relance_at && jour >= addDaysIso(parisToday(new Date(r.paye_at)), 3)) {
      const env = await sendEmail({ to: r.client.email, categorie: 'refonte', ...relanceEmail({ creation: r.lien === A_CREER, prenom: r.client.prenom, url: urlCommande(r.jeton) }) })
      if (env.ok) { await db.from('refontes').update({ relance_at: now.toISOString() }).eq('id', r.id); out.relances++ }
    }
    if (r.recu_at && !r.livre_at && jour >= addDaysIso(limiteLivraison(r.recu_at), -1)) await prevenir(r, 'Refonte à livrer', `À livrer au plus tard le ${jourLong(limiteLivraison(r.recu_at))}. Après, le client peut demander son remboursement.`)
    if (r.feu_vert_at && !r.en_ligne_at && jour === addDaysIso(parisToday(new Date(r.feu_vert_at)), 2)) await prevenir(r, 'Toujours à mettre en ligne', 'Le client attend. Pas d’invitation reçue ? Écris-lui.')
    if (r.livre_at && !r.point_at && jour === jourDuPoint(r.livre_at)) await prevenir(r, 'Point à 30 jours à écrire', `Relis l’annonce en ligne, puis écris-lui ce que tu ajusterais : ${r.lien}`)
  }
  return out
}
