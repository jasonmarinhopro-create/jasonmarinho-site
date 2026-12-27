'use server'
// Actions de Mes messages (08/12/2026, refonte du 24/12/2026). Client
// utilisateur (RLS) : chaque hôte ne touche que ses lignes.
import { createClient } from '@/lib/supabase/server'
import { MOMENT_BY_KEY } from '@/lib/messages/sequence'
import { INFOS_PRATIQUES, lireHeure, type ChampLogement } from '@/lib/messages/champs'
import { estPerso, type TexteHote } from '@/lib/messages/textes'

type Res = { error?: string }

const cleValide = (m: string) => Object.prototype.hasOwnProperty.call(MOMENT_BY_KEY, m) || estPerso(m)
async function hote() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

export async function markMessageSent(reservationKey: string, moment: string, sent: boolean): Promise<Res> {
  if (!cleValide(moment) || !reservationKey || reservationKey.length > 300) return { error: 'Message inconnu' }
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  const q = sent
    ? supabase.from('message_sends').upsert({ user_id: user.id, reservation_key: reservationKey, moment }, { onConflict: 'user_id,reservation_key,moment' })
    : supabase.from('message_sends').delete().eq('user_id', user.id).eq('reservation_key', reservationKey).eq('moment', moment)
  const { error } = await q
  if (error) return { error: error.message }
  if (sent) await rappelRegle(supabase, user.id, `${reservationKey}|${moment}`)
  return {}
}

/** Message parti : la notification qui le rappelait passe en lue quand il n'en reste aucun dedans */
async function rappelRegle(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, id: string) {
  const { data } = await supabase.from('notifications').select('id, metadata')
    .eq('recipient_id', userId).eq('type', 'message_a_envoyer').is('read_at', null).limit(10)
  await Promise.all((data ?? []).map(n => {
    const ids = (n.metadata as { ids?: string[] } | null)?.ids ?? []
    if (!ids.includes(id)) return null
    const reste = ids.filter(x => x !== id)
    return supabase.from('notifications').update({ metadata: { ids: reste }, ...(reste.length ? {} : { read_at: new Date().toISOString() }) }).eq('id', n.id).eq('recipient_id', userId)
  }))
}

export async function saveMomentSetting(moment: string, enabled: boolean): Promise<Res> {
  if (!Object.prototype.hasOwnProperty.call(MOMENT_BY_KEY, moment)) return { error: 'Moment inconnu' }
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  // template_id n'est pas envoyé : un ancien choix reste en place
  const { error } = await supabase.from('message_moments').upsert({ user_id: user.id, moment, enabled, updated_at: new Date().toISOString() }, { onConflict: 'user_id,moment' })
  return error ? { error: error.message } : {}
}

const TEXTES_MAX = { titre: 80, contenu: 5000, contenu_en: 5000, contenu_pt: 5000, note: 1000 } as const

/** Un des 5 messages réécrit, ou un message ajouté. Seuls les champs reçus changent. */
export async function enregistrerTexte(cle: string, champs: Partial<Omit<TexteHote, 'cle'>>): Promise<Res> {
  if (!cleValide(cle)) return { error: 'Message inconnu' }
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  const row: Record<string, unknown> = { user_id: user.id, cle, updated_at: new Date().toISOString() }
  for (const k of Object.keys(TEXTES_MAX) as (keyof typeof TEXTES_MAX)[]) {
    const v = champs[k]
    if (v === undefined) continue
    if (v !== null && (typeof v !== 'string' || v.length > TEXTES_MAX[k])) return { error: 'Ce texte est trop long.' }
    row[k] = v?.trim() || null
  }
  if (estPerso(cle)) {
    if (champs.ancrage !== undefined) {
      const ok = (champs.ancrage === 'arrivee' || champs.ancrage === 'depart') && Number.isInteger(champs.decalage) && Math.abs(champs.decalage!) <= 30
      row.ancrage = ok ? champs.ancrage : null
      row.decalage = ok ? champs.decalage : null
    }
    if (typeof champs.actif === 'boolean') row.actif = champs.actif
    const { count } = await supabase.from('message_textes').select('cle', { count: 'exact', head: true }).eq('user_id', user.id).neq('cle', cle).like('cle', 'perso-%')
    if ((count ?? 0) >= 40) return { error: 'Tu as déjà 40 messages. Supprimes-en un pour en ajouter.' }
  }
  const { error } = await supabase.from('message_textes').upsert(row, { onConflict: 'user_id,cle' })
  return error ? { error: "Ce n'est pas enregistré. Réessaie dans un instant." } : {}
}

export async function supprimerTexte(cle: string): Promise<Res> {
  if (!estPerso(cle)) return { error: 'Message inconnu' }
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  const { error } = await supabase.from('message_textes').delete().eq('user_id', user.id).eq('cle', cle)
  return error ? { error: error.message } : {}
}

const DIRECTS: ChampLogement[] = ['adresse', 'wifi_nom', 'wifi_mdp', 'code_acces', 'heure_arrivee', 'heure_depart']

/** Garde une info du logement tapée dans un message. `remplacer` : l'hôte modifie la phrase exprès. */
export async function garderInfoLogement(logementId: string, champ: ChampLogement, valeur: string, remplacer = false): Promise<Res> {
  const v = String(valeur ?? '').trim().slice(0, 1000)
  if (!v && !remplacer) return {}
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  if (INFOS_PRATIQUES.includes(champ)) {
    const { data } = await supabase.from('logements').select('infos_pratiques').eq('id', logementId).eq('user_id', user.id).maybeSingle()
    if (!data) return { error: 'Logement introuvable' }
    const infos = (data.infos_pratiques ?? {}) as Record<string, unknown>
    if (infos[champ] && !remplacer) return {}
    const { error } = await supabase.from('logements').update({ infos_pratiques: { ...infos, [champ]: v } }).eq('id', logementId).eq('user_id', user.id)
    return error ? { error: error.message } : {}
  }
  if (!DIRECTS.includes(champ)) return { error: 'Info inconnue' }
  const val = champ.startsWith('heure') ? lireHeure(v) : v
  if (!val) return {}
  // Jamais par-dessus une info déjà écrite dans la fiche
  const { error } = await supabase.from('logements').update({ [champ]: val }).eq('id', logementId).eq('user_id', user.id).or(`${champ}.is.null,${champ}.eq.`)
  return error ? { error: error.message } : {}
}

/** « Ma version » d'un modèle du catalogue */
export async function enregistrerVersion(templateId: string, champs: { title?: string; content?: string; content_en?: string; content_pt?: string; notes?: string }): Promise<Res> {
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  if (Object.values(champs).some(v => v !== undefined && (typeof v !== 'string' || v.length > 5000))) return { error: 'Ce texte est trop long.' }
  const [{ data: modele }, { data: deja }] = await Promise.all([
    supabase.from('templates').select('id, title, content').eq('id', templateId).maybeSingle(),
    supabase.from('user_template_customizations').select('id').eq('user_id', user.id).eq('template_id', templateId).maybeSingle(),
  ])
  if (!modele) return { error: 'Modèle introuvable' }
  const v: Record<string, string | null> = {}
  if (champs.title?.trim()) v.title = champs.title.trim().slice(0, 120)
  if (champs.content?.trim()) v.content = champs.content.trim()
  if (champs.content_en !== undefined) v.content_en = champs.content_en.trim() || null
  if (champs.content_pt !== undefined) v.content_pt = champs.content_pt.trim() || null
  if (champs.notes !== undefined) v.notes = champs.notes.trim() || null
  const { error } = deja
    ? await supabase.from('user_template_customizations').update(v).eq('id', deja.id).eq('user_id', user.id)
    : await supabase.from('user_template_customizations').insert({ title: modele.title, content: modele.content, ...v, user_id: user.id, template_id: templateId })
  return error ? { error: error.message } : {}
}

export async function oublierVersion(templateId: string): Promise<Res> {
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  const { error } = await supabase.from('user_template_customizations').delete().eq('user_id', user.id).eq('template_id', templateId)
  return error ? { error: error.message } : {}
}

export async function mettreFavori(templateId: string, on: boolean): Promise<Res> {
  const { supabase, user } = await hote()
  if (!user) return { error: 'Non connecté' }
  const { error } = on
    ? await supabase.from('user_template_favorites').insert({ user_id: user.id, template_id: templateId })
    : await supabase.from('user_template_favorites').delete().eq('user_id', user.id).eq('template_id', templateId)
  return error && error.code !== '23505' ? { error: error.message } : {}
}
