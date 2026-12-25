import { getProfile } from '@/lib/queries/profile'
// Titre dans l'en-tête du dashboard (avant, 29/09/2026 : un 2e Header complet
// était rendu dans la page, avec sa cloche et son menu, en plus de celui du layout)
import TitleSetter from '@/components/layout/TitleSetter'
import FormationView, { type InitialAnswer, type InitialAction } from '@/components/formations/FormationView'
import { createClient } from '@/lib/supabase/server'
import { getFormationDbContent, type FormationContent } from '@/lib/queries/formation-db-content'
import { checkFormationAccess } from '@/lib/queries/formation-access'
import PlanGate from '@/components/ui/PlanGate'
import FormationLockedPreview from '@/components/formations/FormationLockedPreview'
import { getFormationRelations } from '@/lib/formations/relations'
import { buildFormationMetadata, buildCourseSchema } from '@/lib/formations/seo'
import { ENCARTS_FIN } from '@/lib/ecosysteme/encarts'
import type { Metadata } from 'next'

/** Génère les Metadata Next.js pour une page formation */
export function buildFormationMetadataFromContent(
  slug: string,
  content: { title: string; description: string; duration: string; level: string; modules?: Array<{ title: string }> }
): Metadata {
  return buildFormationMetadata({
    slug,
    title: content.title,
    description: content.description,
    duration: content.duration,
    level: content.level,
    modules: content.modules,
  })
}

/**
 * Builds the JSX for a formation dashboard page.
 *
 * Before : 16 pages × 61 lignes copy-paste.
 * After  : chaque page.tsx ~10 lignes, tout est centralisé ici.
 *
 * Usage :
 * ```tsx
 * import { buildFormationPage } from '@/lib/queries/formation-page-data'
 * import { GMB_FORMATION } from './content'
 *
 * export default function Page() {
 *   return buildFormationPage({
 *     slug: 'google-my-business-lcd',
 *     headerTitle: 'Formation GMB',
 *     staticContent: GMB_FORMATION,
 *   })
 * }
 * ```
 */
export async function buildFormationPage({
  slug,
  headerTitle,
  staticContent,
}: {
  slug: string
  headerTitle: string
  staticContent: FormationContent
}) {
  const profile = await getProfile()
  const supabase = await createClient()

  const { data: formation } = await supabase
    .from('formations')
    .select('id')
    .eq('slug', slug)
    .single()

  const formationId = formation?.id ?? null
  const plan = profile?.plan ?? 'decouverte'

  // Access gate (Découverte plan = max 2 formations débloquées)
  if (formationId && profile?.userId) {
    const { allowed } = await checkFormationAccess(supabase, profile.userId, formationId, plan)
    if (!allowed) {
      // Phase 10, Preview enrichi : sommaire + social proof + reviews
      const [{ count: enrolledCount }, { count: completedCount }, { data: reviews }] = await Promise.all([
        supabase
          .from('user_formations')
          .select('user_id', { count: 'exact', head: true })
          .eq('formation_id', formationId),
        supabase
          .from('user_formations')
          .select('user_id', { count: 'exact', head: true })
          .eq('formation_id', formationId)
          .eq('progress', 100),
        supabase
          .from('formation_reviews')
          .select('rating, comment, display_name')
          .eq('formation_id', formationId)
          .eq('is_public', true)
          .order('created_at', { ascending: false })
          .limit(6),
      ])

      const reviewsList = (reviews ?? []) as Array<{ rating: number; comment: string | null; display_name: string | null }>
      const averageRating = reviewsList.length > 0
        ? reviewsList.reduce((sum, r) => sum + r.rating, 0) / reviewsList.length
        : null

      return (
        <>
          <TitleSetter title={headerTitle} />
          <FormationLockedPreview
            formationTitle={staticContent.title}
            formationDescription={staticContent.description}
            formationDuration={staticContent.duration}
            formationLevel={staticContent.level}
            modules={staticContent.modules}
            objectifs={staticContent.objectifs}
            enrolledCount={enrolledCount ?? 0}
            completedCount={completedCount ?? 0}
            reviewsCount={reviewsList.length}
            averageRating={averageRating}
            reviews={reviewsList.filter(r => r.comment)}
          />
        </>
      )
    }
  }

  // Progress existant de l'utilisateur (si déjà inscrit)
  let initialProgress: number | null = null
  let initialCompletedLessons: number[] = []
  let initialNotes: Record<string, string> = {}
  let initialBookmarks: number[] = []
  let initialVotes: Record<string, 1 | -1> = {}
  let initialAnswers: InitialAnswer[] = []
  let initialActions: InitialAction[] = []
  let initialObjectif: string | null = null
  let initialFavorite = false
  let firstLogementId: string | null = null
  if (formationId && profile?.userId) {
    const [{ data: uf }, { data: notes }, { data: bookmarks }, { data: votes }, answersRes, actionsRes, bilanRes, favRes, logRes] = await Promise.all([
      supabase
        .from('user_formations')
        .select('progress, completed_lessons')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId)
        .maybeSingle(),
      supabase
        .from('user_lesson_notes')
        .select('lesson_id, content')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId),
      supabase
        .from('user_lesson_bookmarks')
        .select('lesson_id')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId),
      supabase
        .from('lesson_feedback')
        .select('lesson_id, vote')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId),
      // Tables de la migration 196 : absentes = liste vide
      supabase
        .from('formation_answers')
        .select('lesson_id, question, correct')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId),
      supabase
        .from('formation_action_plans')
        .select('module_id, done_at, due_at')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId),
      // Objectif du bilan de départ : lecture à part (colonnes de la migration 196,
      // une erreur ici ne casse pas la lecture de la progression)
      supabase
        .from('user_formations')
        .select('objectif')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId)
        .maybeSingle(),
      supabase
        .from('user_formation_favorites')
        .select('formation_id')
        .eq('user_id', profile.userId)
        .eq('formation_id', formationId)
        .maybeSingle(),
      // Logement de l'hôte, choisi d'avance dans les actions qui mènent à Mes prix
      supabase
        .from('logements')
        .select('id')
        .eq('user_id', profile.userId)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle(),
    ])
    initialObjectif = (bilanRes.data as { objectif?: string | null } | null)?.objectif ?? null
    initialFavorite = !!favRes.data
    firstLogementId = (logRes.data as { id: string } | null)?.id ?? null
    initialAnswers = (answersRes.data ?? []) as InitialAnswer[]
    initialActions = (actionsRes.data ?? []) as InitialAction[]
    initialProgress = uf?.progress ?? null
    initialCompletedLessons = (uf?.completed_lessons as number[]) ?? []
    ;(notes ?? []).forEach((n: any) => { initialNotes[String(n.lesson_id)] = n.content as string })
    initialBookmarks = (bookmarks ?? []).map((b: any) => b.lesson_id as number)
    ;(votes ?? []).forEach((v: any) => { initialVotes[String(v.lesson_id)] = v.vote as 1 | -1 })
  }

  // Contenu : DB override statique si présent, sinon fallback statique
  const formationContent = await getFormationDbContent(formationId, staticContent)

  // Phase 4, Relations : articles blog + formations recommandées
  const relations = getFormationRelations(slug)

  // Pour les formations recommandées, on récupère leur titre depuis la DB
  let nextFormationsData: Array<{ slug: string; title: string; reason?: string }> = []
  if (relations.recommendedNext.length > 0) {
    const slugs = relations.recommendedNext.map(r => r.slug)
    const { data: nexts } = await supabase
      .from('formations')
      .select('slug, title')
      .in('slug', slugs)
      .eq('is_published', true)
    const titleBySlug = Object.fromEntries((nexts ?? []).map(n => [n.slug, n.title as string]))
    nextFormationsData = relations.recommendedNext
      .filter(r => titleBySlug[r.slug])
      .map(r => ({ slug: r.slug, title: titleBySlug[r.slug], reason: r.reason }))
  }

  // Phase 5, JSON-LD Course schema
  const courseJsonLd = buildCourseSchema({
    slug,
    title: formationContent.title,
    description: formationContent.description,
    duration: formationContent.duration,
    level: formationContent.level,
    modules: formationContent.modules?.map(m => ({ title: m.title })),
  })

  return (
    <>
      <TitleSetter title={headerTitle} />
      {/* JSON-LD pour les moteurs de recherche / partage social */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: courseJsonLd }}
      />
      <FormationView
        formation={formationContent}
        formationId={formationId}
        formationSlug={slug}
        initialProgress={initialProgress}
        initialCompletedLessons={initialCompletedLessons}
        initialNotes={initialNotes}
        initialBookmarks={initialBookmarks}
        initialVotes={initialVotes}
        initialAnswers={initialAnswers}
        initialActions={initialActions}
        initialObjectif={initialObjectif}
        initialFavorite={initialFavorite}
        firstLogementId={firstLogementId}
        relatedArticles={relations.articles}
        recommendedNext={nextFormationsData}
        currentUserId={profile?.userId ?? null}
        currentUserName={profile?.full_name?.split(' ')[0] ?? null}
        encartFin={ENCARTS_FIN[slug] ?? null}
      />
    </>
  )
}
