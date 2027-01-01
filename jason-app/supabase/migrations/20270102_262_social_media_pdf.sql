-- Carrousels LinkedIn en document PDF (02/01/2027) : le stockage des visuels
-- des réseaux sociaux accepte aussi les PDF. Rejouable, rien n'est retiré.
update storage.buckets
set allowed_mime_types = array_append(allowed_mime_types, 'application/pdf')
where id = 'social-post-media'
  and allowed_mime_types is not null
  and not ('application/pdf' = any(allowed_mime_types));
