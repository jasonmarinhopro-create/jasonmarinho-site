-- Compteur de copies des modèles (05/12/2026, demande de Jason) : une copie
-- comptée une seule fois par compte et par modèle. Avant, chaque appel à
-- increment_copy_count ajoutait 1, sans limite : un compte pouvait gonfler
-- le compteur d'un modèle en boucle.
--
-- La table template_copies garde qui a déjà copié quel modèle. Personne ne
-- la lit ni ne l'écrit directement (RLS active, aucune règle) : seule la
-- fonction, en SECURITY DEFINER, y écrit. Les compteurs actuels ne sont pas
-- modifiés ; seules les copies à venir sont dédoublonnées.

create table if not exists public.template_copies (
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id uuid not null references public.templates(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, template_id)
);
alter table public.template_copies enable row level security;
revoke all on public.template_copies from public, anon, authenticated;
grant all on public.template_copies to service_role;
create index if not exists template_copies_template_idx on public.template_copies (template_id);

create or replace function public.increment_copy_count(template_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_new int;
begin
  -- Sans compte : rien (la fonction n'est de toute façon pas ouverte à anon)
  if v_user is null then
    return;
  end if;
  insert into public.template_copies (user_id, template_id)
  values (v_user, increment_copy_count.template_id)
  on conflict do nothing;
  get diagnostics v_new = row_count;
  -- Première copie de ce modèle par ce compte seulement
  if v_new = 1 then
    update public.templates t
    set copy_count = t.copy_count + 1
    where t.id = increment_copy_count.template_id;
  end if;
end;
$$;

revoke execute on function public.increment_copy_count(uuid) from public, anon;
grant execute on function public.increment_copy_count(uuid) to authenticated, service_role;
