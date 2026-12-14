-- Fiches non revendiquées : retrait automatique (14/12/2026, Jason : « sinon on va avoir plein de déchets »).
-- expire_le = date du premier e-mail de revendication + 14 jours (posée à l'envoi). Passée cette date,
-- la fiche n'est plus montrée (site et app), puis passe en « retire » / « expire » et son SIREN n'est
-- jamais réimporté. Sans e-mail (pas d'adresse utilisable, contact qui avait déjà répondu) : 30 jours
-- après la création. Rejouable.
alter table public.pros_non_revendiques add column if not exists expire_le timestamptz;
create index if not exists pros_non_revendiques_expire on public.pros_non_revendiques (expire_le) where statut = 'visible';
