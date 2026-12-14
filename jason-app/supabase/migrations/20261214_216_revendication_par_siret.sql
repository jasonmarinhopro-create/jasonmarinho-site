-- Fiches non revendiquées (14/12/2026, Jason : « la fiche s'attache automatiquement ? ») :
-- dès qu'un SIRET vérifié est enregistré pour une fiche de pro (inscription du site,
-- « Créer ma fiche » du tableau de bord, SIRET changé dans Ma fiche : tous passent par
-- pro_identifiants), la ligne non revendiquée qui porte ce SIRET est marquée revendiquée,
-- rattachée à la fiche et quitte la page de ville. Rejouable.

create or replace function public.revendiquer_fiche_par_siret() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.type = 'siret' then
    update public.pros_non_revendiques
       set statut = 'revendique', fiche_id = coalesce(new.fiche_id, fiche_id), revendique_at = now(), updated_at = now()
     where siret = new.valeur and statut = 'visible';
  end if;
  return new;
end $$;

revoke execute on function public.revendiquer_fiche_par_siret() from public, anon, authenticated;
grant execute on function public.revendiquer_fiche_par_siret() to service_role;

drop trigger if exists pro_identifiants_revendication on public.pro_identifiants;
create trigger pro_identifiants_revendication
  after insert or update of valeur, fiche_id on public.pro_identifiants
  for each row execute function public.revendiquer_fiche_par_siret();

-- Rattrapage : SIRET déjà enregistrés
update public.pros_non_revendiques n
   set statut = 'revendique', fiche_id = coalesce(i.fiche_id, n.fiche_id), revendique_at = now(), updated_at = now()
  from public.pro_identifiants i
 where i.type = 'siret' and i.valeur = n.siret and n.statut = 'visible';
