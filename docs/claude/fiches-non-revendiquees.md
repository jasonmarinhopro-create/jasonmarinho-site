# Fiches non revendiquées (pros pas encore inscrits)

Partie de la documentation interne (index : CLAUDE.md à la racine). Ouvert le 14/12/2026.

## Décisions de Jason (14/12/2026)

- Référencer des pros pas encore inscrits avec leurs seules informations publiques, puis leur écrire pour qu'ils revendiquent leur fiche (inscription gratuite, puis abonnement éventuel).
- « Commence par 2 ou 3 villes en lignes simples » : Paris, Lyon, Nice (`VILLES_PILOTES`, `lib/revendication/rules.ts`), choisies parce que la prospection y a déjà le plus de contacts.
- « Je veux un beau mail rassurant avec la signature et ma tête » : 2 e-mails (J0, J+7), boutons, signature avec photo.
- Aucun e-mail sans son accord : séquences installées EN PAUSE, Jason les active lui-même après avoir relu l'aperçu.

## Cadre légal (recherche du 14/12/2026, extraits des pages officielles : cnil.fr bloqué depuis les sessions Claude, à relire en entier si l'accès est ouvert)

- **Annuaire fait de données publiques** : intérêt légitime possible sans consentement, si pas d'atteinte disproportionnée ; avec des avis, le consentement « pourrait être nécessaire » → jamais d'avis ni de note. Information individuelle par e-mail si on a l'adresse, publique sinon (section `#annuaire-public` de `/politique-de-confidentialite`). Opposition sans justification favorisée par la CNIL → retrait immédiat. Certains juges ont exigé un consentement préalable : risque faible mais réel.
  > Source : [CNIL, annuaires en ligne](https://www.cnil.fr/fr/reutilisation-de-donnees-par-des-annuaires-en-ligne-quels-droits-pour-les-professionnels-concernes) · [CNIL, synthèse de la consultation](https://www.cnil.fr/sites/cnil/files/2024-06/consultation_sur_les_fiches_pratiques_ouverture_et_reutilisation_de_donnees_publiquement_accessibles_synthese_des_contributions.pdf)
- **SIRENE** : une unité en diffusion partielle (statut P) ne doit être ni rediffusée en entier, ni prospectée ; au réutilisateur de vérifier le statut le plus récent → refus si `diffusionPartielle` (API Sirene 3.11, `interrogerSirene`).
  > Source : [data.gouv.fr, API Sirene](https://www.data.gouv.fr/dataservices/api-sirene-dont-unites-a-diffusion-partielle) · [INSEE](https://www.insee.fr/fr/information/6790269?question=sont-informations-diffusees-lesquelles-pouvez-exercer-droit-d-opposition)
- **E-mails B2B** : sans consentement si l'offre concerne le métier, information et opposition simple ; adresses génériques (contact@) = personnes morales ; jamais d'adresse reconstituée (prenom.nom@).
  > Source : [CNIL, reconstitution d'adresses](https://cnil.fr/fr/reconstitution-adresses-professionnelles-quel-cadre) · [CNIL, prospection](https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique-sms-mms-et-automate-dappel)
- **Google Places : interdit** pour les fiches (pas de stockage hors `place_id`, clause « No Re-Creating » qui vise les annuaires). Aucune donnée Google dans `pros_non_revendiques`. L'import Google de la prospection (`searchGooglePlaces`) garde nom, site et téléphone dans `outreach_contacts` : à revoir à part.
  > Source : [Google Maps Platform Terms](https://cloud.google.com/maps-platform/terms) · [Service Specific Terms](https://cloud.google.com/maps-platform/terms/maps-service-terms)

## Comment ça marche

- **Base** (migration `20261214_215`, service role seulement, sonde santé) : `pros_non_revendiques` (métier, nom, ville, `ville_slug`, SIRET jamais affiché, site, contact de prospection, statut `visible` / `retire` / `revendique`, `public_id` court pour la page, `claim_token` pour l'e-mail) et `pros_non_revendiques_retraits` (SIREN jamais réimportés).
- **Import** (`importerVille`, `lib/revendication/service.ts`) : seulement les contacts de prospection de la ville (site et e-mail publiés par le pro, adresse du domaine du site, ni sortis ni inscrits). Fiche créée seulement si le site du pro publie un SIRET (`findSiretOnSite`, clé de Luhn), actif, en diffusion complète, d'activité cohérente avec le métier (`activiteCoherente`), jamais retiré, sans compte pro (`pro_identifiants`). Tout pro écarté (sans SIRET, fermé, diffusion partielle, autre activité, INSEE indisponible) : ligne `retire` avec `retrait_origine = ecarte_<motif>`, jamais affichée ni réexaminée (avant le correctif du 14/12, les écartés revenaient en tête de file à chaque appel). 5 contacts par appel, 2,1 s entre deux appels INSEE (limite de 30 par minute). Premier import du 14/12 : 18 fiches visibles (Lyon 7, Nice 5, Paris 6).
- **Historique Google** : la Search Console de l'app lit `sc-domain:guidhote.fr` depuis la bascule ; `?domaine=ancien` de `/api/ops/pros-chiffres` (mode `chiffres-<métier>-<ville>-ancien` du workflow « Annuaire des pros ») lit `sc-domain:jasonmarinho.com`.
- **Pages de ville** (`scripts/inject-pros-non-revendiques.mjs`, dans `build-site.sh`) : bloc `NON-REVENDIQUES` avant `DEMANDE:START`, lignes en 2 colonnes (1 sur téléphone) : nom, activité, ville, étiquette « Fiche non revendiquée », bouton « C'est vous ? ». Pas de lien vers le site du pro (les fiches gratuites le masquent aussi). Pages jamais en noindex. Erreur Supabase = pages inchangées. Petit script : `GET app/api/public/fiches-visibles?ville=` masque tout de suite une fiche retirée ; le HTML suit à la mise en ligne de la nuit.
- **Page « C'est vous ? »** (`app/fiche-pro/[id]`, hors middleware, noindex) : aperçu exact de la ligne, « Compléter ma fiche » (inscription du métier, `?ville=` et `&revendication=<jeton>` si on vient de l'e-mail) et « Retirer ma fiche » (bouton de confirmation ; `?retirer=1` ouvre directement sur le retrait). Retrait par le jeton de l'e-mail = opposition complète (`suppress`) ; par la page = fiche retirée et relances arrêtées.
- **Revendication** : `scripts/lib/revendication.cjs` appelé par les 3 `signup.cjs` après la création de la fiche : la ligne passe en `revendique` si le jeton de l'e-mail (preuve d'accès à la boîte publiée sur le site du pro) ou le SIRET (déjà vérifié par l'inscription) correspond. Le jeton est gardé 30 jours dans le navigateur (`jm_revendication`).
- **Rattachement automatique (migration `20261214_216`)** : déclencheur sur `pro_identifiants` : tout SIRET vérifié enregistré (inscription du site, « Créer ma fiche » de l'app, SIRET changé dans Ma fiche) marque la ligne de même SIRET `revendique` avec `fiche_id`. La page « C'est vous ? » passe aussi `&nom=` à l'inscription (nom d'entreprise prérempli pour le ménage et le dépannage ; les photographes n'ont pas ce champ).
- **E-mails** : offre mise en avant (Jason, 14/12/2026) : gratuite, ou Fondateur pour le soutenir (20 premiers, 39,98 € par an, prix bloqué à vie, au lieu de 79,98 €). Bouton « Voir ma fiche et choisir ».  séquences `revendication_<audience>` de `playbook.ts` (déclencheur manuel, installées en pause), variables `{lien_fiche}` et `{lien_retrait}`, boutons `[Libellé](lien)` et lien discret `[[Libellé]](lien)` (`textToHtml`, `buttonsToText`). `sendDue` arrête le parcours si la fiche n'est plus visible. Plafond quotidien partagé avec la prospection.
- **Pilotage** : workflow « Prospection », opérations `fiches_etat`, `fiches_essai` (à blanc), `fiches_importer`, `fiches_preparer` (installe les séquences en pause et y inscrit les pros, sauf parcours en cours ou e-mail reçu depuis moins de 21 jours ; n'envoie rien). Champ « villes » : `Paris,Lyon,Nice`. Admin → Prospection : carte « Fiches à revendiquer ».

## Pour lancer les e-mails (seulement avec l'accord de Jason)

1. `fiches_preparer` (villes pilotes).
2. Admin → Prospection → Séquences : relire « Fiche à revendiquer : … », envoyer un essai, puis activer.

## À surveiller

- Une ligne peut être retirée par n'importe qui depuis la page (pas de jeton) : choix assumé (opposition simple). Si des retraits abusifs apparaissent, demander une confirmation par l'e-mail du site.
- Une inscription payante abandonnée avant le paiement marque déjà la ligne « revendiquée ».
