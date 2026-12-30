# Pilotage de Guidhôte : où on en est, ce qu'on garde, ce qui vient

Écrit le 30/12/2026 à la demande de Jason (« faire un dossier qui reprend tout ce qu'on a vu ensemble », « garder toutes ces belles idées », « les fondations, c'est le plus important »). **À lire en premier dans toute nouvelle conversation, avant le fichier du sujet.** Dépôt public : ici, jamais de clé, d'e-mail de membre ou de pro, de code de boîte à clés ni de chiffre d'affaires.

**Règle de tenue** : une conversation qui termine un chantier met à jour sa ligne ici (état, reste, question ouverte) et range le détail dans le fichier du sujet. Une demande de Jason qui vaut partout va dans « Ce que Jason aime ». Ce fichier reste court (moins de 200 lignes) : on remplace, on n'empile pas.

---

## 1. Ce que Jason aime (à appliquer sans qu'il le redemande)

**Le style**
- Une seule charte partout. App : `design-app.md` (cartes, carte verte unique, une action jaune). Site : `design-site.md` (cadre de l'accueil, 1 240 px, tout aligné sur le menu).
- **Jamais de texte brut posé là** : règles, conseils, sources, FAQ ont chacun leur habillage (icône, carte, grand chiffre). « C'est pas du tout stylisé, il n'y a aucun design, c'est dommage. »
- Des photos et des montages plutôt que des listes. Une photo de lieu montre vraiment ce lieu.
- Pas de liste interminable : montrer peu, bien choisi, puis « voir plus ». Rien de vide non plus.
- Rien qui bouge sans raison : pas de décalage de la page quand un panneau s'ouvre, pas de zoom quand un titre passe sur deux lignes.
- Un champ de saisie est toujours soigné : suggestions pour une ville, nombres espacés (100 000 €), choix par boutons.
- Il regarde sur téléphone autant que sur ordinateur : 390, 1 280 et 1 920 px avant de montrer.
- Refusé : vieux filtres gris, cases à cocher alignées, fonds verts plats, emojis (des icônes à la place), bleu et violet.

**Le contenu**
- Propre à chaque ville, sourcé, daté ; le moins de phrases répétées possible d'une page à l'autre.
- Un modèle validé devient le modèle des suivants (études de revenus : `seo-partenaires.md`, « Habillage des études »).
- Honnête : pas de faux avis, de fausses places restantes ni de gain promis. Prix abordables, un seul paiement plutôt qu'un abonnement.
- Dans les formulaires, presque rien d'obligatoire : « s'il n'y a pas, il n'y a pas ».

**La façon de travailler**
- Il n'est pas développeur : français simple, tutoiement, une seule question à la fois, avec un conseil clair.
- Gros écran nouveau : maquette d'abord. Petite correction : la faire directement.
- Tout doit être automatique. Corriger aussi ce qui ressemble à l'erreur signalée, sur toutes les pages.
- Économie de crédits : lire le fichier du sujet, pas tout le dépôt ; regrouper les mises en ligne.
- Aucun e-mail à des tiers sans son accord. Après une ville créée, lui dire combien il y en a au total.

---

## 2. Où en est chaque chantier

| Chantier | État au 30/12/2026 | Ce qui reste | Fichier |
|---|---|---|---|
| Serveur OVH et nom Guidhôte | Fait le 13/12, jasonmarinho.com redirige | Rien d'urgent | `technique.md`, `docs/bascule-guidhote.md` |
| Pages de ville | 218 villes, 872 pages (4 par ville) | Continuer, France seulement | `villes.md`, `contenu-local-pages-ville.md` |
| Études de revenus | 42 études (28 en France, 14 en Europe), toutes au nouveau modèle | Nouvelles villes au même modèle ; relire Bruxelles, Rome, Séville, Munich en janvier ; bilan Google en février | `seo-partenaires.md` |
| Prospection des pros | Essai de deux textes sur 216 pros | Ne rien changer avant la mi-janvier ; e-mails aux nouvelles villes avec l'accord de Jason | `prospection.md`, `fiches-non-revendiquees.md` |
| Annonces Airbnb (refonte et création) | En vente, espace client prêt, aucune commande encore | Suivre la première commande de bout en bout | `refonte-annonce.md` |
| Analyser un bien (« bon achat ») | En ligne | Essai par Jason ; décider plus tard d'une formule payante | `espace-hote.md` |
| **Mes finances** | Les 4 onglets et 3 formulaires au nouveau style | **À reprendre** : caution et import. Facture : ne pas la refaire, elle dépend du contrat (donc de Driing) et la facture électronique arrive ; idée d'un simple « reçu de séjour » montrée à Jason le 30/12, réponse attendue. **Assistant de contrat : ne pas y toucher** (Jason, 30/12), il ira chez Driing ; plus tard, lire les contrats de Driing pour les afficher ici. Caution (Stripe) et import restent dans Guidhôte | `espace-hote.md`, `design-app.md` |
| Trouver des voyageurs | Fini le 30/12 (« elle est très bien maintenant ») : groupes Facebook d'abord, dates à glisser | Rien | `espace-hote.md` |
| Espace investisseur | Refait le 25/12 | Impôts à revoir à la loi de finances 2027 ; relecture par un professionnel ; rappel avant l'effacement à 12 mois (accord attendu) | `espace-hote.md` |
| Plusieurs logements, conciergeries | Tout s'adapte au logement choisi | Ménage par équipe : maquette prête, attendre une première conciergerie | `espace-hote.md` |
| Formations | Bibliothèque refaite, une nouveauté par mois | Réglages de la tâche du 4 janvier (Jason) ; relire les autres leçons de réglementation en janvier | `formations.md` |
| Formations obligatoires (annuaire) | Guide public en ligne | Antennes de premiers secours par département (question ouverte) | `formations-obligatoires.md` |
| Réseaux sociaux | Automatique chaque jour, guide YouTube chaque lundi | Renommer la page Facebook (Jason) | `reseaux-sociaux.md` |
| Blog | Trois articles par semaine | Robot de publication réparé le 30/12 (3 articles étaient restés bloqués) | `scripts/articles/CONSIGNES.md` |
| Partenaires | Page refaite, 14 duels | LegalPlace : pourcentage et date de fin du code | `seo-partenaires.md` |
| Admin | Presque tout au nouveau style | Anciennes pages : actualités, communauté, formations, guides, gabarits, signalements, retours SOS, suggestions, Driing | `design-app.md` |
| Déclarations voyageurs | Marche, message et lien à copier | Passer au nouveau style | `espace-hote.md` |
| Driing et Guidhôte | Décidé le 28/12 : deux produits séparés, reliés par des liens | Contrats chez Driing quand ce sera prêt (prévenir 30 jours avant) ; la caution reste dans Guidhôte, reliée à Stripe (Jason, 30/12), loyer à revoir avec lui ; tout le reste demeure dans Guidhôte ; les membres Driing actuels gardent leur accès | ce tableau |

### Ordre conseillé
1. **Janvier, les dates** : pages 2027 et taxe de séjour (`passage-2027.md`), bilan de la prospection.
2. **Mes finances** : caution, puis import. Ni le contrat, ni la facture.
3. **Déclarations voyageurs** et anciennes pages admin, au nouveau style.
4. **Site personnel jasonmarinho.com** (partie 5).
En continu : villes, études, première commande de refonte.

---

## 3. Idées gardées pour plus tard

- Refonte d'annonce : option en visio pour la création du compte ; Booking seulement si des clients le demandent.
- Gestion à distance façon conciergerie, Airbnb seulement ; relevé mensuel pour les propriétaires.
- Connexion directe à Airbnb et Booking par un intermédiaire (étude à lancer).
- Liste commune des contrats Driing et Guidhôte : écartée pour l'instant, un bouton suffit.
- Partenariats avec les centres de formation ; badge des pros sur leurs sites ; liens depuis driing.co (`netlinking.md`).
- E-mail et vidéos avec Les Tricolores.

---

## 4. Conversations et tâches programmées

**Une équipe, pas une conversation par écran** (Jason, 30/12/2026 : « il y en a trop pour rien »). Jason parle surtout au chef d'orchestre, qui répartit. Titres : « Guidhôte : rôle ». Pas de nouvelle conversation pour une page : elle va au membre de l'équipe concerné. Une conversation devenue trop longue se remplace par une neuve du même nom : tout ce qui compte est dans `docs/claude/`.

| Conversation | S'occupe de | Lit d'abord |
|---|---|---|
| Guidhôte : chef d'orchestre | Priorités, rappels, site public, villes, études, SEO, blog, serveur ; répartit le travail | ce fichier |
| Guidhôte : hôtes | Tout l'espace hôte de l'app : accueil, réservations, Mes finances, Trouver des voyageurs, formations (et formations obligatoires), plusieurs logements et conciergeries, commandes d'annonces Airbnb | `espace-hote.md`, `design-app.md`, puis `formations.md` ou `refonte-annonce.md` |
| Guidhôte : pros | Photographes, ménage, dépannage : espace pro, annuaires, fiches à revendiquer, prospection, réponses aux pros | `pros-annuaire.md`, `prospection.md`, `fiches-non-revendiquees.md` |
| Guidhôte : investisseurs | Espace investisseur, « Analyser un bien », prêt et dossier | `espace-hote.md` (parties investisseur) |
| Guidhôte : admin | Pages d'administration, état de santé, lenteurs | `design-app.md`, `technique.md` |
| Guidhôte : comptable | L'argent de Jason : Stripe, page Ventes, factures à ranger, rappels Urssaf. Lecture seule sur Stripe, ne déclare rien, aucun montant dans le dépôt | `paiements-stripe.md`, `pros-annuaire.md` (partie Ventes) |
| Guidhôte : community manager | Réseaux sociaux et guide YouTube du lundi | `reseaux-sociaux.md` |

**Repris des conversations fermées le 30/12, réponse de Jason attendue** : réécrire l'article sur le paiement en direct (hôtes) ; attendre une première conciergerie avant le ménage par équipe, maquette prête (hôtes) ; relever les antennes Croix-Rouge et Protection civile par département, données déjà lues sur la branche `claude/centres-formation`, à ne pas supprimer (hôtes) ; rappel avant l'effacement à 12 mois (investisseurs).

**Une conversation qui porte une tâche programmée ne doit pas être archivée** sans déplacer la tâche.

| Tâche | Quand |
|---|---|
| Actualités | chaque jour, 10 h 02 |
| Community manager | chaque jour, 11 h 37 |
| Réponses aux pros à rédiger (conversation pros) | en semaine, 10 h 17 |
| Rédaction article | lundi, mercredi, vendredi, 10 h |
| Contrôle du blog | lundi, 5 h 51 |
| Guide YouTube | lundi, 9 h 36 |
| Nouveauté Formations | le 4 du mois, 14 h 12 |

---

Projet bêta de Claude Code : écarté pour l'instant (30/12), il consomme plus et il n'y a qu'un projet. À revoir au lancement du site personnel.

## 5. Prochain projet : le site personnel jasonmarinho.com

- Un premier jet existe sur la branche `claude/site-perso-jasonmarinho` (dossier `site-perso/`, rien en ligne) : repartir de là, avec le logo JM.
- **La vision (Jason, 30/12)** : son « Jarvis », l'endroit où il structure toute sa vie (quotidien, amis, voyages, famille, projets), relié à tous ses autres projets. D'abord Guidhôte qui tourne tout seul, ensuite celui-ci.
- **Si l'idée devient un produit pour les autres** : dépôt neuf et autre nom, jamais le dépôt personnel rendu public (tout son historique deviendrait lisible).
- **Dépôt privé obligatoire** : celui de Guidhôte est public, rien de sa vie privée ne doit y entrer. Espace personnel derrière une connexion.
- **Dépôt à part**, même compte GitHub, même serveur OVH, un dossier et un Docker par projet (déjà prévu ainsi) : ajouter un site ne touche pas aux autres.
- **Piège** : les anciennes adresses de jasonmarinho.com redirigent vers guidhote.fr, et doivent continuer sans limite. Le site personnel ne prend que l'accueil et ses propres pages. Repère prévu : juin 2027, quand Google aura bien suivi le changement d'adresse. Le construire et le relire avant ne gêne rien, tant qu'il n'est pas en ligne sur ce domaine.

---

## 6. À faire par Jason

- [ ] Avant le 4 janvier : dans la tâche « Nouveauté Formations du mois », ajouter le dépôt et Supabase.
- [ ] Avant le 31 janvier : déclaration Urssaf.
- [ ] Essayer « Estimer un bien » avec son PDF, la cloche et SOS Hôte sur téléphone.
- [ ] Toucher une fois le lien du livret et celui de l'avis Google dans son message d'arrivée.
- [ ] Imprimer l'affiche et scanner le Wi-Fi.
- [ ] LegalPlace : réduction et date de fin du code ; ouvrir une fois les liens AirDNA, Sport Découverte et Bankin'.
- [ ] Renommer la page Facebook ; montrer une dizaine de pages par jour à Google.
- [ ] Airbnb : vraies captures d'écran pour le guide « inviter un co-hôte », profil avec identité vérifiée.
- [ ] Faire relire la partie Budget et fiscalité de l'espace investisseur.

## 7. Questions ouvertes (attendre sa réponse)

1. Pied de page, « En Europe » : remplacer la longue liste d'études par un seul lien ?
2. Écrire aux trois pros de La Rochelle jamais contactés ?
3. Réécrire l'article sur le paiement en direct ?
4. Lancer l'étude sur la connexion Airbnb et Booking par un intermédiaire ?
