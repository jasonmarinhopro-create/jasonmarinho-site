-- « Messages à envoyer » (08/12/2026) : l'app propose chaque jour le message
-- de la séquence à envoyer à chaque voyageur. Rejouable.
--
-- message_moments : réglages de l'hôte par moment de la séquence (coupé ou
-- modèle choisi). Aucune ligne = séquence conseillée, activée par défaut.
create table if not exists public.message_moments (
  user_id uuid not null references auth.users(id) on delete cascade,
  moment text not null,
  enabled boolean not null default true,
  template_id uuid references public.templates(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (user_id, moment)
);
alter table public.message_moments enable row level security;
drop policy if exists "message_moments_own" on public.message_moments;
create policy "message_moments_own" on public.message_moments
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on table public.message_moments to authenticated;
grant all on table public.message_moments to service_role;

-- message_sends : « C'est envoyé », par séjour (clé logement + date d'arrivée,
-- stable quelle que soit la source : contrat, séjour ou calendrier importé).
create table if not exists public.message_sends (
  user_id uuid not null references auth.users(id) on delete cascade,
  reservation_key text not null,
  moment text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, reservation_key, moment)
);
create index if not exists message_sends_user_sent_idx on public.message_sends (user_id, sent_at desc);
alter table public.message_sends enable row level security;
drop policy if exists "message_sends_own" on public.message_sends;
create policy "message_sends_own" on public.message_sends
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on table public.message_sends to authenticated;
grant all on table public.message_sends to service_role;
