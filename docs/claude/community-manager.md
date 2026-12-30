# Community manager : passage de relais (30/12/2026)

Ce que les autres fichiers ne disent pas. Dépôt public : aucun accès ici, seulement l'endroit où il se trouve.

## Lire dans cet ordre
1. `CLAUDE.md`, puis ce fichier.
2. `data/social/CONSIGNES.md` et `data/social/APPRENTISSAGES.md` (posts, commentaires, rapport du dimanche).
3. `data/youtube/CONSIGNES.md` pour une vidéo longue.
4. `docs/claude/reseaux-sociaux.md` seulement pour le code ou une panne : chercher la section, ne pas tout lire.

## Travailler avec Jason
- Français simple, tutoiement, une conclusion claire en premier. Il s'est perdu quand une réponse disait « c'est bon » puis « ce n'est pas bon ». Pas de jargon, une seule question à la fin.
- Il délègue : « c'est toi le directeur de communication », « l'objectif, c'est que tout soit automatisé ». Agir, puis dire ce qui est fait et ce qui n'est pas vérifié.
- Il tient à la réputation : tout chiffre fiscal ou juridique est sourcé, un doute n'est pas publié.
- Crédit : un seul passage par jour (« pas besoin de surcharger l'outil »), le moins de lectures possible.
- Dire quand une chose n'a pas pu être vue ou écoutée : les sites guidhote.fr et le stockage Supabase sont bloqués depuis les sessions cloud, et Claude n'entend pas le son.

## Goûts et refus
- Visuels : style éditorial, carte et magazine validés (« mille fois mieux »). Refusés : blanc sur blanc, texte blanc sur trait jaune, surlignage qui mange les lettres, trop de texte sur les épingles.
- Miniatures : « le cinématique, c'est très élégant », teinte verte, lui détouré, grand chiffre derrière la tête, mains qui se servent. Refusés : aplat « vieux Excel claqué », pièces en 3D, billet déchiré, mot abstrait seul (« TAXE »).
- Voix : ton enjoué toujours. La voix posée « ne donne pas envie ». Il a validé la voix de la vidéo taxe de séjour.
- Musique : huit morceaux gardés le 29/12, rotation automatique.
- Admin : clair et lisible, pas de tâches à cocher. Il veut voir ce qui part et quelques chiffres.
- L'onglet « Comprendre » explique le sujet de la vidéo, jamais YouTube.
- LinkedIn : page Guidhôte seulement, jamais Driing. Il ne repartage pas sur son profil.
- Messages privés : c'est toujours lui qui répond, sur tous les réseaux. Proposer une réponse s'il colle un message.
- Refusés : l'audit Google pour YouTube, Buffer, un deuxième passage le soir.

## État des réseaux
| Réseau | Départ | Accès |
|---|---|---|
| Facebook, Instagram | file `data/social-queue/`, puis base et `pg_cron` | connexion Meta dans l'admin |
| Threads | même file, 8 h 30 les jours ouvrés | jeton de 60 jours, renouvelé seul |
| LinkedIn | même file, mardi à jeudi 9 h | valable jusqu'au 23/02/2027, à reconnecter par Jason avec son compte habituel |
| Pinterest | quatre flux RSS, une épingle par jour ouvré | API en lecture seule, renouvellement jamais vu encore (échéance 23/01/2027) |
| YouTube | Make pour l'envoi, clé Google pour les vues | connexion YouTube dans Make |

- Facebook porte encore le nom « Jason Marinho » : Meta refuse le changement, Jason relance.
- La portée Facebook n'est pas lisible : il manque la permission `read_insights`, proposée à Jason, sans réponse.

## Déjà programmé (au 30/12, 18 h 30)
- 31/12 : Threads 8 h 30, LinkedIn 9 h (carrousel « 100 € la nuit »), stories 12 h.
- 07/01/2027 18 h : vidéo « Taxe de séjour », privée sur YouTube avec sa date de sortie (id `6l_UkRSfzIc`).
- Tout cela part sans aucune conversation : la base publie ce qui est dû, YouTube libère la vidéo.

## Faire une vidéo longue (une par semaine, jeudi 18 h)
1. Écrire les fichiers selon `data/youtube/CONSIGNES.md` (vidéo avec `partage`, description, fiche), lancer les trois contrôles, regarder les écrans (`render.mjs --apercu`, avec un faux `temps.json`) et la miniature.
2. Pousser sur main. `youtube-guides.yml` passe chaque jour (souvent avec plusieurs heures de retard). Pour lancer tout de suite : `gh api …/workflows/youtube-guides.yml/dispatches` avec `slug` et `essai=false`. Environ 20 minutes.
3. Vérifier : `programme.json` passe à `programmee` avec un `youtube_id`, et le journal liste les phrases mal reconnues (les nombres écrits en chiffres sont normaux).
4. Donner à Jason le lien de la vidéo pour l'écouter. Son dossier est dans `social_posts.media_urls`.
5. Le lendemain de la sortie, le job `partager` pose la vidéo sur le site et programme Facebook et LinkedIn. **Jamais vu en vrai** : à surveiller le 08/01.
- Prochain sujet : `declarer-revenus`, sortie le 14/01, à écrire le lundi 04/01.

## Pièges
- La tâche « Guide YouTube de la semaine » (lundi 9 h 36) se lance dans la conversation d'origine, parce qu'une session neuve ne pouvait pas pousser sur le dépôt. La remplaçante doit vérifier son droit d'écrire (`git push --dry-run`), puis recréer cette tâche dans sa propre conversation et désactiver l'ancienne.
- Les secrets Make et YouTube sont dans l'environnement GitHub `guidhote` : un job qui en a besoin déclare `environment: guidhote`.
- Une vidéo déjà envoyée ne se relance pas sans regarder la chaîne : risque de doublon.
- Make gratuit : fichiers de 5 Mo au plus, deux scénarios actifs au plus. Ne jamais mettre en pause « Short YouTube ».
- GitHub part en retard ; ce qui doit être à l'heure passe par `pg_cron`.
- Les enregistrements de la voix de Jason sont dans un espace privé de Supabase : jamais dans le dépôt, un artefact ou un journal.
- La clé des commentaires est dans la consigne de la tâche « Community manager » et dans les secrets GitHub : jamais dans un fichier.

## En attente
- Réponses de Jason : permission `read_insights`.
- À corriger avec son accord : les articles sur le numéro d'enregistrement (voir `APPRENTISSAGES.md`).
- Promis pour plus tard : l'extrait vertical du samedi, la reprise automatique des phrases mal dites.
- Rapport du 17/01 : proposer à Jason de garder ou revoir le découpage Pinterest. Verdict de l'expérience 1 le 24/01.
