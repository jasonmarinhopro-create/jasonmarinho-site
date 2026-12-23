// Carte « 3 questions pour ne pas oublier » de l'Accueil (23/11/2026) :
// questions répondues il y a 7 jours ou plus, pas encore revues.
// Une seule lecture (formation_answers, index partiel) ; rien si la table
// manque ou s'il n'y a rien à revoir.
import { createClient } from '@/lib/supabase/server'
import { FORMATION_CONTENT_MAP } from '@/app/dashboard/admin/formations/[slug]/contentMap'
import { pickRevision, REVISION_DELAY_DAYS, type AnswerRow } from '@/lib/formations/revision'
import RevisionQuiz from './RevisionQuiz'

export interface RevisionNext { title: string; href: string }

// variant « hub » (Accueil en grille, 22/12/2026, Jason : « si c'est fait,
// quelle est la suite de ce bloc-là ? ») : jamais vide. Sans question à revoir,
// la carte dit quand arrivent les prochaines et propose la leçon suivante.
export default async function RevisionCard({ userId, variant = 'card', next = null }: { userId: string; variant?: 'card' | 'hub' | 'livre'; next?: RevisionNext | null }) {
  if (!userId) return null
  const supabase = await createClient()
  const since = new Date(Date.now() - REVISION_DELAY_DAYS * 24 * 3600 * 1000).toISOString()
  const { data, error } = await supabase
    .from('formation_answers')
    .select('formation_id, lesson_id, question, answered_at, formations(slug)')
    .eq('user_id', userId)
    .is('reviewed_at', null)
    .lte('answered_at', since)
    .order('answered_at', { ascending: true })
    .limit(30)
  if (error) return null
  const nextDue = variant === 'hub' ? await nextRevisionDate(supabase, userId, since) : null
  if (!data || data.length === 0) {
    return variant === 'hub' ? <RevisionQuiz questions={[]} variant="hub" next={next} nextDue={nextDue} /> : null
  }

  const map = new Map<string, { slug: string; content: (typeof FORMATION_CONTENT_MAP)[string] }>()
  for (const r of data as Array<{ formation_id: string; formations: { slug: string } | { slug: string }[] | null }>) {
    const f = Array.isArray(r.formations) ? r.formations[0] : r.formations
    const content = f ? FORMATION_CONTENT_MAP[f.slug] : undefined
    if (f && content) map.set(r.formation_id, { slug: f.slug, content })
  }
  const questions = pickRevision(data as AnswerRow[], map, new Date())
  if (questions.length === 0) {
    return variant === 'hub' ? <RevisionQuiz questions={[]} variant="hub" next={next} nextDue={nextDue} /> : null
  }
  return <RevisionQuiz questions={questions} variant={variant} next={next} nextDue={nextDue} />
}

/** Date à laquelle la plus ancienne réponse pas encore revue devient à revoir (null s'il n'y en a pas) */
async function nextRevisionDate(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, since: string): Promise<string | null> {
  const { data } = await supabase
    .from('formation_answers')
    .select('answered_at')
    .eq('user_id', userId)
    .is('reviewed_at', null)
    .gt('answered_at', since)
    .order('answered_at', { ascending: true })
    .limit(1)
  const first = (data as Array<{ answered_at: string }> | null)?.[0]?.answered_at
  if (!first) return null
  return new Date(new Date(first).getTime() + REVISION_DELAY_DAYS * 24 * 3600 * 1000).toISOString()
}
