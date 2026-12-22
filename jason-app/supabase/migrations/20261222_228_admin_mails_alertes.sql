-- Onglet Mails de l'admin (22/12/2026, Jason : « des notifications juste pour moi »).
-- Alertes par personne (il y a plusieurs admins : rien n'est envoyé sans ce réglage)
-- et état de la dernière vérification. Aucun contenu d'e-mail ici.

create table if not exists public.admin_mail_alertes (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  actif boolean not null default true,
  updated_at timestamptz not null default now()
);
create table if not exists public.admin_mail_etat (
  id int primary key default 1 check (id = 1),
  verifie_at timestamptz,
  gmail_ok_at timestamptz,
  gmail_erreur text
);
insert into public.admin_mail_etat (id) values (1) on conflict do nothing;

alter table public.admin_mail_alertes enable row level security;
alter table public.admin_mail_etat enable row level security;
grant select, insert, update, delete on public.admin_mail_alertes to service_role;
grant select, insert, update, delete on public.admin_mail_etat to service_role;
-- Aucune policy : lus et écrits par le serveur seulement, après contrôle admin.
