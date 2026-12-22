# Contenu propre à chaque page de ville (méthode à suivre, 22/12/2026)

Jason, 22/12/2026 : « trouver du contenu différenciant pour ne pas être pénalisé par Google », « un travail méthodique : d'abord un maximum d'idées, ensuite les informations, toujours sourcées », « cette règle, il faudra la mettre pour les suivantes », « attention au design, ne rien casser, c'est le plus important ».

Concerne les pages `menage-lcd-*`, `photographe-lcd-*`, `depannage-lcd-*` (64 villes chacune), et toute future famille de pages par ville. À lire avant tout travail de contenu local. Historique ville par ville : `villes.md` (« Blocs pratique »).

## Pourquoi

Les pages de ville sont générées depuis un même modèle : sans texte propre, Google les voit comme des quasi-doublons et n'en garde que quelques-unes. Un contenu utile, propre à la ville et sourcé est la seule parade durable. Un chiffre faux ou inventé coûte plus cher que pas de chiffre du tout (crédibilité, CLAUDE.md : « aucun chiffre inventé »).

## La méthode, dans l'ordre

1. **Idées d'abord** : partir de la banque d'idées ci-dessous (et l'enrichir). Une idée n'est retenue que si elle répond à trois questions : utile au métier de la page ou à l'hôte qui le lit ? différente d'une ville à l'autre ? vérifiable sur une source officielle ?
2. **Sources qui couvrent toutes les villes d'un coup, en priorité** : un jeu de données public par commune (Hub'Eau, Géorisques, Météo-France…) donne une information propre à chacune des 64 villes avec une seule source fiable et un seul script. C'est le meilleur rapport temps / pages. Les sources locales (site de la ville ou de la métropole) viennent ensuite, ville par ville, pour les idées qui n'existent pas en données nationales (tri, stationnement, zones à faibles émissions…).
3. **Chercher et lire** : la source doit être officielle (État, collectivité, établissement ou opérateur public) et récente. Lire la page ou le document en entier (pas seulement un extrait de recherche). Garder l'URL et la date de mise à jour.
   - Sites tiers (Yespark, Zenpark, Caroom, Leocare, blogs, comparateurs, encyclopédies) : jamais comme source, au mieux comme piste pour trouver le document officiel.
   - Deux sources officielles qui se contredisent, ou un document trop ancien pour une règle qui bouge : on écarte la ville et on le note.
   - Document en image (PDF scanné) : on lit l'image de la page, on ne devine pas.
   - Site bloqué (403, hôte non autorisé) : on demande l'hôte, ou on écarte. Jamais d'écriture « de mémoire ».
4. **Écrire** : texte brut au tutoiement, jamais de tiret cadratin ni d'emoji, « je » pour Jason. Chaque fait chiffré vient de la source citée sous le bloc (« Vérifié en … Sources : … »). Pas de règle juridique ou fiscale sans source officielle (CLAUDE.md). Toujours tourner l'information vers l'action : un conseil côté hôte et un conseil côté pro.
5. **Intégrer sans rien casser** :
   - Données dans un fichier `scripts/data/*.mjs` (ou `.json` produit par un script), posées par un injecteur idempotent à marqueurs (`PRATIQUE:START/END` aujourd'hui), avec un mode `--check` ajouté à la CI « Site statique ».
   - Même gabarit visuel que les blocs existants (classes `.loc-grid`, `.loc-card`, `.check-list`, `.loc-src`), icônes déjà présentes dans `fonts/phosphor-bold-subset.css` (vérifier avant d'en utiliser une nouvelle).
   - Avant le push : capture de la page (ordinateur et téléphone) et lancement des `--check` de la CI en local (`.github/workflows/static-site-check.yml`).
   - Cohérence avec le reste de la page : la photo d'en-tête ne doit pas contredire le conseil (leçon de Versailles, Angers, Bordeaux : photo du monument qu'on déconseille de photographier).
   - Pushes regroupés (chaque push sur main met le site en ligne) ; vérifier ensuite la page en ligne.
6. **Documenter** : dans `villes.md`, ce qui est en ligne, les sources, les villes écartées et pourquoi, et les dates à revoir (règles qui changent : zones à faibles émissions, tarifs).

## Banque d'idées (à enrichir)

Statut : **fait** (en ligne sur une partie des villes), **prêt** (source officielle testée, couvre toutes les villes), **piste** (source à trouver ou à vérifier).

### Pages ménage
| Idée | Source | Couverture | Statut |
|---|---|---|---|
| Tri des déchets et message pour le livret | guide du tri de la collectivité | ville par ville | fait (27 villes) |
| Dureté de l'eau (calcaire : vitres, douche, bouilloire, produit adapté) | Hub'Eau, contrôle sanitaire des ARS (`qualite_eau_potable`, paramètre 1345, titre hydrotimétrique en °f) | 49 villes sur 64 | fait (repères locaux) |
| Jours de pluie, mois le plus pluvieux (entrée, sols) | Météo-France, fiches climatologiques | 64 villes | fait (repères locaux) |
| Encombrants et déchèteries (accès des pros) | collectivité | ville par ville | piste |
| Biodéchets (bornes, composteurs) | collectivité | ville par ville | fait en partie (dans le tri) |

### Pages photographe
| Idée | Source | Couverture | Statut |
|---|---|---|---|
| Domaines nationaux (image commerciale soumise à autorisation) | ministère de la Culture | 5 villes | fait |
| Œuvres et bâtiments récents protégés (70 ans) | sites officiels des lieux, Banque des Territoires | ville par ville | fait (6 villes) |
| Drone : règles de la ville | préfecture, ville | ville par ville | fait (Paris) ; jamais de règle chiffrée sinon (consignes des articles) |
| Lumière : heures d'ensoleillement par mois, meilleurs mois pour une séance extérieure | Météo-France, fiches climatologiques 1991-2020 (`FICHECLIM_<station>.data`) | 40 villes (station à 25 km au plus) | fait (repères locaux, avec graphique) |
| Jours de pluie par mois (planifier la séance) | Météo-France, mêmes fiches | 64 villes | fait (repères locaux ; graphique de la pluie quand l'ensoleillement manque) |
| Tournage sur l'espace public (autorisation de la ville) | ville, bureau des tournages | ville par ville | piste |

### Pages dépannage
| Idée | Source | Couverture | Statut |
|---|---|---|---|
| Zones à faibles émissions (utilitaire de l'artisan) | métropole, ville | ville par ville | fait (6 villes) |
| Stationnement des artisans | ville | ville par ville | fait (4 villes) |
| Dureté de l'eau (entartrage du chauffe-eau, adoucisseur) | Hub'Eau (ARS) | 49 villes | fait (repères locaux) |
| Jours de gel par an (canalisations, compteur, purge) | Météo-France, fiches climatologiques | 64 villes | fait (repères locaux) |
| Besoins de chauffage (degrés jours unifiés) | Météo-France, fiches climatologiques | toutes les villes | prêt |
| Arrêtés de catastrophe naturelle (inondation, sécheresse et fissures) | Géorisques (API `gaspar/catnat`) | 64 villes | fait (repères locaux) |
| Risques naturels recensés pour la commune, zone de sismicité | Géorisques (`gaspar/risques`, `zonage_sismique`) | 64 villes (zone de sismicité : 63, absente pour Paris dans l API) | fait (repères locaux, pages dépannage, 23/12/2026 ; risques technologiques laissés de côté) |
| Horaires des travaux bruyants | arrêté préfectoral ou municipal | département par département | piste |
| Ramonage (fréquence obligatoire) | règlement sanitaire départemental | département par département | piste |

## Bloc « Repères locaux » (en ligne le 22/12/2026)

Second bloc par page, à côté du bloc pratique : 192 pages (64 villes x ménage, photographe, dépannage), juste avant « Le tourisme en chiffres », même gabarit (chiffres en grand, cartes blanches).
- Données : `node scripts/build-reperes-locaux.mjs [--seul=lyon]` (en local, avec `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` dans une session cloud ; hôtes hubeau.eaufrance.fr, georisques.gouv.fr, geo.api.gouv.fr, meteofrance.s3.sbg.io.cloud.ovh.net) écrit `scripts/data/reperes-locaux.json`. Une ville en erreur garde ses données précédentes. À relancer une fois par an (Hub'Eau publie avec retard ; les normales 1991-2020 ne bougent qu'à la prochaine période).
- Pose : `node scripts/inject-reperes-locaux.mjs [--check]` (marqueurs `REPERES:START/END`, contrôle dans la CI « Site statique », lancé par `creer-ville.mjs`). `inject-pratique-villes` place son bloc avant les repères.
- Règles retenues : dureté = médiane des mesures des 4 dernières années (fourchette et nombre de mesures dans la source) ; aucune échelle « douce / dure » (l'échelle officielle varie d'une ARS à l'autre, et la synthèse ARS n'a pas pu être lue) : comparaison avec les autres villes du site par tiers. Station Météo-France à 25 km au plus, nommée, distance affichée au-delà de 5 km ; jours de pluie et de gel de la station la plus proche, ensoleillement de la plus proche qui le publie. Arrêtés « chocs des vagues » et « divers » non mis en avant (ils accompagnent un arrêté inondation, même à Pau).
- Manques : dureté absente pour 15 villes (Biarritz, Bayonne, Angers, Pau, Lille, Metz, Nancy, Grenoble, Versailles, Clermont-Ferrand, Roanne, Menton, Saint-Tropez, Le Touquet, Les Sables-d'Olonne : Hub'Eau n'a pas de titre hydrotimétrique sous le code de la commune) ; ensoleillement absent pour 24 villes (pas de station à 25 km qui le publie).

## Sources nationales testées (22/12/2026)

- **Hub'Eau, qualité de l'eau potable** (OFB / BRGM, données du contrôle sanitaire des ARS) : `https://hubeau.eaufrance.fr/api/v1/qualite_eau_potable/resultats_dis?code_commune=<INSEE>&code_parametre=1345` (titre hydrotimétrique, °f). Exemple : Lyon, 16,9 à 20 °f en 2024 (153 mesures). Prendre plusieurs mesures récentes, donner une fourchette et la date.
- **Géorisques** (ministère de la Transition écologique) : `https://georisques.gouv.fr/api/v1/gaspar/risques?code_insee=<INSEE>`, `.../gaspar/catnat?code_insee=`, `.../zonage_sismique?code_insee=`. Exemple : Lyon, zone de sismicité 2 (faible), 24 arrêtés de catastrophe naturelle.
- **Météo-France, fiches climatologiques** (normales 1991-2020) : liste des stations `https://meteofrance.s3.sbg.io.cloud.ovh.net/data/synchro_ftp/REF_STATION/liste_fiches_clim.geojson`, fiche `FICHECLIM_<num>.data` (jours de gel, pluie, insolation, degrés jours). Exemple : Lyon-Bron, 42,4 jours de gel par an, insolation de 58,7 h en décembre à 288,1 h en juillet. Toujours nommer la station (elle n'est pas toujours dans la commune).
- Écartés : zones de restriction des drones (pas de jeu ouvert sur data.gouv.fr, carte Géoportail seulement), Légifrance (refuse les lectures automatiques).

## Pièges déjà rencontrés

- Photo d'en-tête qui contredit le bloc (Versailles, Angers, Bordeaux) : vérifier `img/villes/large/<slug>.webp` avant de publier un conseil sur ce qu'on peut photographier.
- Changer une photo de ville : workflow « Photos Commons », crédits dans `PHOTOS_COMMONS`, puis `inject-photos-villes`, `inject-villes-voisines`, images de partage et `build-footer.mjs` (la page des simulateurs liste les crédits ; oubli du 20/12/2026 qui a fait échouer la CI).
- Une page sans les styles du bloc (pages dépannage) : l'injecteur les ajoute (`#loc-css`).
- Une mise en ligne annulée par une publication arrivée juste après : attendre la suivante et vérifier la page en ligne.
- Règles qui bougent (zones à faibles émissions, tarifs) : écrire la date et la relire à l'échéance.
