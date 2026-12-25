// Carte « Trouver des voyageurs » de l'Accueil (22/12/2026, Jason : « mettre
// le petit texte à copier directement ici, ils peuvent même le modifier ») :
// le message de l'hôte (enregistré, sinon écrit à partir de sa fiche, 25/12/2026), ses dates libres et
// ses groupes rejoints. Chargée à part pour ne pas retarder la page.

import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { freeRanges, rangeLabel, type HubStayIn } from '@/lib/home/host-hub'
import { normNom } from '@/lib/logements/scope'
import { message, villeDeLAdresse, type LogementMessage } from '@/lib/voyageurs-direct/message'
import { propositionDans } from '@/lib/voyageurs-direct/nuits'
import { lireReglages, lienDirect } from './visibilite/_ui/donnees'
import { PostEditor, type PostLogement } from './HostHubClient'

interface LogementLu {
  id: string; nom: string | null; adresse: string | null; type_logement: string | null; capacite_max: number | null; nb_chambres: number | null; equipements: string[] | null
  prix_direct_nuit: number | null; numero_enregistrement: string | null; numero_al: string | null; pays: string | null; lien_driing: string | null; lien_site_direct: string | null
}
const VIDE: LogementLu = { id: '', nom: '', adresse: null, type_logement: null, capacite_max: null, nb_chambres: null, equipements: null, prix_direct_nuit: null, numero_enregistrement: null, numero_al: null, pays: null, lien_driing: null, lien_site_direct: null }

export default async function FindGuests({ author, userId, only, stays, today, groups, joinedCount }: {
  author: string
  userId: string
  /** Logement choisi dans le menu : les séjours reçus ne sont que les siens */
  only: string | null
  stays: HubStayIn[]
  today: string
  groups: Array<{ name: string; url: string }>
  joinedCount: number
}) {
  const supabase = await createClient()
  const [reglages, logRes, postsRes] = await Promise.all([
    lireReglages(supabase, userId),
    supabase.from('logements').select('id, nom, adresse, type_logement, capacite_max, nb_chambres, equipements, prix_direct_nuit, numero_enregistrement, numero_al, pays, lien_driing, lien_site_direct').eq('user_id', userId).order('nom'),
    supabase.from('user_facebook_posts').select('id, logement_id, content').eq('user_id', userId),
  ])
  const rows = ((logRes.data ?? []) as LogementLu[])
    .filter(l => !only || normNom(l.nom) === normNom(only))
  const posts = (postsRes.data ?? []) as Array<{ id: string; logement_id: string | null; content: string }>
  const logements: PostLogement[] = (rows.length > 0 ? rows : [VIDE]).map(l => {
    const post = posts.find(p => p.logement_id === (l.id || null))
    const libres = l.nom ? freeRanges(stays, l.nom, today).filter(r => r.from > today) : []
    const m: LogementMessage = {
      nom: l.nom ?? '', type: l.type_logement, ville: villeDeLAdresse(l.adresse), capacite: l.capacite_max, chambres: l.nb_chambres, equipements: l.equipements ?? [],
      prixDirect: l.prix_direct_nuit, lien: lienDirect(l), numero: ((l.pays ?? 'FR') === 'PT' ? l.numero_al : l.numero_enregistrement)?.trim() || null,
    }
    const dates = libres[0] ? propositionDans({ du: libres[0].from, au: libres[0].to }) : null
    return {
      id: l.id,
      nom: l.nom ?? 'Mon logement',
      postId: post?.id ?? null,
      lien: m.lien,
      text: post?.content ?? message(m, dates, 0, reglages.statut ?? null).replace('(tes dates)', 'en ce moment'),
      // Les premières nuits libres sont déjà dans le message
      free: (post ? libres : libres.slice(1)).map(r => rangeLabel(r.from, r.to)),
    }
  })

  return (
    <>
      <PostEditor author={author} logements={logements} groups={groups} empty={rows.length === 0 && posts.length === 0} />
      <Link href="/dashboard/visibilite" prefetch={false} className="hh-note hh-int">
        {joinedCount > 0 ? 'Remplir mes nuits libres' : 'Choisir mes nuits et mon premier groupe'}
      </Link>
    </>
  )
}
