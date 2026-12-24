-- Lien de l'équipe de ménage séparé de l'export du calendrier (24/12/2026,
-- demande de Jason). Avant, le même code ouvrait les deux : l'équipe pouvait
-- lire l'export, avec le nom des voyageurs.
--
-- Rien n'est coupé : les comptes existants gardent leur code des deux côtés,
-- et l'export ouvert par ce code commun ne montre plus de nom
-- (ical_token_partage) jusqu'à ce que l'hôte crée un nouveau lien d'export.
-- Les nouveaux comptes ont deux codes différents dès le départ.
-- Rejouable : la copie n'est faite qu'à la création de la colonne.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'profiles' and column_name = 'menage_token'
  ) then
    alter table public.profiles add column menage_token uuid;
    alter table public.profiles add column if not exists ical_token_partage boolean not null default false;
    update public.profiles set menage_token = ical_token, ical_token_partage = true where ical_token is not null;
    alter table public.profiles alter column menage_token set default gen_random_uuid();
  end if;
end $$;

create index if not exists profiles_menage_token_idx on public.profiles (menage_token);
