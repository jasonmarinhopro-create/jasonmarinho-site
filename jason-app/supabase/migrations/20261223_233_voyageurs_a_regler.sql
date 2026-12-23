-- Mes voyageurs : ce que l'hôte a passé dans « À régler » (23/12/2026,
-- demande de Jason : « c'est fait » ou « je ne peux pas vérifier »).
-- Ex. {"contact":"impossible","nationalite":"inconnue","signale":"vu:degradation"}
-- Droits et RLS : ceux de la table. Rejouable.
alter table public.voyageurs add column if not exists a_regler jsonb not null default '{}'::jsonb;

-- Fiche complète d'un voyageur (même jour) : bilan de chaque séjour, rappel
-- d'invitation, fiches au même nom dites différentes. Forme : lib/voyageurs/fiche.ts.
alter table public.voyageurs add column if not exists suivi jsonb not null default '{}'::jsonb;

-- Réunir deux fiches de la même personne, tout ou rien. Droits de l'appelant
-- (RLS) et propriétaire vérifié : jamais les voyageurs d'un autre hôte.
create or replace function public.fusionner_voyageurs(p_garde uuid, p_autre uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  moi uuid := auth.uid();
  g public.voyageurs%rowtype;
  a public.voyageurs%rowtype;
begin
  if moi is null or p_garde = p_autre then raise exception 'demande_invalide'; end if;
  select * into g from public.voyageurs where id = p_garde and user_id = moi for update;
  if not found then raise exception 'introuvable'; end if;
  select * into a from public.voyageurs where id = p_autre and user_id = moi for update;
  if not found then raise exception 'introuvable'; end if;
  if g.checkin_completed_at is not null and a.checkin_completed_at is not null then
    raise exception 'deux_checkins';
  end if;

  update public.sejours set voyageur_id = p_garde where voyageur_id = p_autre and user_id = moi;
  update public.contracts set voyageur_id = p_garde where voyageur_id = p_autre and user_id = moi;
  update public.guest_declarations set voyageur_id = p_garde where voyageur_id = p_autre and user_id = moi;
  update public.checkin_companions set voyageur_id = p_garde where voyageur_id = p_autre and user_id = moi;
  -- Avant la mise à jour : le lien d'arrivée est unique
  delete from public.voyageurs where id = p_autre and user_id = moi;

  update public.voyageurs set
    email = coalesce(nullif(g.email, ''), a.email),
    telephone = coalesce(nullif(g.telephone, ''), a.telephone),
    nationalite = coalesce(g.nationalite, a.nationalite),
    source = coalesce(g.source, a.source),
    notes = nullif(concat_ws(E'\n', nullif(g.notes, ''), nullif(a.notes, '')), ''),
    tags = (select coalesce(array_agg(distinct t), '{}') from unnest(coalesce(g.tags, '{}') || coalesce(a.tags, '{}')) t),
    preferences = (select coalesce(array_agg(distinct t), '{}') from unnest(coalesce(g.preferences, '{}') || coalesce(a.preferences, '{}')) t),
    note_privee = coalesce(g.note_privee, a.note_privee),
    date_naissance = coalesce(g.date_naissance, a.date_naissance),
    lieu_naissance = coalesce(g.lieu_naissance, a.lieu_naissance),
    adresse = coalesce(g.adresse, a.adresse),
    code_postal = coalesce(g.code_postal, a.code_postal),
    ville = coalesce(g.ville, a.ville),
    pays = coalesce(g.pays, a.pays),
    id_verifie = coalesce(g.id_verifie, false) or coalesce(a.id_verifie, false),
    id_type = coalesce(g.id_type, a.id_type),
    id_url = coalesce(g.id_url, a.id_url),
    id_numero = coalesce(g.id_numero, a.id_numero),
    id_pays_emetteur = coalesce(g.id_pays_emetteur, a.id_pays_emetteur),
    bloque = coalesce(g.bloque, false) or coalesce(a.bloque, false),
    bloque_motif = coalesce(g.bloque_motif, a.bloque_motif),
    checkin_token = case when a.checkin_completed_at is not null then a.checkin_token else coalesce(g.checkin_token, a.checkin_token) end,
    checkin_sent_at = case when a.checkin_completed_at is not null then a.checkin_sent_at else coalesce(g.checkin_sent_at, a.checkin_sent_at) end,
    checkin_completed_at = coalesce(g.checkin_completed_at, a.checkin_completed_at),
    checkin_signature = coalesce(g.checkin_signature, a.checkin_signature),
    checkin_expected_count = coalesce(g.checkin_expected_count, a.checkin_expected_count),
    suivi = a.suivi || g.suivi || jsonb_build_object('bilans', coalesce(a.suivi->'bilans', '{}'::jsonb) || coalesce(g.suivi->'bilans', '{}'::jsonb)),
    created_at = least(g.created_at, a.created_at),
    updated_at = now()
  where id = p_garde and user_id = moi;
end;
$$;
revoke all on function public.fusionner_voyageurs(uuid, uuid) from public, anon;
grant execute on function public.fusionner_voyageurs(uuid, uuid) to authenticated;
