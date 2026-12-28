-- Fiches à revendiquer (28/12/2026, Jason : « suis bien le parcours de A à Z ») :
-- 1. même entreprise, autre établissement : le SIREN et le métier suffisent (avant : SIRET exact) ;
-- 2. fiche retirée faute de réponse (« expire ») : une inscription tardive la marque aussi revendiquée.
-- Une fiche retirée par le pro lui-même ne change pas. Rejouable.

create or replace function public.revendiquer_fiche_par_siret() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.type = 'siret' then
    update public.pros_non_revendiques
       set statut = 'revendique', fiche_id = coalesce(new.fiche_id, fiche_id), revendique_at = now(),
           retire_at = null, retrait_origine = null, updated_at = now()
     where left(siret, 9) = left(new.valeur, 9)
       and (siret = new.valeur or metier = new.fiche_kind)
       and (statut = 'visible' or (statut = 'retire' and retrait_origine = 'expire'));
  end if;
  return new;
end $$;

revoke execute on function public.revendiquer_fiche_par_siret() from public, anon, authenticated;
grant execute on function public.revendiquer_fiche_par_siret() to service_role;
