# Design de l'app : le style « accueil en cartes »

Écrit le 22/12/2026, à partir du code des accueils que Jason a validés le même jour (« le style, il est parfait », « c'est exactement ça que j'attendais »). **À lire avant de créer ou de refaire une page du dashboard ou de l'admin.** Le site vitrine a son propre guide : `design-site.md`. Largeur, marges et vérifications : `conventions.md`, « Trois blocs », et `responsive.md`.

## Modèles à ouvrir

| Page | Code |
|---|---|
| Accueil hôte | `app/dashboard/HostHub.tsx`, `HostHubClient.tsx` |
| Accueil des pros | `components/pros/accueil/ProAccueil.tsx` |
| Vue d'ensemble admin | `app/dashboard/admin/Hub.tsx`, `HubClient.tsx` (`HUB_CSS`, classes `ov-`) |
| Réseaux sociaux | `app/dashboard/admin/social/SocialHome.tsx` |

**Styles partagés côté hôte et pros** : `HH_CSS` dans `app/dashboard/hub-css.ts` (classes `hh-`), injecté par `InlineStyle`. Une nouvelle page le réutilise ; elle ne recopie pas ses règles.

## Principes

1. **Une carte = une idée = un lien.** Un titre court, un chiffre ou une phrase, puis la page de détail.
2. **Des tailles différentes.** La taille dit l'importance : une grande carte verte, puis des moyennes et des petites (`grid-template-areas`).
3. **La carte verte est unique**, en haut à gauche. Elle porte le plus important de la page et une seule action jaune.
4. **Ce qui est fait disparaît.** « À faire » n'existe que s'il y a quelque chose, et la place est reprise par une autre carte. Jamais de trou dans la grille.
5. **Jamais de « 0 » seul.** Compte neuf : une phrase et un premier geste, pas des chiffres vides.
6. **Montrer avant d'écrire** : barre, anneau, colonnes, pastilles. Le détail vient au survol, au clavier et au toucher.
7. **Agir sur place** quand c'est possible (copier, ajouter, répondre).

## Mesures

- **Grille** : 4 colonnes `minmax(0,1fr)`, `gap: 10px` ; 2 colonnes sous 1 100 px ; 1 colonne sous 700 px.
- **Carte `.hh-c`** : fond `var(--panel-bg)`, bord `1px solid var(--panel-border)`, rayon 20 px, marge intérieure 20 px. Une carte cliquable monte de 3 px au survol.
- **Carte verte `.hh-hero`** : dégradé `#0A5A4A`, `#004C3F`, `#00261F`, halo jaune en haut à droite, cercles très légers en bas à droite. Marge 30 px (22 sur téléphone).
- **Dans la carte verte** : titre Fraunces 300 de 44 px (34 sur téléphone), un mot en italique jaune ; trois chiffres en bas (`.hh-hstats`).
- **Étiquette de carte `.hh-lab`** : 12,5 px, graisse 500, `var(--text-3)`, **sans majuscules**, avec la flèche ronde `.hh-go` si la carte est un lien.
- **Titre dans une carte `.hh-ct`** : Fraunces 400, 19 px. **Grand chiffre `.hh-big`** : Fraunces 300, 44 px. Texte 13 à 14 px (Outfit).
- **Boutons `.hh-cta`** : arrondis complets, 13,5 px. Jaune `.y` pour l'action principale, vert `.g`, clair `.l`. Pastilles : `.hh-chip`.

## Couleurs

- Vert sapin `#004C3F`, jaune `#FFD56B` (texte `#3A2C00` dessus), dégradé de colonnes `#2E7A66` vers `#004C3F`. Partout ailleurs, les variables du thème (`--text`, `--text-2`, `--text-3`, `--tile-bg`, `--accent-text`).
- Le jaune signale **une** chose : l'action principale, aujourd'hui, ou ce qui attend.
- Jamais de bleu ni de violet. Rouge : seulement une vraie panne.
- **En attente de Jason (22/12/2026)** : retouche des couleurs du mode sombre et du mode clair pour toute l'app, proposée dans la conversation « Refonte de la page Prospection ». Utiliser les variables du thème, pour en profiter sans rien refaire.

## Animations

Apparition en cascade (`--i` par carte, 70 ms d'écart), barres qui poussent, chiffres qui montent (`CountUp`). Tout est coupé par `prefers-reduced-motion`.

## Ce que Jason a refusé

- Pages « très longues », suites de listes, blocs tous identiques.
- Phrase de résumé en tête de page et mini-courbes (« horribles »).
- Couleurs hors de la marque, liseré vert autour des champs.
- Cartes de hauteurs différentes sur une même ligne, grands vides blancs dans une carte.
- Chiffres vides sur un compte neuf.

## Méthode

1. Maquettes d'abord (1280 et 390 px, données inventées), accord de Jason, puis code.
2. Calculs dans `lib/`, purs et testés ; la page ne fait que lire et afficher.
3. Contrôle à 1920, 1280 et 390 px, en clair et en sombre, avec un compte plein **et** un compte neuf.

## État des pages

| Page | Nouveau style |
|---|---|
| Accueil hôte, accueils des pros, Vue d'ensemble admin | Fait |
| **Notifications** (cloche et `/dashboard/notifications`) | Fait le 28/12/2026 (`technique.md`, « À faire, puis le reste ») : première action dans la carte verte, « Ensuite », « Ce qui s'est passé », deux cartes de réglages ; styles `nt-` / `np-` dans `components/notifications/notif-css.ts` |
| Réseaux sociaux (admin) | Refaite le 22/12, avec ses propres composants |
| **Prospection et E-mails de la plateforme (admin)** | Fait le 26/12/2026 (`prospection.md`, « Une personne à la fois ») : `HH_CSS` + `prospection/file-css.ts` (classes `pf-`), carte verte « N pros attendent un mot de toi », file plein écran, détail replié |
| **Formations** (`/dashboard/formations`) | Fait le 23/12/2026 : bibliothèque de livres en papier découpé, 4 onglets dont Parcours, marque-pages sur la fiche, leçon en livre ouvert (`formations.md`, « La bibliothèque ») |
| Pros : Devis, Trouver des clients, Demandes reçues | Fait le 23/12/2026 (styles `pp-` dans `components/pros/pages-css.ts`). **Trouver des clients est prévue pour 50 groupes et plus** (Jason) : onglets Mes groupes / À rejoindre, recherche et filtres au-delà de 8, liste qui défile dans sa carte, 6 puis « Voir les autres » sur téléphone (`lib/pros/groupes-liste.ts`). « D’autres groupes autour de Lyon » = plan dessiné (`CarteGroupes.tsx`, décor, pas une vraie carte), choisi par Jason parmi 3 idées, avec changement de ville |
| Pros : Ma fiche | Fait le 23/12/2026 : la fiche sert de menu, une partie en plein écran sur téléphone, rien à faire glisser sur le côté (`pros-annuaire.md`, « Ma fiche : la fiche sert de menu »). Mes ménages fait le 23/12/2026 aussi (« Espace équipe de ménage »). Mes clients fait le 23/12/2026 (« Mes clients : le carnet qui relance »). Statistiques et Facturation codées le 25/12/2026 (`pros-annuaire.md`, « Mes statistiques : le chemin ») |
| Pros : haut des statistiques, Mes avis, Parrainage | Fait le 25/12/2026 (`pros-annuaire.md`, « Statistiques (haut), Mes avis et Parrainage des pros ») |
| **Calendrier** et **Ménage** (`/dashboard/calendrier`) | Fait le 23/12/2026, maquette validée après trois allers-retours (`espace-hote.md`, « Calendrier et Mes réservations, refonte du 23/12/2026 ») : styles `jc-` dans `calendrier/cal-css.ts` |
| **Mes réservations** (`/dashboard/reservations`) | Fait le 23/12/2026 : carte verte « Prochaine arrivée », « À compléter », liste placée sur le mois (styles `jr-` dans `reservations/resa-css.ts`) |
| **Mes voyageurs** (`/dashboard/voyageurs`) | Fait le 23/12/2026 (`espace-hote.md`, « Mes voyageurs, refonte du 23/12/2026 ») : carte verte « reviennent chez toi », « À régler », Liste / Cartes / Tableau, un clic ouvre la fiche (styles `jv-` dans `voyageurs/voy-css.ts`) ; fiche complète `[id]` refaite le même jour (styles `jf-` dans `[id]/fiche-css.ts`, « Fiche complète d'un voyageur ») |
| **Trouver des voyageurs** (`/dashboard/visibilite`) | Fait le 25/12/2026 (`espace-hote.md`, « Trouver des voyageurs, refonte du 25/12/2026 ») : nuits à remplir dans la carte verte, trois actions au plus, message en fenêtre (styles `tv-` dans `visibilite/_ui/tv-css.ts`) |
| **Annonces Airbnb** (`/dashboard/admin/refontes`) | Fait le 29/12/2026 (`refonte-annonce.md`, « Écran refait ») : chemin dessiné, tuiles illustrées, message en lettre (styles `rk-`, `lt-`) |
| **Mes messages** (`/dashboard/gabarits`) | Fait le 24/12/2026 (`espace-hote.md`, « Mes messages, refonte du 24/12/2026 ») : un seul bouton d'envoi et « … », textes modifiés tels que le voyageur les reçoit (styles `me-` dans `gabarits/messages-css.ts`) |
| **S'informer** (`/dashboard/actualites` et `/dashboard/apprendre/guide`) | Fait le 24/12/2026 (`newsletter-actualites.md`, « Le journal de l'hôte ») : une page de journal, petites annonces dans le blanc restant, une fiche du Guide à la fois (styles `jo-` dans `actualites/journal-css.ts`). Jason : ne pas laisser de grand espace blanc, mais un peu de blanc va bien ; jamais un mot seul sur la dernière ligne. Page d'une nouvelle (`ja-`) et dates à retenir (`jd-`, « très très bien fait ») refaites le même jour |
| **Actualités des pros** (`/dashboard/ma-fiche-*/actualites`) | Fait le 25/12/2026 (`newsletter-actualites.md`, « Le journal des pros ») : même page de journal que les hôtes, un journal par métier, message prêt à envoyer aux clients dans la grande nouvelle, trois rubriques. |
| **Mes finances** (4 onglets) | Refonte du 25/12/2026 (`espace-hote.md`, « Mes finances : ce qu'il te reste vraiment ») : Mon argent (cascade `.mf-ca`, mois `.mf-mo`), Journal, Mes nuits (échelle `.mf-pz`), Mon année ; le reste replié dans `Depliable` : styles `mf-` (`components/mf`), grand chiffre + 12 mois + bande de repères pour un haut bien rempli sur ordinateur |
| **Mes logements** (liste et fiche) | Fait le 25/12/2026 (même note) : dessin du logement, 14 prochaines nuits, « Sa fiche » en lignes, formulaire à droite ou sous la ligne sur téléphone. **Dessin de maison retiré le 25/12/2026** (Jason : « inutile, ça prend trop de place pour rien ») : à la place, nuits louées et week-ends libres sur 30 jours, argent des séjours à venir (`trenteNuits`) |
| **Outils** (accueil et cinq outils) | Fait le 27/12/2026 (`espace-hote.md`, « Outils : cinq questions, une page chacune ») : la réponse en grand dans la carte verte, deux ou trois réglages à côté (piste A). Styles `ot-` (`components/mf/outils-css.ts`), blocs repliés réunis dans une seule carte (`.ot-pl`), squelette commun `outils/loading.tsx` |
| **Mon achat** (`/dashboard/investir`) | Fait le 25/12/2026 (`espace-hote.md`, « Espace investisseur ») : 4 onglets, carte verte = verdict du bien. Estimer un bien, Comparer les villes et Rentabilité & fiscalité refaites dans le même style |
| **Partenaires & outils** (`/dashboard/entre-hotes/ecosysteme`) | Fait le 25/12/2026 (`espace-hote.md`, « Partenaires & outils, un seul conseil ») : carte verte des besoins, question et conseil côte à côte (styles `pt-`), bas replié |
| **QG, Résultats et avis, État de santé, Ventes (admin)** | Fait le 27/12/2026 (`pros-annuaire.md`, « QG, Résultats et avis, Ventes » et « Ventes : rentabilité, factures et Stripe » ; `technique.md`, « État de santé en clair ») : `HH_CSS` + `admin/_ui/cartes-css.ts` (classes `ac-`), carte verte = ce qu'il y a à faire, petit chemin des demandes, cartes vides masquées, détail replié |
| **Hôtes, Pros, Investisseurs (admin)** | Fait le 27/12/2026 (« Hôtes, Pros et Investisseurs » plus bas) : même page pour les trois, carte verte, « À voir en premier », cartes, panneau d'une personne (styles `pe-` dans `admin/_people/people-css.ts`, briques dans `admin/_people/ui.tsx`) |
| **Trafic & SEO (admin)** : `visibilite`, `provenance`, `indexation` | Fait le 27/12/2026 (`visibilite-acquisition.md`, « Trafic & SEO : ça monte, ça descend ») : un accueil en cartes, une par rubrique, dans l'esprit de l'accueil de l'admin mais avec ses propres styles (classes `tf-` dans `admin/_trafic/trafic-css.ts`) ; l'accueil de l'admin, lui, ne doit pas bouger (Jason : « il est parfait »). Refusés aussi : le menu de 16 lignes à gauche (« il fait un peu flipper »), le schéma à fils, les couleurs hors charte. Jason a refusé les courbes, les versions trop vides et, dans les rubriques, les longues listes : un classement de dix lignes par page (Tout, Ça monte, Ça descend, recherche), puis ce qui est propre au sujet, détail en fenêtre |
| Autres pages | À faire, une par une, avec l'accord de Jason |

**Formations, relevé du 22/12/2026, avant la refonte du 23/12** : la carte verte existe déjà, mais le reste a l'ancien style : titres en majuscules espacées, cartes de formation toutes identiques, grands vides à droite et sous une carte seule, couvertures en formes géométriques (dont un vert olive) qui ne disent rien du sujet.

## Onglets (25/12/2026, proposition 1 validée par Jason)

Maquette : https://claude.ai/artifact/D9odfT1nsTA29QaQJuCcQT. Jason refuse les barres d'onglets sur fond gris et toute rangée à faire défiler sur téléphone. L'onglet ouvert est une pastille verte à icône jaune (pastille jaune en sombre), variables `--tab-pill` / `--tab-on` / `--tab-ic`, styles `.jm-tab*` en fin de `app/globals.css`.
- **Onglets d'un espace** : `components/layout/HubTabBar.tsx`, posé avant le contenu et hors de tout bloc avec marge. Ordinateur : dans l'en-tête. Téléphone : rangée sous l'en-tête, qui garde le nom de l'espace (`hubTitle`). Quatre onglets au plus, `court` pour un nom trop long. **Nouvel espace à onglets : l'ajouter dans `lib/nav/hub-tabs.ts`** ; la page doit commencer par 20 px de marge en haut (la rangée en reprend 10).
- **Onglets dans une page** : `components/layout/SectionTabs.tsx` (Prospection, Réseaux sociaux, Pros de l'admin, simulateurs, impression, installer). Téléphone : tous visibles, sur une ou plusieurs lignes.
- **Petit choix ou tri dans un bloc** : `.hh-tabs` (hôtes et pros) ou `.jm-chip` (statistiques des pros), même couleur, sans icône.
- Admin : `AdminSectionTabs` passe par `HubTabBar`, donc dans l'en-tête aussi.

## Peu de boutons (Jason, 23/12/2026 : « il y a des boutons de partout, je suis un peu perdu »)

- **Une seule grande action par écran**, celle du moment (Demandes : Répondre, puis Faire un devis, puis C'est gagné). Le reste : icône ronde connue (`.mn-r` : téléphone, itinéraire, crayon, corbeille, toujours `aria-label`) ou menu « Plus » (`Feuille` + `.mn-men`).
- Une question (« As-tu envoyé ta réponse ? ») **remplace** les boutons, elle ne s'ajoute pas.
- Une ligne de liste se touche en entier : pas de bouton « Ouvrir » ; une flèche suffit. Trier ou masquer : seulement après « Ranger la liste ».
- Fenêtres : fermeture par une croix ; message prêt dans une bulle (`.mn-conv`) et icônes avec leur mot dessous (`.mn-ronds`) ; formulaire en lignes à icônes (`.mn-men`) ; jour choisi d'un geste (`.mn-choix`). Note privée : post-it (`.pp-post`), enregistré tout seul.
- Filtres de liste : seulement au-delà de 4 éléments.
- **Dans une liste, un nom tient sur une ligne**, coupé par « … » s'il est trop long (Jason, 23/12/2026) ; l'étoile ou l'icône reste collée au nom. Le nom entier se lit dans la fiche ouverte.

## Formulaires (25/12/2026, Jason : « vraiment beaucoup plus sympas, beaucoup plus beaux »)

- **Composants à réutiliser** dans toute page `<MfPage>` : `components/mf/form.tsx`, styles `fm-` (`form-css.ts`, injectés avec `MF_CSS`). `Ligne` (icône, petit nom, champ sans style), `Compteur` (− et +), `Grand` (montant en Fraunces), `Pastilles` et `Cartes` à la place d'une liste déroulante, `Moyens`, `Etoiles`, `Dpe`, `Interrupteur`, `EnPlus` (ce qui ne sert qu'à certains, replié), `Question`.
- **Règles** : un champ = une tuile `--tile-bg` sans bord ; le champ actif change de fond, **jamais de contour vert** ; choix pris = vert sapin et icône jaune ; moins de 8 choix = tout visible, pas de `<select>` ; un seul gros bouton « Enregistrer », « Annuler » en simple texte ; fenêtre collée en bas sur téléphone (`.fm-f`).
- **Fait** : fiche du logement (12 formulaires, `EditableCard`), fenêtres « Une dépense » et « Un revenu » du Journal. création d'un logement (`NewLogementWizard`), réservation (`QuickSejourModal`), voyageur (`VoyageurForm`), séjour, blocage et signalement (`VoyageurDetail`). **Pas encore** : assistant de contrat, facture, caution, import CSV, SIBA.
- **Fenêtre** : `Fenetre` (apporte ses styles, utilisable hors `<MfPage>`), avec `Jour`, `Lieu`, `Valider`, `Erreur`. Un clic à côté ne ferme jamais. Le bouton principal reste actif : s'il manque quelque chose, il le dit.

## Choix du logement dans le menu (25/12/2026)

Jason : la liste s'ouvrait dans la colonne et se retrouvait coupée quand le menu est réduit. `PropertySelector` ouvre maintenant un panneau de 360 px à droite du menu, comme celui du compte, menu réduit ou non : logement choisi avec sa situation et ses 14 prochaines nuits, puis « Tous les logements » et les autres, « Gérer », « Ajouter un logement ». À partir de 8 logements, la recherche apparaît. Téléphone : feuille `LogementSheet`. Les situations viennent de `/api/me/logements-situation`, lu à l'ouverture seulement (jamais au chargement d'une page), même calcul que Mes logements (`lib/logements/stays.ts`) ; lecture ratée : rien d'affiché, jamais « libre » à tort. **Règle : rien ne s'ouvre à l'intérieur de la colonne du menu, toujours à côté.**

## Fiche d'un logement : un sujet à la fois (25/12/2026)

Jason : 12 lignes à gauche, une petite carte et un grand vide à droite. Maquette https://claude.ai/artifact/FWGQtuKoFsNhKMzuoDGf9m, piste B validée. `LogementDetail` : quatre sujets (`SUJETS`, même ordre que `GROUPES`), 2 à 4 lignes, formulaire toujours ouvert à côté sur ordinateur ; sur téléphone, la rubrique s'ouvre sous sa ligne et rien n'est ouvert à l'arrivée. Bouton jaune « À remplir » : mène à ce qui manque, le premier sujet ouvert est le sien. Liens `#modifier-<rubrique>` gardés. **Règle : jamais une colonne « touche une ligne à gauche » vide à côté d'une longue liste ; le formulaire porte le même nom que sa ligne.**

## Hôtes, Pros et Investisseurs (admin, 27/12/2026)

Maquette validée par Jason après deux retours. Ses décisions, à garder :
- **Les cartes complètes restent** (première maquette en fiches compactes refusée : « il y a plein d'informations utiles que toi tu as enlevées »). Photos en grand **chez les pros seulement**, avec le badge Fondateur ; hôtes et investisseurs sans photo ni bandeau, petites initiales (la photo de logement n'est plus lue). Pro sans photo : petites initiales et icône du métier.
- **« À voir en premier »** : raison, puis message préparé dans le panneau, relu et confirmé avant l'envoi (route `/api/admin/mails/envoyer`, depuis contact@guidhote.fr, une personne à la fois). « C'est réglé » ou l'envoi retire la personne 14 jours (`admin_suivi_personnes`, migration 248). Règles pures : `lib/admin/a-voir.ts`.
- **Groupes d'hôtes** : utilisent l'app, venus un seul jour, revenus sans logement, arrêtés ensuite, jamais connectés. Visites suivies depuis le 11/10/2026 seulement.
- **Compte « À part »** (menu du panneau d'un hôte) : hors des chiffres, des groupes et des relances de ces pages ; plus de nouveautés après `FIGEES_APRES` (cloche, page Nouveautés), ni badge de formation, ni lettre du mois. Repose sur `profiles.masquer_annonces_formations`. Ne ferme pas l'accès : l'app reste visible telle qu'elle est.
- **Renouvellement et résiliation** : lus chez Stripe (`lib/stripe/abonnements-admin.ts`, gardés 10 minutes), rien d'affiché si Stripe ne répond pas.
- Fiches d'exemple, vue en liste et tuiles de chiffres retirées.

## SOS Hôte (28/12/2026)

Fenêtre depuis la bouée de l'en-tête (plein écran sur téléphone) : carte verte « Un voyageur te *fait douter ?* », deux cartes de situations, numéros d'urgence. Page d'une situation : carte verte avec barres d'étapes, message modifiable, une action jaune. Détails et refus de Jason : `espace-hote.md`, « SOS Hôte, version 2 ».
