-- Demandes verrouillées des comptes gratuits (06/12/2026, validé par Jason).
-- Un pro gratuit qui a déjà utilisé sa demande offerte reçoit seulement un aperçu
-- (ville, catégorie, type de logement, date souhaitée). Les coordonnées de l'hôte
-- ne sont JAMAIS écrites dans sa table « Demandes reçues », qu'il peut lire par
-- l'API : elles attendent dans contacts_coordonnees (aucun droit pour les comptes
-- connectés ou anonymes) et n'en sortent qu'au paiement, par debloquer_demandes()
-- appelée par le webhook Stripe. Déblocage : demandes de moins de 30 jours que
-- l'hôte n'a pas fermées. Rejouable.

-- 1. Lignes « Demandes reçues » : verrou, lien vers la demande, aperçu
do $$
declare t text; fk text;
begin
  foreach t in array array['photographer_contacts', 'cleaner_contacts', 'depannage_contacts'] loop
    fk := case t when 'photographer_contacts' then 'photographer_id' when 'cleaner_contacts' then 'cleaner_id' else 'depannage_id' end;
    execute format('alter table public.%I alter column contact_email drop not null', t);
    execute format('alter table public.%I add column if not exists verrouillee boolean not null default false', t);
    execute format('alter table public.%I add column if not exists demande_id uuid references public.demandes_hotes(id) on delete set null', t);
    execute format('alter table public.%I add column if not exists apercu jsonb', t);
    -- Garde-fou en base : une ligne verrouillée ne peut contenir ni e-mail, ni nom, ni téléphone, ni message
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_verrou_sans_coordonnees');
    execute format($f$alter table public.%I add constraint %I check (
      not verrouillee or (contact_email is null and contact_name is null and contact_phone is null and message is null))$f$,
      t, t || '_verrou_sans_coordonnees');
    -- Une demande arrive une seule fois chez un même pro
    execute format('create unique index if not exists %I on public.%I (%I, demande_id) where demande_id is not null', t || '_demande_unique', t, fk);
    -- Le pro garde la main sur le statut et ses notes, pas sur le verrou ni l'aperçu
    execute format('drop trigger if exists %I on public.%I', 'jm_guard_' || t || '_update', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.jm_guard_columns(%L, %L, %L, %L, %L)',
      'jm_guard_' || t || '_update', t, 'verrouillee', 'demande_id', 'apercu', fk, 'created_at');
  end loop;
end $$;

-- 2. Coordonnées en attente (serveur seulement)
create table if not exists public.contacts_coordonnees (
  kind text not null check (kind in ('photographer', 'cleaner', 'depannage')),
  contact_id uuid not null,
  demande_id uuid references public.demandes_hotes(id) on delete cascade,
  contact_email text not null,
  contact_name text,
  contact_phone text,
  message text,
  created_at timestamptz not null default now(),
  primary key (kind, contact_id)
);
alter table public.contacts_coordonnees enable row level security;
revoke all on public.contacts_coordonnees from anon, authenticated;

-- 3. Aperçus envoyés pour chaque demande (3 au plus, décision de Jason)
alter table public.demandes_hotes add column if not exists apercus_to jsonb not null default '[]'::jsonb;

-- 4. Déblocage au paiement : copie les coordonnées dans les lignes verrouillées
-- encore valables (moins de 30 jours, demande non fermée), puis les efface d'ici.
create or replace function public.debloquer_demandes(p_kind text, p_pro uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  t text; fk text; n integer;
begin
  if p_kind = 'photographer' then t := 'photographer_contacts'; fk := 'photographer_id';
  elsif p_kind = 'cleaner' then t := 'cleaner_contacts'; fk := 'cleaner_id';
  elsif p_kind = 'depannage' then t := 'depannage_contacts'; fk := 'depannage_id';
  else raise exception 'métier inconnu';
  end if;

  execute format($f$
    with ok as (
      select c.id, k.contact_email, k.contact_name, k.contact_phone, k.message
      from public.%I c
      join public.contacts_coordonnees k on k.kind = $1 and k.contact_id = c.id
      left join public.demandes_hotes d on d.id = c.demande_id
      where c.%I = $2 and c.verrouillee
        and c.created_at > now() - interval '30 days'
        and (d.id is null or (d.status <> 'close' and d.host_closed_at is null))
    ), maj as (
      update public.%I c set verrouillee = false, contact_email = ok.contact_email, contact_name = ok.contact_name,
        contact_phone = ok.contact_phone, message = ok.message
      from ok where c.id = ok.id
      returning c.id
    )
    delete from public.contacts_coordonnees k using maj where k.kind = $1 and k.contact_id = maj.id
  $f$, t, fk, t) using p_kind, p_pro;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.debloquer_demandes(text, uuid) from public, anon, authenticated;
grant execute on function public.debloquer_demandes(text, uuid) to service_role;
