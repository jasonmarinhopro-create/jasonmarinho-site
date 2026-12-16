# Design des pages du site vitrine (guidhote.fr)

Partie de la documentation interne (index : CLAUDE.md à la racine). Écrit le 14/12/2026 après la remarque de Jason sur les premières pages « Formations obligatoires » : « elles sont serrées pour des grands écrans », « c'est que de l'écrit, ça manque de vie et de fun comme sur le reste du site », « design moderne, effet wow, minimaliste et dans l'air du temps ».

**Modèle à suivre : la page d'accueil** (`index.html`). Toute nouvelle page reprend ses mesures, pas celles des vieilles pages à colonne étroite (lexique, articles).

## Mesures (relevées sur l'accueil)

- **Largeur** : conteneur `.wrap{max-width:1240px;margin:0 auto;padding:0 40px}` (16 px sous 640 px). Jamais une colonne de texte de 920 px centrée sur toute la page : sur un écran de 1920 px, elle laisse deux grands vides (erreur du 14/12/2026).
- **Sections** : `padding:96px 0` (56 px sur téléphone), qui alternent blanc, crème `#F7F8F4` et vert foncé `#003329`. Au moins une section sombre par page.
- **Couleurs** : `--g:#004C3F --gd:#003329 --y:#FFD56B --yw:#FFF4D2 --cr:#F7F8F4 --td:#0F1A0D --tl:#4A5A47 --tf:#6B7A68 --ol:#556B2F --bd:#E3E8E0 --bd2:#D6DBD3 --chip:#F1F4EF`. Pastels des pastilles d'icône : `#E8F1EC` (vert), `#FFF4D2` (jaune), `#F5E9DF` (terre), `#EEF1EA` (sauge). Jamais de bleu ni de violet.
- **Titres de cartes et sous-titres (h3, h4)** : Fraunces 400, jamais en gras (comme l'accueil). **Fraunces n'est jamais en gras** (ni titres, ni chiffres) : 300 ou 400. Contrôle du 14/12/2026 sur les 1 020 pages : 66 pages corrigées (guides « Devenir hôte », comparatifs, services, Pour qui), bloc « Le tourisme en chiffres » aligné (chiffres en Fraunces 400 sur les pages de ville et les guides).
- **Éléments communs (menu, pied de page, bandeau cookies)** : ils fixent eux-mêmes leur police (`font-family` explicite), sinon le style des titres de la page déteint sur eux (titres du pied de page et du bandeau cookies passés en Fraunces gras sur environ 400 pages, corrigé le 14/12/2026 dans `footer.js` et `cookie-banner.js`). Le gras par défaut des navigateurs revient dès qu'une page oublie `h3,h4{font-weight:400}`.
- **Titres** : surtitre `.eyb` (12 px, majuscules, espacement .12em, `#556B2F`, jaune sur fond sombre) ; titre `.h2` en Fraunces 300, 46 px (32 px sur téléphone), une partie en italique verte (jaune sur fond sombre). Titre de page en Fraunces 300, `clamp(40px,5vw,64px)`.
- **Cartes** : `border-radius:20px`, bord `1px solid #E3E8E0`, fond blanc, haut de carte coloré pastel avec une icône de 44 à 50 px dans un carré blanc arrondi (13 à 14 px). Survol : `translateY(-4px)` et ombre douce.
- **Boutons** : hauteur 50 px, rayon 12 px, 15,5 px gras ; jaune (`--y` sur texte `--gd`) pour l'action principale, contour blanc sur fond sombre pour la seconde.

## Polices : verrouillées (Jason, 14/12/2026 : « bloque une seule police d'écriture »)

- **Deux polices, et seulement elles** : **Fraunces** pour les titres (300 en général, italique 300 pour la partie mise en avant) et **Outfit** pour tout le texte. Aucune autre police web (ni Google Fonts, ni Inter, Roboto, etc.).
- **Auto-hébergées** dans `/fonts/gf/`, déclarées par `/fonts/site-fonts.css` (RGPD : aucune requête vers Google). Toute page doit avoir dans son `<head>` : `<link rel="stylesheet" href="/fonts/site-fonts.css?v=…">` (même `?v=` que les autres pages) puis le bloc `FONTLOAD` (préchargement, posé par `inject-font-loading.mjs`). Le préchargement seul ne suffit pas : sans la feuille, le navigateur affiche une police de secours.
- **Écriture** : `font-family:'Fraunces','Fraunces Fallback',serif` et `font-family:'Outfit','Outfit Fallback',sans-serif`, jamais une police seule.
- **Contrôle** : `node scripts/verifier-polices.mjs` (CI du site) échoue si une page utilise Fraunces ou Outfit sans `site-fonts.css`, ou charge une autre police. Le 14/12/2026, les 2 pages « Formations obligatoires » n'avaient pas la feuille et s'affichaient dans la police de secours.
- Les e-mails (newsletter, prospection) gardent des polices système : les messageries n'affichent pas les polices web.

## Ce qui donne l'« effet wow » (sans surcharger)

- **Pas de nouvel élément** (Jason, 14/12/2026 : « il faut faire comme les autres pages, un design pareil, pas un nouveau »). Ne reprendre que des éléments déjà présents sur le site. En-tête : soit une colonne (texte, boutons, comme les pages de ville et la page Permis d'exploitation), soit texte à gauche et un **outil utile** à droite (questions oui / non de la page Formations obligatoires, recherche de l'accueil). Jamais de carte décorative inventée (la « carte de permis » jaune a été retirée le 14/12/2026).
- **Des chiffres en grand** : les chiffres clés d'une page vont **en bas du bandeau vert**, comme sur les ~190 pages de ville : rangée sur toute la largeur, fin trait au-dessus, nombres en jaune (Fraunces 300, unité en petit italique), légende courte en blanc atténué, 2 colonnes sur téléphone (`.hs` des pages Formations obligatoires). Effet : les nombres défilent de 0 à leur valeur quand ils apparaissent (valeur finale dans le HTML, rien sans JavaScript ni avec `prefers-reduced-motion` ; jamais sur un numéro comme un Cerfa). Jamais de cartes de chiffres qui chevauchent le bandeau, ni de chiffres posés seuls sur fond clair (Jason, 14/12/2026 : « c'est moche de mettre des informations juste comme ça »). La ligne `.pv` de l'accueil est réservée à ses chiffres en direct.
- **Moins de paragraphes, plus de cartes** : une idée = une carte avec icône, titre court, 1 ou 2 phrases, pastilles de faits (durée, validité).
- **Un petit outil** quand le sujet s'y prête (questions oui / non qui donnent un résultat immédiat).
- **Apparition en fondu au défilement** : classe `.rv`, activée seulement si le JavaScript tourne (`html.rvjs`), sinon le contenu reste visible ; respecter `prefers-reduced-motion`.
- **Sources** : en petites pastilles « Source » sous chaque bloc (`a.sc`, jamais `.sc` seul, nom du site, lien), et la liste complète repliée en bas de la FAQ. Les sources restent obligatoires, mais ne doivent pas alourdir la page.
- **FAQ** : en deux colonnes (titre à gauche, questions à droite), bouton `+` rond qui tourne à l'ouverture.

## Pièges

- **Menu : ses réglages sont communs à tout le site** (`nav.js`) et aucune page ne doit pouvoir les modifier. `nav.js` pose sur `nav#nav` des classes d'état : `sc` (menu défilé, vert), `nv-light` (blanc), `open`, `mob-lock`, `n-boot`. Ne jamais nommer une classe de page ainsi : les pastilles Source s'écrivent `a.sc` (jamais `.sc` seul), un bloc de lecture `.lect`. Le 14/12/2026, `.sc i` rendait l'icône de « Mon espace » invisible sur les pages Formations obligatoires, et `.sc{max-width:460px}` réduisait le menu à 460 px sur les pages Audit de fiche Google et Analyse d'annonce. Contrôle : `scripts/verifier-polices.mjs` (CI).
- Icônes Phosphor : seules les variantes regular (`ph`), bold (`ph-bold`) et light existent sur le site. **Pas de `ph-fill`** (l'icône ne s'affiche pas).
- `scripts/build-phosphor-subset.mjs` réécrit plus de 1 000 pages en local : ne pas le commiter, la mise en ligne le relance.
- Grilles en `repeat(n,minmax(0,1fr))` qui passent à 2 puis 1 colonne (1100 et 640 px), voir `responsive.md`.
- Ne jamais mettre deux cartes côte à côte dans la moitié d'une grille à deux colonnes : texte écrasé (vu le 14/12/2026).
- **Marge négative sur le premier élément d'une section** : elle « traverse » la section (fusion des marges) et c'est toute la section qui remonte. Si un chevauchement est vraiment voulu, `display:flow-root` sur la section (vu le 14/12/2026).

## Vérifier avant de pousser

Captures à **1920, 1280 et 390 px** (pleine page et écran par écran), aucun défilement de côté (`scrollWidth` égal à la largeur), contenu visible jusqu'en bas, outils interactifs cliqués une fois sans erreur.

## Règle de mise en page commune (15/12/2026)

Jason : « une seule règle de mise en page pour tout le site », avec les **pages ménage par ville** comme référence (`menage-lcd-nantes`), l'accueil pour le reste (couleurs, cartes, polices). Exemple du problème : `devenir-hote-airbnb-rouen` avait le fil d'Ariane à 18 px sous le menu (caché sous le menu sur téléphone), et un en-tête plus à gauche que le corps (en-tête 1 100 px avec marges dehors, corps 1 100 px avec marges dedans : 60 px d'écart).

**Mesures (toutes les pages intérieures)** : variables dans `/mise-en-page.css`.
- Conteneur : `max-width:1100px`, marges de côté `clamp(20px,5vw,48px)` comprises (texte de 1 004 px à 1 920 px). En-tête et corps dans le **même** conteneur : même bord gauche (458 px à 1 920, 138 px à 1 280, 20 px à 390).
- Place du menu : `body{padding-top:64px}` (nav.js prolonge le premier bandeau jusqu'en haut). Fil d'Ariane à 72 px sous le menu à 1 920 et 1 280, 48 px à 390.
- Bandeau d'en-tête : `padding:clamp(48px,7vw,80px) 0 clamp(44px,6vw,64px)`. Sections : `clamp(44px,6vw,68px)` en haut et en bas, fin trait `rgba(0,76,63,.09)` entre deux sections sur même fond.
- Titres : h1 Fraunces 400 `clamp(30px,4.5vw,48px)`, h2 Fraunces 400 `clamp(22px,2.8vw,30px)`. Paragraphes **16 px** (Jason, 16/12/2026 : norme de lisibilité, téléphone compris), interligne 1,75, largeur de lecture 760 px au plus.
- Contraste : fil d'Ariane et petites légendes des chiffres sur le vert en `rgba(255,255,255,.78)` (liens du fil en blanc), au lieu de 0,35 à 0,5 avant (sous le seuil AA de 4,5:1).

**Comment l'appliquer** : jamais en recopiant le CSS dans une page. `node scripts/inject-mise-en-page.mjs` relie **toutes les pages du site sauf l'accueil** (1 327 le 16/12/2026) à `/mise-en-page.css?v=<empreinte>` (dernière ligne du `<head>`, ou juste avant le bloc `COURSE:START` des formations, que `inject-course-formations.mjs` remet toujours en dernier) et pose `class="pg pg-<famille>"` sur `<body>` (familles : `scripts/lib/mise-en-page.mjs`, `familleDe`). `--seul=<chemin>` pour une page ou un dossier, `--check` pour contrôler. Lancé par `scripts/build-site.sh` à chaque mise en ligne (une page regénérée sans la feuille, article du jour ou nouvelle ville, la reçoit donc au déploiement) et par `creer-ville.mjs`. Pas de contrôle en CI : la routine des articles écrit des pages sans la feuille, un échec enverrait un e-mail à Jason chaque jour. Un générateur qui compare la page entière en `--check` doit passer son HTML par `avecMiseEnPage(html, chemin)` (fait dans `build-villes-regions.mjs`).

**Ce que fait la feuille** : elle reconnaît les structures existantes, sans toucher au HTML : bandeaux d'en-tête `.hero .art-hero .hero-band .blog-hero .t-hero`, conteneurs `.hero-in .h-inner .t-in .s-in .wrap .container .art-hero-in .apl-in`, `<main>` utilisé comme conteneur (guides, pages légales, partenaires, comparatifs), corps d'article `.art-body` et `article.art` (SOS hôte, colonne de lecture de 760 px alignée à gauche). Toutes les règles sont préfixées par `body.pg`. **Nouvelle page** : utiliser ces noms de classes (`.hero` > `.s-in`, `section.sec` > `.s-in`), ou ajouter le nouveau nom dans la feuille, jamais une autre largeur.

**Contrôle du 16/12/2026** (1 328 pages à 1 920, 1 280 et 390 px) : aucun débordement, aucune erreur ; titre de page à 458 / 138 / 20 px du bord sur toutes les familles ; fil d'Ariane à 72 / 72 / 48 px sous le menu. **Exceptions voulues** : l'accueil (vitrine, 1 240 px) ; les 40 études de revenus par ville (`services/simulateurs/revenus-lcd/*`, en-tête en carte arrondie de 1 100 px : cartes alignées sur la carte, fil à 80 px) ; les outils `audit-gbp` et `analyse-annonce-airbnb` (écran d'outil centré) ; pages utilitaires centrées (`404`, `contact`, `mon-compte`, `ma-demande`, confirmations d'inscription) et fiches d'exemple des annuaires.

**Piège (16/12/2026, vu par Jason sur les simulateurs et l'analyse d'annonce)** : beaucoup de pages outils posent une carte qui remonte sur le bandeau vert (marge négative). La feuille ne touche donc **jamais au bas de l'en-tête** : réduit, le texte passait sous la carte (`/services/simulateurs`, `revenus-lcd`, `prix-lcd`). Et `<main>` n'est un conteneur que s'il ne contient pas lui-même un bandeau (`.hero`, `.t-hero`, `.az`, `header`, `.fx-top`…) : sinon le fond vert pleine largeur était rétréci à 1 100 px (`analyse-annonce-airbnb`, fiches d'exemple). **Contrôle avant chaque changement de la feuille** : comparer avant / après chaque page à 1 920 et 390 px, textes recouverts par un autre bloc (`elementFromPoint` au milieu de chaque texte) et bandeaux à fond plus étroits qu'avant ; le contrôle du 16/12 trouvait bien les 4 pages signalées et 0 après correction sur les 1 328 pages.

**Écarts relevés le 15/12/2026** (bord gauche du h1 / du corps à 1 920 px, largeur du texte, fil d'Ariane sous le menu) : ménage, photographe, dépannage 458/458, 1 004, 72 (référence) ; guides devenir-hôte 410/470, 980-1 100, 18 (-16 sur téléphone) ; régions 458/450, 1 020, 72 ; accueil et formations obligatoires 380, 1 160, 64 ; services, partenaires, calculateurs 470, 980, sans fil ou 112 ; pour-qui, SOS hôte, qui suis-je 420, 1 080, 112 ; comparatifs 400/476, 1 120, 90 ; annuaires 450/479, 1 020 ; lexique 500/560, 920/800, 88 ; articles du blog 580/410, 760/640 ; pages légales 620, 680. Titres h1 de 42 à 64 px, h2 de 20 à 46 px selon la famille.
