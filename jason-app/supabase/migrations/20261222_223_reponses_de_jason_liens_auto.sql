-- Qui a écrit en dernier, et liens vers guidhote.fr en automatique (22/12/2026).
-- Jason : « j'ai répondu à tout le monde, tu n'arrives pas à savoir si moi j'ai
-- répondu » et « dans la partie liens, tu automatises tout ».

alter table public.outreach_contacts add column if not exists last_reply_at timestamptz;
alter table public.outreach_contacts add column if not exists last_reply_message_id text;
alter table public.outreach_contacts add column if not exists my_reply_at timestamptz;
alter table public.outreach_contacts add column if not exists rappel_at timestamptz;

alter table public.backlink_cibles add column if not exists outreach_contact_id uuid references public.outreach_contacts(id) on delete set null;
alter table public.backlink_cibles add column if not exists email_cherche_le date;
alter table public.backlink_cibles drop constraint if exists backlink_cibles_statut_check;
alter table public.backlink_cibles add constraint backlink_cibles_statut_check
  check (statut in ('a_contacter', 'contacte', 'a_repondu', 'lien_obtenu', 'refuse', 'sans_reponse', 'ecarte'));
create index if not exists backlink_cibles_contact_idx on public.backlink_cibles (outreach_contact_id);
