// Les posts programmés ne partent pas à la minute près. Passages qui publient
// les posts dus :
// - le cron Vercel /api/cron/social-dispatch, une fois par jour (vercel.json,
//   7 h UTC, plan Hobby) ;
// - depuis le 24/10/2026, le workflow « Réseaux sociaux » à 17 h 05 et
//   17 h 50 UTC (posts de la routine Community manager, prévus à 17 h UTC) ;
// - un second cron Vercel à 17 h 05 UTC (« ?soir=1 »), filet de secours : le
//   24/10/2026 le passage GitHub de 17 h 05 ne s'est pas déclenché et le
//   premier carrousel a dû partir à la main (Hobby : dans l'heure, pas à la
//   minute près) ;
// - un troisième à 11 h 05 UTC (« ?midi=1 ») pour les stories des jours sans
//   post, prévues à 11 h UTC (scripts/social/spec.mjs, STORY_HOUR_UTC).
// Un post prévu à 18 h (Paris) part donc vers 18 h 05, un post prévu à 21 h
// le lendemain matin. Garder ces horaires alignés sur vercel.json et
// .github/workflows/reseaux-sociaux.yml (test).
export const SOCIAL_DISPATCH_HOUR_UTC = 7
export const WORKFLOW_DISPATCH_UTC: Array<[number, number]> = [[17, 5], [17, 50]]
// Crons Vercel en plus de celui de 7 h (vercel.json, « ?midi=1 » et « ?soir=1 »)
export const VERCEL_EXTRA_UTC: Array<[number, number]> = [[11, 5], [17, 5]]

// Depuis le 18/11/2026 (migrations 194 et 213), pg_cron appelle la publication
// toutes les 15 minutes dès qu'un post est dû : c'est le passage qui compte,
// les autres restent des filets de secours (21/12/2026 : l'écran annonçait
// 12 h 05 pour un post LinkedIn de 9 h, qui part en réalité avant 9 h 15).
export const PG_CRON_EVERY_MIN = 15

/** Premier passage à partir de l'heure prévue (incluse) : le quart d'heure de pg_cron. */
export function nextDispatchRun(scheduled: Date): Date {
  const step = PG_CRON_EVERY_MIN * 60_000
  return new Date(Math.ceil(scheduled.getTime() / step) * step)
}

/** Ancien calcul (crons fixes seulement), gardé pour les tests des horaires de secours */
export function nextFixedDispatchRun(scheduled: Date, hourUtc = SOCIAL_DISPATCH_HOUR_UTC): Date {
  const slots: Array<[number, number]> = [[hourUtc, 0], ...VERCEL_EXTRA_UTC, ...WORKFLOW_DISPATCH_UTC]
  for (let day = 0; day < 2; day++) {
    const runs = slots
      .map(([h, m]) => new Date(Date.UTC(scheduled.getUTCFullYear(), scheduled.getUTCMonth(), scheduled.getUTCDate() + day, h, m, 0)))
      .filter(r => r.getTime() >= scheduled.getTime())
      .sort((a, b) => a.getTime() - b.getTime())
    if (runs.length) return runs[0]
  }
  return scheduled
}
