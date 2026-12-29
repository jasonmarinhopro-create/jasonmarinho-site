-- 29/12/2026 : annonces Airbnb, espace client : date de la préparation et corrections après l'envoi. Rejouable.
alter table public.refontes add column if not exists prepare_at timestamptz;
-- [{at, quoi: ['titre', …]}] : ce que Jason a changé une fois l'annonce envoyée
alter table public.refontes add column if not exists corrections jsonb not null default '[]';
-- Date posée par la base : le brouillon est rangé directement ici, sans passer par l'app
create or replace function public.refonte_date_preparation() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.statut = 'a_relire' and new.prepare_at is null then new.prepare_at := now(); end if;
  return new;
end $$;
revoke all on function public.refonte_date_preparation() from public, anon, authenticated;
drop trigger if exists refonte_date_preparation on public.refontes;
create trigger refonte_date_preparation before update on public.refontes for each row execute function public.refonte_date_preparation();
notify pgrst, 'reload schema';
