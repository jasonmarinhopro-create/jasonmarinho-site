-- Journal des échanges avec les pros (22/12/2026, Jason : « améliorer la partie
-- prospection, suivi avec toutes les statistiques »). Dates et sens seulement :
-- aucun texte, aucune adresse. Les e-mails automatiques des séquences n'y sont pas.

create table if not exists public.outreach_echanges (
  id bigint generated always as identity primary key,
  contact_id uuid not null references public.outreach_contacts(id) on delete cascade,
  sens text not null check (sens in ('recu', 'envoye')),
  at timestamptz not null,
  unique (contact_id, sens, at)
);
alter table public.outreach_echanges enable row level security;
grant select, insert, update, delete on public.outreach_echanges to service_role;
-- Aucune policy : lu et écrit seulement par le serveur (service role), après contrôle admin.

-- Point de départ : les dates déjà connues sur chaque contact
insert into public.outreach_echanges (contact_id, sens, at)
select id, 'recu', replied_at from public.outreach_contacts where replied_at is not null
union select id, 'recu', last_reply_at from public.outreach_contacts where last_reply_at is not null
union select id, 'envoye', my_reply_at from public.outreach_contacts where my_reply_at is not null
on conflict do nothing;
