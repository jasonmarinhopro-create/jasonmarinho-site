# Liens vers guidhote.fr (netlinking), plan du 19/12/2026

Partie de la documentation interne (index : CLAUDE.md à la racine). Ouvert après le branchement de Semrush et Ahrefs (Jason, 19/12/2026).

## Constat

- **Note d'autorité Ahrefs (Domain Rating, 0 à 100) : guidhote.fr 0, jasonmarinho.com 0** (outil gratuit `public-domain-rating-free`, relevé du 19/12/2026). Concurrents : Driing 40, Welkeys 51, Les Bons Artisans 51, GuestReady 63, StarOfService 72, HabitatPresto 72, Superhote 75, Smoobu 85, Airbnb, PagesJaunes et Lodgify 90.
- Le site est propre techniquement (audit du 14/12, `seo-partenaires.md`) : le manque de liens d'autres sites est le point faible qui reste.
- **Outils** : Semrush connecté mais 0 unité d'API (tous les rapports refusés, même audit et suivi de positions) ; Ahrefs en offre gratuite (« Insufficient plan » sauf la note d'autorité, gratuite et sans limite). Jason reste en gratuit : ne rien proposer de payant.
- La note d'un domaine ne dit pas la valeur d'un lien venant d'une de ses pages : une page profonde ou un sous-domaine (ex. `*.myportfolio.com`, plateforme notée 91) transmet beaucoup moins. Un lien d'un site du même thème ou de la même ville compte aussi.

## Plan, par ordre d'effort et de gain

1. **Driing (note 40), Jason co-fondateur** : aucun lien vers guidhote.fr sur l'accueil (vérifié le 19/12). Ajouter dans le pied de page de driing.co (Webflow) un lien « Ressources pour les hôtes : Guidhôte » vers https://guidhote.fr. Effort : 5 minutes, par Jason.
2. **data.gouv.fr (note 90)** : publier une « réutilisation » de chaque jeu de données public que le site utilise (délibérations de taxe de séjour, Insee, liste publique des organismes de formation, Sirene), avec l'adresse de la page qui s'en sert. Gratuit, prévu pour ça. Effort : 15 minutes par jeu, compte data.gouv de Jason.
3. **Partenaires affiliés** (Lodgify 90, Brevo 92, Legalstart 83, LegalPlace 82, Qonto 80, AirDNA 78, Hospitable 77, Indy 76, Shine 73, PayFit 73, Tiime 72, Les Tricolores 68, Keobiz 64…) : Guidhôte leur envoie des clients. Demander une mention dans leur page partenaires ou leur blog (cas client, article invité). Aucun résultat garanti : à demander par e-mail, accord de Jason avant envoi.
4. **Presse locale avec des chiffres** (Le Progrès 82, Lyon Capitale 72, LyonMag 66, Nice-Matin 80, Le Parisien 89, actu.fr 87, 20 Minutes 85, Ouest-France 90, Made in Marseille 71) : les journalistes reprennent des données locales. Angle : études de revenus par ville, taxe de séjour officielle, nombre d'annonces, `/chiffres`. Un communiqué par ville pilote (Paris, Lyon, Nice). Accord de Jason avant tout envoi.
5. **Centres de formation référencés gratuitement** (UMIH 71, Croix-Rouge 81, Protection civile 71, organismes privés) : au moment de leur écrire (déjà prévu, `formations-obligatoires.md`), demander un lien vers leur fiche. Accord de Jason avant tout envoi.
6. **Badge des pros** (`lib/pros/badge.ts`, fenêtre sur l'Accueil des pros) : 8 pros seulement ont un site renseigné (7 photographes, 1 ménage), notes 0 à 7. Gain faible par lien mais local et du même thème : le rappeler dans les e-mails aux pros et aux conciergeries de l'annuaire à venir.
7. **Annuaire des conciergeries (à venir)** : mesurer la note du site de chaque conciergerie avant de la démarcher (`public-domain-rating-free`, gratuit) ; proposer le badge dès l'inscription.

## À ne pas faire

- Acheter des liens, échanger des liens en masse, s'inscrire dans des annuaires de liens : contraire aux règles de Google sur les liens artificiels (à relire sur Google Search Central, inaccessible depuis les sessions Claude le 19/12).
- Les liens des groupes Facebook et des réseaux sociaux sont en général sans effet sur la note : utiles pour les visites, pas pour l'autorité.

## Suivi

Relever chaque mois la note de guidhote.fr et des concurrents avec `public-domain-rating-free` (gratuit) et noter ici la date et les chiffres.
- 19/12/2026 : guidhote.fr 0, jasonmarinho.com 0, driing.co 40.

## Textes prêts

Réutilisations data.gouv.fr et e-mails (partenaires, presse, centres de formation, pros, conciergeries) : `netlinking-emails.md`.

## Badge des pros (19/12/2026)

Le badge (`badge/*.svg`) affiche encore « JM Jason Marinho » en 240 x 72 sur fond vert foncé. Remplacé le 19/12/2026 (Jason : « mettre les 3 badges ») : 3 versions Guidhôte plus discrètes, claire 140 x 44 (`badge/<métier>.svg`, même adresse que l'ancien, donc les badges déjà collés changent tout seuls), sombre 140 x 44 (`-sombre`) et mini 132 x 28 (`-mini`), générées par `node scripts/build-badges.mjs`. Depuis le 22/12/2026 : fenêtre sur l'Accueil des pros (`BadgeDialog`, voir `pros-annuaire.md`), texte du lien sans mots-clés. Avant : choix du pro dans Ma fiche (`BadgeSiteCard`, `BADGE_VARIANTES` de `lib/pros/badge.ts`, testé). Rangement (19/12/2026, Jason : « trop mis en avant, ça prend beaucoup de place ») : panneau fermé par défaut, ouvert par le bouton « Badge pour ton site » de la carte « Ton lien de fiche », à côté du QR code (`badgeHref` de `ShareFicheBlock`, ancre `#badge-site`). E-mail aux pros envoyé le 19/12/2026 avec l'accord de Jason (`netlinking-emails.md`, section 5) : 12 pros actifs (8 photographes, 4 ménage, hors fiches d'exemple et comptes non payés), par Resend, expéditeur « Jason de Guidhôte <notifications@guidhote.fr> », réponse vers contact@jasonmarinho.com. À relancer plus tard pour les nouveaux inscrits ; mesurer en janvier combien ont posé le badge.
