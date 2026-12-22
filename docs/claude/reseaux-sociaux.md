# Publication Facebook / Instagram et réponses automatiques

Partie de la documentation interne (index : CLAUDE.md à la racine). Notes détaillées, dans l'ordre où elles ont été écrites.

## Publication réseaux sociaux

Publication auto (immédiate ou programmée) vers les comptes Facebook/Instagram de l'entreprise, depuis `/dashboard/admin/social`. Conçu pour être étendu réseau par réseau (LinkedIn, Pinterest, X, TikTok) sans changer le socle.

- **Modèle** : `social_accounts` (comptes connectés, token chiffré), `social_posts` (le post, écrit une fois), `social_post_targets` (résultat par réseau — un échec sur une plateforme n'affecte pas les autres). Migration `20260821_086`.
- **Auth Meta** : OAuth via `app/api/social/connect/meta` → `app/api/social/callback/meta`. Aucune revue d'app Meta requise tant qu'on publie uniquement sur les comptes où Jason est Admin/Testeur de l'app (mode développement). La revue ne devient obligatoire que pour publier au nom de comptes tiers.
- **Tokens** : chiffrés (AES-256-GCM, `lib/security/crypto.ts`) avant écriture en base — jamais en clair, clé dédiée `SOCIAL_TOKENS_ENCRYPTION_KEY` (séparée de `SUPABASE_SERVICE_ROLE_KEY`).
- **Publication** : `lib/social/dispatch.ts` — même chemin de code pour "publier maintenant" (`app/dashboard/admin/social/actions.ts`) et pour les posts programmés. Facebook et Instagram publient en parallèle (`Promise.all`) plutôt que l'un après l'autre : Instagram peut prendre du temps pour le traitement du média côté Meta (`waitForMediaReady`, plafonné à ~34s — resserré depuis ~52s après un vrai 504 en prod sur un seul post dans la file : même en parallèle avec Facebook, ce plafond + le reste de la requête suffisait à dépasser le timeout dur de 60s de la fonction Vercel) — un post pouvait alors se retrouver bloqué en "pending" alors que la publication avait réellement eu lieu côté Meta (la fonction tuée juste avant l'écriture du statut en base). `dispatchDuePosts()` s'arrête aussi proprement avant son propre budget de 50s sur un gros backlog de posts en retard (ce budget ne peut cependant pas interrompre un post déjà en cours de traitement, d'où le plafond serré côté Instagram) — le reste est repris au passage suivant.
- **Déclenchement programmé** : **Vercel Cron natif** (`jason-app/vercel.json`, `/api/cron/social-dispatch`, une fois par jour — `0 7 * * *` UTC) — plan Hobby limité à une exécution/jour par cron, donc pas de précision à 5 min près, mais natif à Vercel, zéro dépendance externe, zéro compte à configurer. L'heure (7h UTC) est calée sur l'usage réel : Jason programme ses posts à 8h heure de Paris, qui vaut 6h UTC en été (CEST, UTC+2) ou 7h UTC en hiver (CET, UTC+1) — 7h UTC les fait donc partir dans l'heure en hiver, avec 1h de retard max en été (Vercel peut de toute façon invoquer le cron n'importe quand dans l'heure indiquée, pas pile à la minute). Si la cadence change un jour (heure différente de 8h Paris), ajuster ce cron en conséquence. Authentifié par `CRON_SECRET` (auto-injecté par Vercel). **Pas GitHub Actions** en continu : sur un cron toutes les 5 minutes, GitHub retarde ou saute massivement les exécutions (observé : 2-5h d'écart réel au lieu de 5 min, inutilisable pour une planification fiable). **Pas Upstash QStash** non plus : envisagé un temps, jamais configuré côté Jason (aucun compte/schedule créé), abandonné. `.github/workflows/social-dispatch.yml` existe encore mais en déclenchement manuel uniquement (`workflow_dispatch`, avec `SOCIAL_CRON_SECRET`), pour forcer un passage entre deux exécutions du cron Vercel — la route accepte les deux secrets (`CRON_SECRET` ou `SOCIAL_CRON_SECRET`). Ne pas réactiver un trigger automatique GitHub en parallèle du cron Vercel : ça déclencherait deux dispatches concurrents du même post dû (pas de verrou atomique sur `dispatchDuePosts()`, risque de publication en double). Si une précision meilleure qu'1x/jour devient nécessaire un jour : Upstash QStash (Console Upstash → QStash → Schedules, même compte que Redis) reste l'option la plus simple.
- **Adaptateurs** : un module par réseau (`lib/social/meta.ts` pour Facebook + Instagram — Instagram réutilise le token de la Page Facebook liée, pas de token IG séparé).
- **Cadence** : une config partagée (`social_cadence`, jours + heure), le composeur calcule côté client le prochain créneau libre sans collision avec un post déjà programmé.
- **DA 28/09/2026** : en-tête `HubHero` (« Tes posts Facebook et Instagram, préparés d'avance ») avec à droite les comptes connectés (déconnexion, reconnexion) et la prochaine publication ; onglets avec icônes (propriété `borderBottom` complète pour l'onglet actif : avec `borderBottomColor` seul, les onglets déjà visités restaient soulignés) ; couleurs de la marque (`PLATFORM_META` : Facebook vert, Instagram rose, plus de bleu), statuts en français (`TARGET_STATUS_LABEL`), Réponses auto sur 2 colonnes. **Départ réel affiché** (`lib/social/dispatch-time.ts`, testé, garde-fou sur `vercel.json`) : un post programmé part au passage du cron suivant (7 h UTC), pas à l'heure choisie ; un post à 18 h part le lendemain matin. Affiché sous le choix de la date, dans l'en-tête et sur les posts à venir.
- **Texte par réseau** : `social_post_targets.body_override`, fallback sur `social_posts.body` au dispatch.
- **Stats** : likes/commentaires récupérés à la demande depuis l'API Meta (pas de cron dédié), stockés sur `social_post_targets`.
- **Instagram — traitement asynchrone** : `media_publish` doit attendre `status_code=FINISHED` sur le conteneur média (poll dans `waitForMediaReady`, `lib/social/meta.ts`) sinon erreur "Media ID is not available". `maxDuration=60` sur la page pour laisser le temps à cette attente.
- **Onglet Statistiques** : `SocialStats.tsx` — tuiles de synthèse, répartition des statuts, graphique hebdomadaire Facebook/Instagram (SVG fait main), classement des posts par engagement. Constantes plateforme (`PLATFORM_META`, `IMPLEMENTED_PLATFORMS`, `ALL_PLATFORMS`) extraites dans `constants.ts` pour éviter un import circulaire entre `SocialAdmin.tsx` et `SocialStats.tsx`. Bouton "Actualiser tout" → `refreshAllStats` (`lib/social/dispatch.ts`), rafraîchit toutes les cibles publiées en une fois.
- **Ancien onglet Réponses auto, RETIRÉ le 24/10/2026** (voir « Admin réorganisé » plus bas ; historique conservé ci-dessous) (`SocialAutoReply.tsx`, migration `20260827_096`) : réponse automatique en message privé (DM) quand un commentaire Facebook/Instagram contient un mot-clé configuré ("commente GUIDE pour recevoir le lien"). **Meta ne donne jamais l'email d'un commentateur** — la réponse privée via `/{comment-id}/private_replies` (`sendPrivateReply`, `lib/social/meta.ts`) est la seule voie automatisée, pas d'email réel possible côté réseaux sociaux. Webhook entrant : `app/api/social/webhook/meta/route.ts` (GET = handshake `hub.challenge`/`META_WEBHOOK_VERIFY_TOKEN`, POST = événements, signature vérifiée via `X-Hub-Signature-256` + `META_APP_SECRET`) → à configurer côté Meta App (produit Webhooks, callback = cette route, cocher les champs `feed` et `comments` dans les cas d'utilisation Pages/Instagram — une fois par app, dans le dashboard Meta). Correspondance mot-clé + envoi : `lib/social/comment-triggers.ts` (`handleIncomingComment`) — table `social_comment_triggers` (règles) + `social_comment_replies` (journal, sert aussi de verrou d'idempotence via la contrainte unique `(platform, comment_id)` puisque Meta redélivre parfois le même événement). Ne fonctionne que sur des commentaires récents (fenêtre de quelques jours côté Meta pour les réponses privées).
  - **Abonnement de la Page au webhook** : PAS via le flow "Générer un token" du dashboard Meta (popup de login Instagram peu fiable, échoue souvent) — `subscribePageWebhooks()` (`lib/social/meta.ts`) appelle `POST /{page-id}/subscribed_apps?subscribed_fields=feed` automatiquement à chaque connexion/reconnexion Meta (`app/api/social/callback/meta/route.ts`), non bloquant. Nécessite les permissions `pages_manage_metadata` (abonnement webhook Page), `pages_messaging` (réponse privée Facebook), `instagram_manage_comments` + `instagram_manage_messages` (Instagram) — si `META_LOGIN_CONFIG_ID` est défini, ces permissions doivent être ajoutées à la Configuration côté Meta (Facebook Login for Business → Configurations), pas seulement dans le `scope` du code. Après avoir ajouté ces permissions côté Meta, il suffit de recliquer "Connecter Facebook / Instagram" dans Admin → Réseaux sociaux pour tout reconfigurer.

---

## Community manager automatique (24/10/2026)

Jason : « une automatisation tous les deux jours qui crée des publications Reel / carrousel / photo simple sur Facebook et Instagram, que tout soit fait automatiquement, que ça traite des sujets du site, professionnel, épuré, moderne, engageant, design du site avec les bonnes couleurs et le bon logo, répondre aux commentaires, tu es le directeur community manager, rapport chaque fin de semaine et tu t'améliores ».

- **Routine « Community manager »** (claude.ai, tous les jours 8 h 37 et 19 h 37 Paris, sans connecteur : voir plus bas) : lit `data/social/CONSIGNES.md` (fait foi), `APPRENTISSAGES.md` (qu'elle met à jour), `historique.md`. Matin, un jour sur deux : dépose `data/social-queue/AAAA-MM-JJ-<slug>.json`. Chaque passage : écrit les réponses aux commentaires dans `social_comments` (`reply_status` `a_envoyer` ou `ignore`). Dimanche soir : `data/social/rapports/AAAA-MM-JJ.md` (chiffres, aucun nom).
- **Visuels** : `scripts/social/templates.mjs` (charte du site : vert, jaune, crème, Fraunces, Outfit, monogramme `logo-nav.webp` passé en blanc) et `render.mjs` (Chromium : PNG 1080 x 1350 ; Reel 1080 x 1920, 30 i/s, texte animé, barres de progression, zone sûre d'Instagram en bas et à droite, piste son muette, ffmpeg). Fichier vérifié par `spec.mjs` (`checkSpec`, testé dans `jason-app/lib/social/spec.test.ts`) : pas d'emoji, pas de tiret cadratin, lien vers jasonmarinho.com, photo existante.
- **Workflow `reseaux-sociaux.yml`** : au push de la file (branches `claude/**` et main) rend, dépose dans le bucket `social-post-media` (`auto/<date>-<slug>/`), programme `social_posts` au prochain 17 h UTC libre (un post par jour au plus), légende Facebook avec lien suivi `utm_source=facebook`, Instagram en `body_override` avec « lien en bio ». Déjà programmé (même slug sous 45 jours) : ignoré. Refus : `data/social/refusees/` avec le motif. Horaires UTC : 06:50 et 18:15 relève des commentaires + chiffres + historique ; 09:10 et 20:15 envoi des réponses ; 17:05 et 17:50 publication des posts dus (le second reprend un Reel qu'Instagram traitait encore). Jamais à l'heure du cron Vercel (7 h UTC) : pas deux dispatchs en même temps.
- **App** : `lib/social/meta.ts` publie les Reels (Instagram `media_type=REELS` + `cover_url` ; Facebook `video_reels` en trois temps, repli sur `/videos`), lit les commentaires (`listFacebookComments`, `listInstagramComments`) et répond en public (`replyToComment`). `dispatch.ts` : Instagram encore en traitement → post remis en `scheduled` avec le conteneur gardé, repris au passage suivant (deux jours au plus). `lib/social/comments.ts` : `syncComments` (posts des 21 derniers jours), `sendReplies` (15 par passage, commentaires de moins de 7 jours, règles de `comment-rules.ts`). Route `/api/cron/social-ops?do=sync,replies,stats,scopes` (`SOCIAL_CRON_SECRET`). Migration 155 : table `social_comments`, bucket ouvert aux MP4 de 50 Mo.
- **Pourquoi relever les commentaires par l'API** : en mode développement, le webhook Meta ne livre que les commentaires des comptes qui ont un rôle sur l'app. Le webhook enregistre quand même ce qu'il reçoit.
- **Permission** : la réponse publique sur Facebook demande `pages_manage_engagement` (ajoutée au `scope` ; si `META_LOGIN_CONFIG_ID` est défini, l'ajouter aussi à la Configuration Meta puis recliquer « Connecter Facebook / Instagram »). Vérifier avec le workflow lancé à la main, tâche `scopes`.
- **Onglet « Pilote automatique »** (premier onglet d'Admin > Réseaux sociaux, `SocialAutopilot.tsx`) : prochain départ, posts automatiques programmés (vignette, format, date), résultats par format (`lib/social/autopilot.ts`, testé), dernières publications, commentaires et réponses (`social_comments`), dernier rapport du dimanche et règles du moment lus depuis le dépôt public (`lib/social/cm-docs.ts`, API GitHub + raw). Un post « automatique » = médias rangés sous `auto/AAAA-MM-JJ-<slug>/`. `nextDispatchRun` connaît aussi les passages du workflow (17 h 05 et 17 h 50 UTC, test qui lit le YAML).
- **Connecteur Supabase de la routine** : il ne peut pas être ajouté par l'API (« connectors parameter is not available for this organization ») ; à activer par Jason dans claude.ai > Routines > la routine > Modifier. Les interrupteurs du menu « Connecteurs » d'une conversation ne valent que pour cette conversation (`enabledInChat: false` dans les sessions de la routine).
- **Commentaires sans connecteur (24/10/2026)** : la routine n'a pas Supabase. Le workflow (passages `sync`) chiffre les commentaires `nouveau` des 7 derniers jours (texte, réseau, première ligne du post, jamais de nom) dans `data/social/commentaires.enc` (AES-256-GCM, `scripts/social/commentaires.mjs`, testé). Clé : `social_settings.comments_key` (migration 156, RLS sans politique, clé de service seulement) et la consigne privée de la routine (jamais dans le dépôt). La routine lit avec `node scripts/social/commentaires.mjs lire <clé>` et dépose `data/social-queue/reponses-*.json` ; `publish-queue.mjs` les applique (`reply_status` `a_envoyer` ou `ignore`, seulement si encore `nouveau`) puis appelle `social-ops?do=replies` aussitôt.
- **Routine : session neuve chaque jour (14/12/2026, Jason : « optimise à fond et je veux que ce soit qualitatif »)**. La session persistante relisait environ 350 000 jetons à chaque passage (coût le plus élevé du compte). Nouvelle routine `trig_01UMMBjTpVzT4oKjJvGYwYwh` (11 h 37 Paris, une conversation neuve par passage, dépôt ajouté par add_repo) ; l'ancienne `trig_01HQ1k7Pi9Zvk1kRuisoqEAg` est désactivée, sa session `session_018n7DVSZNVRsRd3uJMNR4va` gardée (elle contient la clé des commentaires dans son premier message). La clé est collée par Jason lui-même sur la ligne « Clé des commentaires » de la nouvelle routine ; sans clé, la routine saute les commentaires et le signale. La mémoire d'un jour sur l'autre passe par `data/social/APPRENTISSAGES.md`.
- **Routine : session persistante (24/10/2026)**. Une routine créée par l'API démarre des sessions sans dépôt attaché : push refusé (403 du proxy git, « dépôt absent des sources de la session »). Solution : une session dédiée créée avec le dépôt (`session_018n7DVSZNVRsRd3uJMNR4va`, « Community manager réseaux sociaux (Jason Marinho) », branche `claude/community-manager`), et la routine `trig_01HQ1k7Pi9Zvk1kRuisoqEAg` (8 h 37 et 19 h 37 Paris) y envoie un message à chaque passage. La session garde la mémoire des jours précédents ; la clé des commentaires est dans son premier message, jamais dans le dépôt. Test de bout en bout réussi le 24/10/2026 (commentaire de test lu, réponse poussée sur main, appliquée et envoyée à Meta).
- **Admin réorganisé (24/10/2026, Jason : « je ne pense plus avoir besoin de Composer… Réponses auto ne marche toujours pas… harmonise tout, clair et lisible pour toi et moi »)**. Quatre onglets : **Pilote automatique** (par défaut : prochain départ, programmés, résultats par format, rapport du dimanche, règles du moment), **Publications** (à venir et publiées, Modifier et Supprimer sur un post programmé via `deleteScheduledPost`, refusé s'il est déjà parti sur un réseau ; « Écrire un post à la main » replié par défaut), **Commentaires** (`SocialComments.tsx` : chaque commentaire et la réponse publique, filtres En cours, Répondus, Ignorés, Échecs), **Statistiques**. Retirés : l'onglet Réponses auto, ses actions (déclencheurs par mot-clé, diagnostic des webhooks) et l'envoi de messages privés par le webhook, qui ne fait plus qu'enregistrer le commentaire (`lib/social/comment-triggers.ts`). Migration 158 : déclencheurs désactivés, commentaire de test supprimé. Les tables `social_comment_triggers` et `social_comment_replies` restent (historique).

## Filet de secours de 17 h (24/10/2026)

Le premier passage programmé GitHub (17 h 05 UTC) ne s'est pas déclenché : aucune exécution « schedule » du workflow ce jour-là, alors que les autres workflows programmés tournaient (avec retard). Le premier carrousel est parti à la main (`workflow_dispatch`, tâche `dispatch`) à 17 h 32. Second cron Vercel `/api/cron/social-dispatch?soir=1` à `5 17 * * *` (Hobby : dans l'heure) dans `jason-app/vercel.json`, testé dans `dispatch-time.test.ts`. Le statut `publishing` posé au début de `dispatchPost` évite qu'un passage GitHub simultané reprenne le même post.

## Stories (24/10/2026)

Demande de Jason : « une story en rapport avec la publication programmée ». Chaque post de la file part avec deux cibles de plus, `facebook_story` et `instagram_story` (`social_post_targets.media_override` = l'image, migration 160), publiées au même passage que le post.
- Visuel : `storyHtml` (`scripts/social/templates.mjs`), rendu par `renderStory` (`render.mjs`) depuis la couverture (slide-01.png ou cover.jpg du Reel), déposé en `auto/<date>-<slug>/story.png`. Champ `story` du fichier : `{ "texte": accroche ≤ 90 car. }` ou `false` (`checkSpec`, testé).
- Publication : `publishFacebookStory` (photo non publiée puis `/{page}/photo_stories`) et `publishInstagramStory` (`media_type=STORIES`) dans `meta.ts`, `storyNetwork` dans `dispatch.ts`. Pas de lien ni de sticker par l'API (Meta). Pas de stats ni de commentaires relevés sur les stories.
- Modifier un post dans l'admin garde ses stories (seules les cibles des réseaux du formulaire sont recréées).

## Calendrier : 4 posts par semaine, des stories tous les jours (24/10/2026)

Demande de Jason (« au moins une story par jour, 2, 3, 4 ou plus si besoin ; combien de posts par semaine ; tout automatisé »). Bonnes pratiques relevées (blogs Buffer, Hootsuite, Metricool, à tester sur nos chiffres) : 3 à 5 posts par semaine sur Instagram, des stories chaque jour, 2 à 4 écrans par série.
- **Posts** : lundi, mercredi, vendredi, dimanche à 17 h UTC (`POST_DAYS`, `nextSlot` dans `scripts/social/spec.mjs`, testé). Chaque post emporte ses stories : `story.frames` (1 à 3 écrans de la routine) puis l'annonce, publiées dans l'ordre au même passage.
- **Stories des autres jours** : fichier `{ "format": "stories", "slug", "jour"?, "frames": [2 à 4 écrans] }` (`checkStories`, `storySlot` : 11 h UTC, une série par jour). Rendu `renderStoryFrames` / `storyFrameHtml` (types `chiffre`, `astuce`, `question` nouveau, `point`, `liste`, `couverture`), `social_posts` avec `platforms = {facebook_story, instagram_story}` (pas de bouton Modifier dans l'admin).
- **Publication** : cron Vercel `?midi=1` à 11 h 05 UTC (en plus de 7 h et `?soir=1` 17 h 05, `VERCEL_EXTRA_UTC`, testé). Dans `dispatchPost`, une série se publie écran par écran ; les ids déjà publiés restent dans `external_post_id` (séparés par des virgules, `storyDone`) : une reprise repart de l'écran suivant. Instagram : conteneurs créés d'avance en parallèle (`prepareInstagramStories`).
- **Routine** : `CONSIGNES.md` (calendrier, avance d'un jour pour qu'un passage manqué ne laisse pas de trou, rapport qui compte les jours sans stories).

## Publication à l'heure : pg_cron (25/10/2026)

Constat : les passages programmés GitHub arrivent avec 2 à 5 h de retard (17 h 05 lancé à 19 h 23, 18 h 15 à 20 h 53…) et les crons Vercel Hobby ne sont garantis qu'à l'heure près ; le carrousel du 24, les stories du 25 à 11 h et le post du 25 ont dû partir à la main. Migration 161 : `pg_cron` + `pg_net`, fonction `social_dispatch_ping()` (lit `social_settings.cron_secret`, recopié à chaque passage du workflow « Réseaux sociaux », étape « Secret de publication ») qui appelle `/api/cron/social-dispatch?pg=1` à 11 h 02, 17 h 02, 17 h 20 et 17 h 40 UTC. Les crons Vercel et les passages GitHub restent en filet. Les stories d'un post attendent que le post soit en ligne sur leur réseau (`dispatchPost`, statut au début du passage) : elles partent au passage suivant ; post en échec définitif, story marquée en échec.

## Carrousel du 26/10/2026 publié sur Facebook seulement (correctif)

- Constat : Facebook publié à 17 h 40 (dernier passage), Instagram « délai dépassé » sur un carrousel resté « en traitement » chez Instagram, repris tel quel à chaque passage ; stories bloquées (elles attendent le post de leur réseau) ; plus aucun passage avant le lendemain 11 h.
- Correctifs : pg_cron toutes les 10 minutes, **toutes les 15 minutes depuis le 18/11/2026** (migration 194, audit des appels ; nom de tâche inchangé `social-dispatch-10min`, migration 166, remplace les 4 passages de la migration 161 ; un passage sans post dû ne fait qu'une lecture) ; `graphFetch` en `cache: 'no-store'` ; un conteneur Instagram repris et toujours bloqué est abandonné (`InstagramMediaTimeoutError(null)`) et recréé au passage suivant, avec nouvel essai pendant 2 jours.
- Rattrapage manuel : `select social_dispatch_ping()` dans la base lance un passage tout de suite ; pour forcer un carrousel neuf, vider `pending_media_id` de la cible Instagram quand aucun passage ne tourne (sinon le passage en cours le réécrit).

## Stories du 27/10/2026 avec « undefined » dans le numéro (correctif)

Les écrans `point` d'une série de stories affichaient « undefined » à la place du numéro : `slide.num` n'était calculé que pour les carrousels (`normalizeSlides`), pas pour `storyFrameHtml`. Correctif : `numberPoints()` numérote les écrans `point` des deux côtés. **Garde-fou** : `assertNoBlank()` (appelé par `load()` dans `render.mjs`) refuse tout visuel dont le texte contient `undefined`, `null` ou `NaN` ; le rendu échoue donc avant toute publication. Test : `jason-app/lib/social/templates.test.ts` (chaque type d'écran rendu avec ses seuls champs minimaux). Une story Instagram déjà publiée ne peut pas être supprimée par l'API : à retirer à la main dans l'app Instagram.

## Posts épinglés du 01/11/2026 et champ « maintenant »

Jason voulait remplacer ses 3 posts épinglés (images faites avec ChatGPT, qui dénotaient) par 3 carrousels du gabarit maison, en comptant le nouvel annuaire du dépannage : 1 Hôtes (tout Jason Marinho), 2 Trouver un pro, 3 Pros (les 3 annuaires). Validés par Jason avant publication, publiés le jour même sur Facebook et Instagram ; c'est lui qui les épingle. Champ facultatif `"maintenant": true` dans un fichier de la file (`checkSpec`, testé) : le post part au passage suivant (une minute après la programmation, puis `select social_dispatch_ping()`), hors calendrier, sans prendre de créneau. Réservé aux posts validés par Jason ; la routine ne s'en sert pas.

## Visuels revus, photos Pexels, stories « Nouvelle demande » (19/11/2026)

Demande de Jason (regard d'expert sur les visuels, mêmes photos trop souvent,
une story à chaque demande reçue).
- **Gabarits** (`scripts/social/templates.mjs`) : `fr()` pose les espaces
  insécables (avant `: ; ? !`, dans « », entre un nombre et son unité) ;
  textes agrandis ; stories plein écran (plus de numéro « 01 », plus de faux
  bouton « Réponds en message privé ») ; premier écran d'une série sur la
  photo ; `photo` possible sur chaque diapositive (`withPhoto`) ; couverture
  `style: "jaune"`. Tests : `jason-app/lib/social/templates.test.ts`.
- **Photos** (`scripts/social/photos.mjs`) : `photo: "pexels:<recherche|id>"`
  résolu dans le workflow (secret `PEXELS_API_KEY`, déjà utilisé par
  `blog-covers.yml`) ; pas de reprise d'une photo publiée depuis 60 jours
  (`data/social/photos-utilisees.json`, ids et dates seulement, enregistré
  par l'étape « Enregistrer ») ; échec : fond vert, jamais de post bloqué.
  Téléchargées dans `tmp-social/` (ignoré par git). L'environnement de Claude
  ne joint pas `api.pexels.com` (mais bien `images.pexels.com`).
- **Stories de demande** (`scripts/social/demandes.mjs`) : cron `25 7-20 * * *`
  (file d'attente `reseaux-sociaux-demandes`, à part) ;
  `publish-queue.mjs demandes-compter` lit `demandes_hotes` des 36 dernières
  heures (colonnes affichables seulement), Chromium n'est installé que s'il y
  a quelque chose ; une série par demande (regroupée par `groupe`), slug
  `demande-<8 car. de l'id>` (anti-doublon par `media_urls`), 4 par jour au
  plus, demandes `close` ou sans ville écartées ; créneau `maintenant`, corps
  préfixé `Demande : ` (hors calcul du créneau des stories du jour), puis appel
  de `/api/cron/social-dispatch` (la réservation atomique de `dispatch.ts`
  empêche tout doublon). Tests : `jason-app/lib/social/demandes.test.ts`,
  `photos.test.ts`.
- **Musique des Reels** (même jour, Jason : « trouve des pistes libres de
  droits ») : les sites de musique libre (Pixabay, FreePD, Free Music Archive,
  archive.org) sont bloqués depuis l'environnement de Claude ; 4 pistes
  **originales** composées par code à la place (`scripts/social/musique-source/synth.py`,
  numpy), propriété de Jason, aucune licence ni signalement de droits Meta :
  `data/social/musique/{lumiere,matin,elan,calme}.m4a` (40 s environ, -17 LUFS,
  crête sous -2 dBFS). `render.mjs` (`musiqueDuReel`) en prend une d'après le
  slug, ou celle du champ `musique` (`false` : muet) ; boucle si le Reel est
  plus long, fondus d'entrée et de fin.

## Nos réponses revenues comme commentaires (correctif du 28/11/2026)

La réponse de la Page sous le commentaire Colmar est revenue dans la relève
comme un « nouveau » commentaire : Facebook ne renvoie ni `from` ni `parent`
pour la réponse de la Page sans permission en plus, donc `isOwnComment` ne la
reconnaissait pas. `syncComments` (`lib/social/comments.ts`) écarte aussi les
commentaires dont l'identifiant est un `reply_external_id` déjà envoyé, ou
dont le texte est exactement une réponse envoyée (`isOwnReply`,
`lib/social/comment-rules.ts`, testée).

## Stories de demande lancées par l'app (28/11/2026)

Les passages planifiés de GitHub partaient avec des heures de retard (la
première story de demande, Chamonix, est partie le 26/11 bien après la
demande). Accord de Jason : à chaque demande (`POST /api/demandes`), l'app
appelle l'API GitHub `workflow_dispatch` de `reseaux-sociaux.yml` avec
`taches=demandes` (`lib/social/dispatch-demandes.ts`, testé ; 5 s au plus, ne
lève jamais). De 8 h à 21 h (Paris) seulement ; la nuit, le passage horaire
du matin prend le relais. Variable Vercel du dashboard `GITHUB_DISPATCH_TOKEN` :
jeton GitHub « fine-grained » limité au dépôt, droit « Actions : lecture et
écriture » seulement. Sans elle, rien ne change. File d'attente
`reseaux-sociaux-demandes` aussi pour ces lancements (une demande ne remplace
jamais un passage de la file en attente).

## Anti-doublon trop large (correctif du 01/12/2026)

Le Reel `lyon-fete-des-lumieres` a été écarté comme « déjà programmé » : la
vérification cherchait `-<slug>/` dans les adresses des médias, et trouvait
`…-stories-lyon-fete-des-lumieres/` (stories du 12/11). `publish-queue.mjs`
compare maintenant le slug exact après la date du dossier (`sameSlug`,
`/auto/AAAA-MM-JJ-<slug>/`).

## Refonte visuelle en trois thèmes (19/12/2026)

Jason (captures d'une story et d'un carrousel) : « pas du tout moderne, ça ne fait pas sérieux ». Trois directions proposées en aperçu, Jason choisit A : « mille fois mieux », et « n'hésite pas à faire des changements de temps en temps » avec B et C.
- `scripts/social/templates.mjs` réécrit : champ `theme` du fichier (`editorial` par défaut, `carte`, `magazine`), validé par `spec.mjs` (posts et stories). Mêmes exports qu'avant (`slideHtml`, `storyFrameHtml`, `storyHtml`…), `render.mjs` inchangé (animations `data-in`, barres `data-bar`, zoom `data-kb`).
- Éditorial : fond #F6F5F1, Outfit 600, `*mot*` surligné jaune (#F2BE3D, jaune du logo), listes 01 / 02 sur filets, barre de progression, chiffre sur vert, question et couverture `style: "jaune"` sur jaune. Sur jaune, logo au toit blanc (`scripts/social/marque/guidhote-logo-sur-jaune.svg`, sinon le toit jaune disparaît).
- Carte : fond vert tramé, carte blanche, pastilles et lignes numérotées. Magazine : photo en haut (couverture, ou écran avec `photo`), Fraunces, étiquette jaune.
- Texte courant : `*mot*` en gras (plus d'italique jaune dans les paragraphes). Stories : ni barre ni compteur (Instagram a les siens). Reel : marges pour les boutons à droite et la légende en bas (200 / 150 / 400 / 90 px).
- Tests : `lib/social/templates.test.ts` passe chaque type d'écran dans les trois thèmes (carrousel, Reel, story, story d'annonce).
- **Blanc sur blanc (20/12/2026, capture de Jason)** : story « astuce » du Reel hôtels, premier écran sur photo ; le passage en mode `photo` rendait le texte blanc, mais le bloc astuce reste blanc. Corrigé (`.s .box` garde l'encre) et **contrôle de lisibilité au rendu** : `lowContrast()` (`render.mjs`, appelé à chaque page) compare chaque texte à son fond (premier parent avec une couleur, parent porteur d'une photo `.bg` = sombre) et refuse le visuel sous 3:1 (« Visuel refusé : texte illisible… », motif dans `data/social/refusees/`). Vérifié : l'ancien gabarit aurait été bloqué (1:1) ; les 3 thèmes × tous les écrans avec et sans photo passent.

## LinkedIn, page entreprise (20/12/2026)

Jason : « 3 par semaine », tout sourcé. Application LinkedIn « Guidhôte » créée par Jason le 20/12 (Client ID 784ved4bqkcjj2), accès à la Community Management API demandé le même jour (formulaire : Direct Advertiser, Page management + Page analytics). Attention : « Share on LinkedIn » a été ajouté tout seul à l'application ; LinkedIn exige que la Community Management API soit le seul produit de l'application (sinon, deuxième application « Guidhôte Publication »).
- Code : `lib/social/linkedin.ts` (OAuth, pages administrées via `organizationAcls`, envoi des images par `/rest/images`, post par `/rest/posts`, une image = `media`, plusieurs = `multiImage`, texte échappé au format « little text », statistiques par `socialActions`, en-tête `LinkedIn-Version` = mois d'il y a deux mois), routes `/api/social/connect/linkedin` et `/api/social/callback/linkedin`, branche `linkedin` de `dispatch.ts` (jeton de 60 jours, renouvelé si LinkedIn fournit un refresh_token), compte affiché dans Admin, Réseaux sociaux avec les jours restants. Pas encore de vidéo.
- Variables : `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` (secrets GitHub, passés au serveur par « Guidhôte : mise en ligne »), `LINKEDIN_SCOPES` et `LINKEDIN_API_VERSION` facultatives. URL de retour à déclarer dans l'application : `https://app.guidhote.fr/api/social/callback/linkedin`.
- Routine : fichiers `"reseau": "linkedin"` (`checkLinkedIn`, `sources` obligatoires, `linkedinCaption`, créneaux `linkedinSlot` mardi, mercredi, jeudi à 8 h UTC), consigne dans `data/social/CONSIGNES.md` (« LinkedIn »). Tant qu'aucune page n'est connectée, le fichier reste dans la file. Historique : colonne « LinkedIn ».

## Admin Réseaux sociaux refait avec LinkedIn (21/12/2026)

Jason : « revoir toute cette partie », LinkedIn connecté le 21/12, « je ne veux que des publications sur la page Guidhôte, pas celle de Driing ».
- Driing (org 71933830) révoquée en base ; `GUIDHOTE_LINKEDIN_ORG` (86240472, variable `LINKEDIN_ORGANIZATION_ID`) : la connexion n'enregistre que cette page, `isAccountFor` (dispatch.ts) ne publie, ne relève et ne répond que sur elle.
- Commentaires LinkedIn : `listLinkedInComments` / `replyToLinkedInComment` (`/rest/socialActions/{urn}/comments`, réponse avec `parentComment`), branchés dans `syncComments` et `sendReplies` ; migration 219 (contrainte `platform` de `social_comments`).
- Page : blocs `.jm-block` (règle « Trois blocs »), `SocialHeader.tsx` (titre, 3 comptes avec rythme et jours d'accès restants, bande de chiffres), barre d'onglets + filtre par réseau commun (`NETWORKS`, `postOnNetwork` dans constants.ts), Pilote automatique (7 prochains jours avec créneaux libres en pointillés, 30 derniers jours par réseau, règles, rapport sur deux colonnes), Commentaires (étapes, filtres, réponse sous chaque commentaire), Statistiques (bande, une carte par réseau avec le meilleur post, barres empilées sur 10 semaines, top 6). Vérifié par une page d'aperçu temporaire à 1440 et 390 px, sans débordement.
- `nextDispatchRun` suit maintenant pg_cron (toutes les 15 minutes) : l'écran annonçait 12 h 05 pour un post LinkedIn de 9 h.

## Pinterest par flux RSS (21/12/2026)

Jason : « partons sur Pinterest », compte pro Guidhôte, site guidhote.fr revendiqué (balise `p:domain_verify` dans `index.html`, 21/12). Choix : la publication automatique par flux RSS de Pinterest (compte pro, site revendiqué, RSS 2.0, liens du domaine revendiqué, 200 épingles par jour au plus : help.pinterest.com/en-gb/node/1616), pas d'API ni de Buffer.
- (1re version, remplacée le soir même, voir plus bas) `scripts/pinterest/build-epingles.mjs` : pour les 50 articles les plus récents (`blog/articles-data.mjs`), image 1000 x 1500 au style Éditorial (fonds clair, vert, jaune en alternance stable, catégorie, titre avec les premiers mots après « : » surlignés, description, « Lire l'article ») dans `img/pinterest/<slug>.jpg` (seules les manquantes, `--tout` pour tout refaire), et `rss-pinterest.xml` (image en `<enclosure>` et `<media:content>`, lien suivi `utm_source=pinterest`).
- Workflow « Pinterest : épingles » (`.github/workflows/pinterest.yml`) : à chaque push qui touche `blog/articles-data.mjs` (nouvel article), dessine, enregistre sur main et relance « Guidhôte : mise en ligne » (cible site), un push du jeton du workflow ne la déclenchant pas.
- Un seul tableau suffit pour commencer (Jason ne veut pas de sous-dossiers) ; un flux par thème reste possible plus tard (un flux = un tableau).
- Flux à coller dans Pinterest (Paramètres, Publication automatique) : `https://guidhote.fr/rss-pinterest.xml`.

### Refonte des épingles et cadence (21/12/2026, le soir même)

Jason : épingles typographiques « difficiles à lire » (jaune et blanc sur vert) et « beaucoup de texte », Pinterest étant très visuel. Refait avant qu'il ne branche le flux :
- **Recherche sourcée** : Pinterest conseille le 2:3 en 1000 x 1500 et un texte court, lisible sur téléphone (business.pinterest.com/creative-best-practices). Aucune cadence officielle trouvée : Tailwind conseille 3 à 5 épingles nouvelles par semaine pour un compte neuf, 4 à 5 pour une entreprise de services (tailwindapp.com/blog/pinterest-posting-frequency) ; la régularité compte plus que le volume. Flux RSS : 200 épingles par jour au plus, les plus anciennes d'abord (help.pinterest.com/en-gb/node/1616). Public français : 67 % de femmes (business.pinterest.com/fr/audience).
- **Nouveau modèle** (un seul, testé lisible) : photo de l'article (`img/blog/<slug>.webp`) sur les deux tiers du haut, pastille blanche avec le logo, puis sur fond clair la catégorie, une accroche de quelques mots surlignée en jaune et un sous-titre de 48 caractères au plus, `guidhote.fr` et « Lire le guide ». Texte foncé seulement ; contrôle `lowContrast` du rendu des réseaux sociaux et refus si le texte déborde.
- **Accroches** : `data/pinterest/accroches.json` (écrites à la main pour 42 articles, dans l'ordre de diffusion ; 8 articles exclus, saison passée). Article absent : accroche tirée du titre (`accrocheOf`).
- **Cadence : une épingle par jour ouvré** (5 par semaine). `data/pinterest/calendrier.json` donne la date de chaque épingle ; le flux ne contient que celles dont la date est arrivée (30 au plus). Le workflow passe du lundi au vendredi à 5 h 10 UTC (`--planifier`) : il donne la place du jour au plus récent des nouveaux articles (publiés depuis le 21/12), sinon au suivant de la liste, puis enregistre et remet le site en ligne. 1re épingle : 21/12 (vague de froid).
- **Mesure** : clics par épingle dans `site_visits` (`utm_source = 'pinterest'`, `utm_campaign` = slug), lus au rapport du dimanche (consigne, une lecture de plus le dimanche). Vues : Pinterest Analytics seulement (l'API Pinterest demanderait une application validée, à voir si le canal marche).
- Tests : `jason-app/lib/social/pinterest.test.ts`.
- **Branché le 21/12/2026** par Jason : flux connecté au tableau « Location courte durée : conseils d'hôte » (description avec mots-clés, couverture « Vague de froid »), 1re épingle publiée. Un seul tableau d'abord ; découpage en 3 tableaux et 3 flux à proposer vers le 17/01/2027 (rappel dans `data/social/CONSIGNES.md`, rapport du dimanche), capture Pinterest Analytics à demander chaque mois.

## Threads (22/12/2026)

Jason : « Lancer Threads » (après Pinterest). API Threads de Meta, gratuite ; avant l'accès avancé, publication possible seulement sur son propre compte et ceux des testeurs (suffit ici).
- `jason-app/lib/social/threads.ts` : OAuth (`threads.net/oauth/authorize`, scopes `threads_basic, threads_content_publish, threads_read_replies, threads_manage_replies, threads_manage_insights`), code → jeton court (`graph.threads.net/oauth/access_token`) → jeton long 60 jours (`th_exchange_token`), prolongé à moins de 7 jours de la fin (`th_refresh_token`, `threadsToken` dans dispatch.ts). Publication : conteneur `/{user}/threads` (IMAGE, VIDEO, ou CAROUSEL de 2 à 20 enfants `is_carousel_item`), attente du statut FINISHED, puis `/{user}/threads_publish`. Vidéo encore en traitement : `ThreadsMediaTimeoutError`, conteneur gardé dans `pending_media_id`, nouvel essai au passage suivant (comme Instagram). Statistiques `/{media}/insights?metric=likes,replies`. Réponses : `/{media}/conversation`, réponse par `reply_to_id`.
- Routes `/api/social/connect/threads` et `/api/social/callback/threads` (admin, state en cookie), compte enregistré `platform = 'threads'`, nom `@utilisateur`. Migration `20261222_220_social_threads.sql` (threads dans les contraintes de `social_accounts` et `social_comments`).
- **Contenu propre à Threads** (Jason, 22/12 : « un contenu différent », chaque réseau son objectif ; Meta : le contenu pensé pour Threads marche mieux que le contenu repris, la conversation est la plus recommandée). Première version (copie courte des posts Instagram) retirée avant tout envoi. La routine dépose `data/social-queue/AAAA-MM-JJ-threads-<slug>.json` (`reseau: "threads"`, `texte` de 500 caractères au plus lien compris, `lien` facultatif) : `checkThreads`, `threadsText`, `threadsSlot` (jours ouvrés, 7 h 30 UTC) dans `spec.mjs`, `publishThreads` dans `publish-queue.mjs` (texte seul ; le fichier attend tant que le compte n'est pas connecté). Thèmes par jour et règles : `data/social/CONSIGNES.md`, « Threads ».
- Lien suivi de la bio : canal `threads` et lien intégré `guidhote.fr/l/threads` (vers `/bio`) dans `lib/acquisition/rules.ts`.
- Correction au passage : la règle « -nous » (`\b…`) ne voyait pas « Écris-nous » (é hors de `\w`) : regex Unicode.
- Admin : Threads dans les comptes, le filtre, les commentaires et les statistiques (`NETWORKS`). Au passage, les statistiques LinkedIn n'étaient pas relevées (`refreshTargetStats` ne gérait que Facebook et Instagram) : corrigé avec Threads.
- Secrets GitHub `THREADS_APP_ID`, `THREADS_APP_SECRET` (identifiant et clé **Threads** de l'application Meta, pas ceux de Facebook), recopiés sur le serveur par « Guidhôte : mise en ligne ». Adresse de retour à déclarer dans le cas d'usage Threads : `https://app.guidhote.fr/api/social/callback/threads`.
- Docs Meta non lisibles depuis la session (réseau) : appels écrits d'après les recherches ; à vérifier au premier vrai post (jamais testé en conditions réelles au 22/12).

## Refonte de la page Réseaux sociaux en accueil et espaces (22/12/2026)

Jason : « il faut que ce soit clair, lisible, que je comprenne que c'est bien programmé, qu'il n'y a pas de bug, et que je puisse voir des stats ». Maquettes A, B, C puis B1, B2 et D (scratchpad) ; version D retenue : pas d'objectifs à cocher (suivre, aimer, commenter chez les autres ne s'automatisent pas par les API et feraient risquer un blocage des comptes).
- **Accueil** (`SocialHome.tsx`) : état en haut (`socialHealth` dans `lib/social/hub.ts` : échecs des 3 derniers jours, publication bloquée, accès expiré ou à moins de 10 jours, réseau non connecté, rien de programmé sous 48 h ; vert « Tout fonctionne », jaune, rouge), 4 cartes (Facebook + Instagram, Threads, LinkedIn, Pinterest : statut, publications de la semaine sur l'objectif, réactions et commentaires 30 jours, visites du site 30 jours par `utm_source`), « Aujourd'hui » en grand avec les visuels, la suite de la semaine (créneaux libres en pastilles « préparé la veille ») et le rapport (tableau 7 jours, meilleure publication, « Ce que je change » et « Besoin de toi » lus dans le rapport par `parseReport`, rapport complet dépliable).
- **Espace d'un réseau** (`?reseau=meta|threads|linkedin|pinterest`, `SocialSpace.tsx`) : retour, objectif et rythme (`SPACES` dans `constants.ts`), comptes avec Reconnecter et Déconnecter, onglets Statistiques, Publications, Commentaires, Consignes (Pinterest : Épingles et Consignes, épingles lues depuis `data/pinterest/` par `loadCmDocs`).
- `SocialHeader.tsx` supprimé, `SocialAutopilot.tsx` devenu `SocialHome.tsx`. Données en plus dans `page.tsx` : `site_visits` des 30 derniers jours (sources des réseaux), 120 posts au lieu de 50.
- **Retouches du 22/12** (retours de Jason) : aperçu d'une publication au clic (visuels puis texte de chaque réseau, `PostPreview.tsx`) et d'une épingle (`PinPreview`) ; épingles à venir projetées sur les jours ouvrés (`planPins`) ; rapport en 4 tuiles égales (chiffres, meilleure publication cliquable, ce que je change, besoin de toi) ; bouton « C'est vu » sur une publication en échec trop ancienne (`dismissFailedTargets` : retire les cibles en échec, garde ce qui est publié) ; commentaires en conversation (commentaire, ma réponse, ou la raison de l'absence de réponse : champ `raison` des réponses `ignorer`, gardé dans `reply_error`) ; consignes visuelles (semaine type, étapes, « Le savais-tu ? » sourcés dans `SPACE_FACTS`, apprentissages en cartes).
- **Lisibilité des visuels** (22/12) : sur fond sombre (photo, vert, story d'annonce), le surlignage jaune sous un texte blanc devient une pastille jaune pleine au texte foncé ; voile des photos plus sombre et ombre portée du texte ; logo blanc aussi sur les écrans « question » posés sur une photo (le logo jaune restait).
