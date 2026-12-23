-- Dates de fin des formations retrouvées (accord de Jason, 22/12/2026).
-- Formation à 100 % sans date : la date devient celle de la dernière leçon du
-- journal, seulement si TOUTES les leçons faites y figurent. Sinon la date
-- reste vide (l'attestation n'en affiche pas). Comptes admin non touchés.
-- Rejouable : ne remplace jamais une date existante.
with journal as (
  select user_id, formation_id, lesson_id, min(completed_at) as fait_le
  from public.user_lesson_completion_log
  group by user_id, formation_id, lesson_id
), fins as (
  select uf.user_id, uf.formation_id, max(j.fait_le) as fin
  from public.user_formations uf
  join public.profiles p on p.id = uf.user_id and p.role is distinct from 'admin'
  cross join lateral jsonb_array_elements_text(
    case when jsonb_typeof(uf.completed_lessons) = 'array' then uf.completed_lessons else '[]'::jsonb end
  ) as l(id)
  left join journal j
    on j.user_id = uf.user_id and j.formation_id = uf.formation_id and j.lesson_id::text = l.id
  where uf.progress >= 100 and uf.completed_at is null
  group by uf.user_id, uf.formation_id
  having bool_and(j.fait_le is not null)
)
update public.user_formations uf
set completed_at = f.fin
from fins f
where uf.user_id = f.user_id and uf.formation_id = f.formation_id and uf.completed_at is null;
