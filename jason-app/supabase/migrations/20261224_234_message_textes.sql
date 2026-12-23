-- Mes messages (24/12/2026) : les 5 messages réécrits par l'hôte et ceux
-- qu'il ajoute. Rejouable.
create table if not exists public.message_textes (
  user_id uuid not null references auth.users(id) on delete cascade,
  -- une des 5 clés de la séquence, ou « perso-<uuid> »
  cle text not null check (char_length(cle) <= 60),
  titre text check (char_length(titre) <= 80),
  contenu text check (char_length(contenu) <= 5000),
  contenu_en text check (char_length(contenu_en) <= 5000),
  contenu_pt text check (char_length(contenu_pt) <= 5000),
  note text check (char_length(note) <= 1000),
  ancrage text check (ancrage in ('arrivee', 'depart')),
  decalage smallint check (decalage between -30 and 30),
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, cle)
);
alter table public.message_textes enable row level security;
drop policy if exists "message_textes_own" on public.message_textes;
create policy "message_textes_own" on public.message_textes
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on table public.message_textes from anon;
grant select, insert, update, delete on table public.message_textes to authenticated;
grant all on table public.message_textes to service_role;

-- Les 8 imprévus montrés en premier : textes courts, au vouvoiement.
update public.templates t set content = v.c, corps_en = coalesce(v.en, t.corps_en)
from (values
  ('Wi-Fi en panne'::text, E'Bonjour [Prénom],\n\nToutes mes excuses pour le Wi-Fi. Débranchez la box dix secondes, rebranchez-la, puis attendez trois minutes.\n\nSi ça ne revient pas, écrivez-moi, je m''en occupe.\n\n[Prénom hôte]', E'Hi [Prénom],\n\nSorry about the Wi-Fi. Please unplug the router for ten seconds, plug it back in, then wait three minutes.\n\nIf it still doesn''t work, message me and I''ll take care of it.\n\n[Prénom hôte]'),
  ('Confirmation late check-out accordé', E'Bonjour [Prénom],\n\nC''est d''accord pour un départ plus tard, jusqu''à [Nouvelle heure de départ].\n\nBonne fin de séjour,\n[Prénom hôte]', E'Hi [Prénom],\n\nA later check-out is fine, until [Nouvelle heure de départ].\n\nEnjoy the rest of your stay,\n[Prénom hôte]'),
  ('Plainte pour le bruit', E'Bonjour [Prénom],\n\nUn voisin me signale du bruit. Pouvez-vous baisser le son dès maintenant ?\n\nMerci de votre compréhension,\n[Prénom hôte]', E'Hi [Prénom],\n\nA neighbour has let me know about some noise. Could you please keep it down from now on?\n\nThank you for understanding,\n[Prénom hôte]'),
  ('Oubli d''effets personnels', E'Bonjour [Prénom],\n\nVous avez oublié ceci au logement : [Objet oublié]. Je le garde de côté.\n\nVoulez-vous repasser le prendre, ou que je vous l''envoie à vos frais ?\n\n[Prénom hôte]', E'Hi [Prénom],\n\nYou left this behind: [Objet oublié]. I''m keeping it safe.\n\nWould you like to pick it up, or shall I post it to you at your expense?\n\n[Prénom hôte]'),
  ('Problème chauffage / climatisation', E'Bonjour [Prénom],\n\nMerci de votre message, et toutes mes excuses pour ce problème de chauffage. Je cherche une solution tout de suite et je vous tiens au courant.\n\n[Prénom hôte]', E'Hi [Prénom],\n\nThank you for letting me know, and sorry about the heating. I''m working on it right now and will keep you posted.\n\n[Prénom hôte]'),
  ('Check-in Tardif', E'Bonjour [Prénom],\n\nPas de souci pour une arrivée tardive, tout est prêt.\n\nAdresse\n[Adresse]\n\nPour entrer\n[Comment on entre]\n\nMerci d''entrer sans bruit. Bonne route,\n[Prénom hôte]', E'Hi [Prénom],\n\nA late arrival is no problem, everything is ready.\n\nAddress\n[Adresse]\n\nGetting in\n[Comment on entre]\n\nPlease come in quietly. Safe travels,\n[Prénom hôte]'),
  ('Voyageur signale un dégât préexistant', E'Bonjour [Prénom],\n\nMerci de votre message. Pouvez-vous m''envoyer une photo ? Je vous dis ensuite ce qu''on fait.\n\n[Prénom hôte]', E'Hi [Prénom],\n\nThank you for telling me. Could you send me a photo? I''ll then let you know what we do next.\n\n[Prénom hôte]'),
  ('Demande d''avis après le séjour', E'Bonjour [Prénom],\n\nJ''espère que votre séjour s''est bien passé.\n\nSi vous avez une minute, un avis m''aiderait beaucoup, et guiderait les prochains voyageurs.\n\nÀ bientôt,\n[Prénom hôte]', null),
  ('Message de bienvenue à l''arrivée', E'Bonjour [Prénom],\n\nBienvenue ! J''espère que vous êtes bien installés. Le logement est à vous jusqu''au [Date départ].\n\nUne question ? Écrivez-moi ici.\n\nBon séjour,\n[Prénom hôte]', null),
  ('Prolongation de séjour', E'Bonjour [Prénom],\n\nAvec plaisir. Dites-moi combien de nuits vous voulez ajouter, je vérifie le calendrier et je vous réponds.\n\n[Prénom hôte]', E'Hi [Prénom],\n\nWith pleasure. Tell me how many nights you would like to add, I''ll check the calendar and get back to you.\n\n[Prénom hôte]')
) as v(titre, c, en)
where t.title = v.titre and t.category in ('probleme', 'extra', 'checkin', 'avis', 'bienvenue');

-- Fautes du passage au vouvoiement dans les autres modèles.
do $$
declare r record;
begin
  for r in select * from (values
    ('trouveras', 'trouverez'), ('ous arrives', 'ous arrivez'), ('ous repars', 'ous repartez'), ('attends 2 minutes', 'attendez 2 minutes'),
    ('appelle-moi', 'appelez-moi'), ('Appelle-moi', 'Appelez-moi'), ('saisis le code', 'saisissez le code'), ('ne le partage pas', 'ne le partagez pas'),
    ('dis-le moi', 'dites-le-moi'), ('revenir vers toi', 'revenir vers vous'), ('vous n''as pas', 'vous n''avez pas'), ('Tiens-moi', 'Tenez-moi'),
    ('Coupe l''eau', 'Coupez l''eau'), ('Tourne dans', 'Tournez dans'), ('remets-le', 'remettez-le'), ('vous méritais', 'vous méritiez'),
    ('compte sur toi', 'compte sur vous'), ('laisse simplement', 'laissez simplement'), ('contacte-moi', 'contactez-moi'),
    ('Vous peux arriver', 'Vous pouvez arriver'), ('vous ne peux pas', 'vous ne pouvez pas'), ('Bonne séjour', 'Bon séjour'),
    ('[Si fuite d''eau]', 'En cas de fuite d''eau :'), ('[Si problème électrique]', 'En cas de problème électrique :')
  ) as x(faux, juste) loop
    update public.templates set content = replace(content, r.faux, r.juste)
    where category not in ('facebook', 'airbnb', 'autre', 'conciergerie') and position(r.faux in content) > 0;
  end loop;
end $$;
update public.templates set corps_en = replace(replace(corps_en, '[If water leak]', 'In case of a water leak:'), '[If electrical issue]', 'In case of an electrical issue:')
where position('[If ' in coalesce(corps_en, '')) > 0;
