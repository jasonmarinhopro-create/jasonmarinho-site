-- Enregistrements de la voix de Jason pour ses vidéos YouTube (22/12/2026).
-- Bucket PRIVÉ, sans aucune règle d'accès : seul le service role (actions admin
-- et workflow de fabrication) peut lire ou écrire. Jamais d'adresse publique.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voix-privee', 'voix-privee', false, 20971520,
  array['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/aac', 'audio/x-m4a'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
