-- Réponse écrite pour un pro d'après tout l'échange (22/12/2026, Jason : « prends le
-- contexte du premier mail »). { objet, texte, conseil, ecrit_le } ; texte vide = ne pas
-- répondre, le conseil dit pourquoi. Périmée dès qu'un message plus récent arrive.
alter table public.outreach_contacts add column if not exists proposition jsonb;
