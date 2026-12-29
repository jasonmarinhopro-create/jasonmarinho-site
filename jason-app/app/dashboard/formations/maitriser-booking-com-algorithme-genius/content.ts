// Réécrite le 29/12/2026 à partir des pages officielles de Booking.com
// (docs/claude/formations.md, « Formation Booking.com »). Identifiants des
// leçons inchangés : la progression des membres en dépend.
export const BOOKING_FORMATION = {
  slug: 'maitriser-booking-com-algorithme-genius',
  title: 'Maîtriser Booking.com : ta fiche, tes prix et Genius',
  description: 'Créer une fiche Booking.com complète, comprendre ce qui compte dans le classement, calculer ce que Genius te coûte vraiment et gérer Booking.com avec Airbnb sans double réservation. Tout part de ce que Booking.com publie, sans recette miracle.',
  duration: '1h20',
  level: 'Intermédiaire',
  objectifs: [
    'Comprendre ce qui change entre Booking.com et Airbnb avant de t\'inscrire',
    'Remplir une fiche complète, avec des photos et des informations exactes',
    'Savoir ce que Booking.com dit de son classement, et ce qu\'il ne dit pas',
    'Calculer ce qu\'il te reste après la commission, Genius et les autres remises',
    'Choisir une politique d\'annulation adaptée à ton logement',
    'Gérer Booking.com et Airbnb ensemble sans double réservation',
  ],
  modules: [
    {
      id: 1,
      title: 'Avant de t\'inscrire',
      duration: '11 min',
      lessons: [
        { id: 1, title: 'Booking.com et Airbnb : ce qui change pour toi', duration: '6 min', content: `:::bref
- Booking.com met en relation : le contrat du séjour est entre le voyageur et toi.
- La réservation immédiate est le réglage de départ.
- La description affichée est rédigée par Booking.com, à partir de tes réponses.
:::

## Le même logement, d'autres habitudes

Si tu loues déjà sur Airbnb, tu connais le métier. Sur Booking.com, le logement, le ménage et l'accueil restent les mêmes. Ce sont les réglages qui changent, et c'est là que les mauvaises surprises arrivent.

## Le contrat est entre le voyageur et toi

Booking.com gère la plateforme. Le séjour, lui, est fourni par toi : en réservant, le voyageur conclut un contrat avec l'hébergeur. Tes conditions, tes horaires et ta politique d'annulation comptent donc vraiment. Écris-les avec soin.

> Source : Booking.com, « Notre fonctionnement »

## La réservation est immédiate

Au départ, le voyageur réserve sans te demander ton avis. Booking.com propose aussi la demande de réservation pour certains logements de particuliers : tu as alors 24 heures pour répondre. En échange, tu n'apparais plus pour les voyageurs de dernière minute, car la demande doit partir au moins trois jours avant l'arrivée.

> Source : Booking.com, documentation « Request to Book »

## La commission se calcule sur le total

Booking.com prend un pourcentage du montant de la réservation, frais de ménage compris. Le taux dépend du pays, du type de logement et de ton contrat : son aide parle de 10 à 25 %. En France, on voit souvent autour de 15 %. Le tien est écrit dans ton contrat et dans l'extranet, le site où tu gères ta fiche.

:::exemple
Trois nuits à 100 €, plus 50 € de ménage : 350 €. Avec 15 % de commission, Booking.com garde 52,50 € et il te reste 297,50 €. Si tu avais oublié le ménage dans ton calcul, tu te serais trompé de 7,50 €.
:::

## La description n'est pas la tienne

Sur Airbnb, tu écris ton texte. Sur Booking.com, la description est produite automatiquement avec tes équipements, ton adresse et les détails de tes chambres. Si une case est fausse, le texte le sera aussi. On s'en occupe dans le module 2.

:::retenir
Ne recopie pas ton annonce Airbnb telle quelle. Reprends plutôt chaque réglage un par un : réservation, prix, annulation, équipements.
:::

:::quiz
? Avec qui le voyageur conclut-il le contrat du séjour ?
- Avec Airbnb
* Avec toi, l'hébergeur
- Avec l'office de tourisme
= Booking.com gère la plateforme, pas le séjour lui-même.
:::

:::quiz
? Une réservation de 350 €, ménage compris, avec 15 % de commission : combien te reste-t-il ?
- 305 €
* 297,50 €
- 350 €
= 15 % de 350 € font 52,50 €. Les frais de ménage comptent dans le calcul.
:::` },
        { id: 2, title: 'Être en règle avant de publier', duration: '5 min', content: `:::bref
- Le numéro d'enregistrement est généralisé en France depuis le 20 mai 2026.
- Une résidence principale se loue 120 jours par an au plus, 90 si la commune l'a voté.
- Booking.com transmet tes revenus à l'administration fiscale.
:::

## Ton numéro d'enregistrement

La loi Le Meur du 19 novembre 2024 a généralisé la déclaration des meublés de tourisme, avec un numéro à afficher sur l'annonce. Si ta commune a déjà un service en ligne, c'est là que tu fais la demande. Sinon, passe par ta mairie.

Un service national unique a été annoncé pour la fin de 2026. Vérifie sur service-public.gouv.fr s'il est ouvert, et s'il faut y refaire ta demande.

:::chiffres
20 mai 2026 | date de généralisation du numéro
10 000 € | amende maximale sans déclaration
:::

> Source : loi n° 2024-1039 du 19 novembre 2024 ; service-public.gouv.fr, meublé de tourisme

## Le nombre de jours, si c'est ta résidence principale

Tu peux louer ta résidence principale 120 jours par an au plus. La commune peut voter une limite de 90 jours. Le total compte toutes les plateformes ensemble : 70 jours sur Airbnb et 60 sur Booking.com font 130, donc trop.

Une résidence secondaire n'a pas ce plafond. Dans certaines communes, elle demande par contre une autorisation de changement d'usage. Pose la question à ta mairie avant de publier.

## Tes revenus sont transmis

Comme les autres plateformes, Booking.com envoie chaque année à l'administration les sommes que tu as gagnées chez lui. Déclare la même base : ce que les voyageurs ont payé, avant commission si tu es au micro-BIC.

:::erreur
Déclarer le montant reçu sur ton compte. Au micro-BIC, l'abattement remplace tes frais : la commission ne se déduit pas en plus.
:::

## Ta liste avant de continuer

- Numéro d'enregistrement obtenu, ou demande déposée en mairie
- Règle de ta commune vérifiée : plafond de jours, changement d'usage
- Règlement de copropriété relu, si tu es en immeuble
- Assurance prévenue que tu loues en courte durée

:::quiz
? Tu loues ta résidence principale 70 jours sur Airbnb. Combien de jours te reste-t-il sur Booking.com, avec le plafond de 120 ?
- 120 jours
* 50 jours
- Autant que tu veux
= Le plafond se compte toutes plateformes ensemble.
:::

:::quiz
? Au micro-BIC, quel montant déclares-tu ?
* Ce que les voyageurs ont payé, avant commission
- Ce que tu as reçu sur ton compte
- Seulement les séjours Airbnb
= L'abattement du micro-BIC tient déjà compte de tes frais.
:::

:::action
titre: Vérifie ton numéro d'enregistrement
texte: Ajoute-le à ta fiche logement, tu l'auras sous la main au moment de publier.
lien: /dashboard/logements
bouton: Ouvrir mes logements
:::` },
      ],
    },
    {
      id: 2,
      title: 'Une fiche complète et exacte',
      duration: '12 min',
      lessons: [
        { id: 3, title: 'Remplir ta fiche, section par section', duration: '6 min', content: `:::bref
- Booking.com donne à ta fiche un score de 0 à 100 %, visible dans l'extranet.
- Chaque équipement coché sert aux filtres des voyageurs.
- Ne coche que ce qui est vraiment dans le logement.
:::

## Pourquoi tout remplir

Un voyageur cherche rarement « un appartement ». Il cherche un appartement avec parking, climatisation ou lave-linge, et il coche ces cases dans les filtres. Si tu as un parking mais que tu ne l'as pas coché, tu disparais de sa recherche.

La qualité des informations fait aussi partie de ce que Booking.com cite pour son classement.

> Source : Booking.com, « Notre fonctionnement »

## Les six sections à vérifier

1. **Le type de logement et l'adresse.** Vérifie le point sur la carte : un voyageur perdu à 22 h, c'est toi qu'il appelle.
2. **Les chambres et les lits.** Le nombre de voyageurs, la taille et le type de chaque lit.
3. **Les équipements.** Fais le tour du logement avec ton téléphone et coche au fur et à mesure.
4. **Les horaires.** L'arrivée, le départ et la façon de récupérer les clés.
5. **Les règles.** Animaux, fumeurs, fêtes, enfants, âge minimum pour réserver.
6. **Les frais.** Ménage, taxe de séjour, caution. Tout ce que le voyageur paiera doit être annoncé.

:::astuce
Commence par les équipements qui servent de filtre : parking, Wi-Fi, climatisation, lave-linge, ascenseur, animaux acceptés. Ce sont ceux qui te font apparaître ou disparaître.
:::

## Ton score de fiche

Dans l'extranet, Booking.com affiche un score de 0 à 100 % et la liste de ce qui manque. Sers-t'en comme d'une liste de tâches. 100 % veut dire que la fiche est complète, pas que tu seras premier.

> Source : Booking.com, aide aux partenaires, « Improving your property page score »

## Une case fausse coûte plus cher qu'une case vide

Un voyageur qui avait choisi ton logement pour la climatisation et n'en trouve pas va se plaindre, puis le noter. Or la note des clients compte dans le classement. Enlève tout ce qui est en panne ou approximatif.

:::exemple
Le parking est dans la rue, gratuit, mais jamais garanti. Ne coche pas « parking privé ». Écris plutôt : « stationnement gratuit dans la rue, selon les places ».
:::

:::quiz
? Tu as un parking, mais la case n'est pas cochée. Que se passe-t-il ?
- Booking.com le devine avec tes photos
* Tu disparais des recherches filtrées sur « parking »
- Rien du tout
= Les filtres utilisent les cases que tu as cochées.
:::

:::quiz
? Que veut dire un score de fiche à 100 % ?
- Tu es premier dans les résultats
* Ta fiche est complète
- Ta commission baisse
= C'est une liste de tâches terminée, pas une promesse de classement.
:::` },
        { id: 4, title: 'Photos, nom et description : qui fait quoi', duration: '6 min', content: `:::bref
- Tu choisis les photos et le nom. Booking.com rédige la description.
- Au moins 10 photos, et 24 conseillées, en format horizontal.
- Une erreur dans la description se corrige d'abord dans tes équipements.
:::

## Tes photos

Elles décident souvent si on ouvre ta fiche. Booking.com cite les photos parmi les informations dont il tient compte, et le nombre de clics aussi.

:::chiffres
10 | photos au minimum
24 | photos conseillées
2048 x 1080 | taille conseillée en pixels
:::

> Source : Booking.com, aide aux partenaires, exigences sur les photos

Dans l'ordre : la pièce qui donne envie, les chambres, la salle de bain, la cuisine, puis l'extérieur et le quartier. Ajoute une photo pour chaque équipement important. Tiens ton téléphone à l'horizontale, à hauteur de poitrine, en plein jour.

## Le nom du logement

Il doit être clair et propre à ton logement. Booking.com conseille d'éviter les abréviations, les symboles et les émojis, et d'indiquer le lieu.

:::exemple
**À éviter :** « *** SUPERBE T2 HYPER CENTRE *** »
**Mieux :** « Appartement Le Canal, Vieux-Port de La Rochelle »
Le second dit ce que c'est et où c'est, et on s'en souvient.
:::

## La description

Tu ne l'écris pas. Booking.com la génère avec tes équipements, ton adresse et le détail de tes chambres, puis la traduit. Si elle contient une erreur :

1. Corrige l'information dans la bonne section de l'extranet.
2. Relis la description une fois mise à jour.
3. S'il reste une erreur, demande une correction dans la rubrique des descriptions.

> Source : Booking.com, aide aux partenaires, « Changing your property description or room details »

## Où mettre tes mots à toi

Il te reste le profil d'hôte. Tu peux y présenter le logement, le quartier et toi-même. C'est la place de ce qu'aucune case ne dit : la boulangerie du coin, la rue calme, le soleil du soir sur la terrasse. Pour un détail pratique important, utilise aussi la zone des informations complémentaires.

:::retenir
Sur Booking.com, bien décrire son logement, c'est d'abord bien cocher ses cases.
:::

:::quiz
? Ta description parle d'un balcon que tu n'as pas. Par quoi commences-tu ?
- Réécrire tout le texte
* Vérifier la case « balcon » dans tes équipements
- Supprimer la fiche
= Le texte est produit à partir de tes réponses.
:::

:::quiz
? Combien de photos Booking.com conseille-t-il ?
- 5
- 10
* 24
= 10 est le minimum, 24 le nombre conseillé.
:::

:::action
titre: Prépare ta visite du logement
texte: Note tes équipements dans ta fiche logement : tu n'auras plus qu'à les recopier dans l'extranet.
lien: /dashboard/logements
bouton: Ouvrir mes logements
:::` },
      ],
    },
    {
      id: 3,
      title: 'Genius et le classement',
      duration: '13 min',
      lessons: [
        { id: 5, title: 'Genius : ce que ça apporte, ce que ça coûte', duration: '7 min', content: `:::bref
- Genius est le programme de fidélité de Booking.com : c'est toi qui paies la remise.
- La remise de base est de 10 %. Celles de 15 et 20 % sont facultatives.
- Elle peut s'ajouter à d'autres remises : calcule toujours ce qu'il te reste.
:::

## Comment ça marche

Les voyageurs qui réservent souvent sur Booking.com ont un niveau Genius. Quand ils voient un logement participant, ils ont une remise. En échange, ton logement porte le badge Genius, et ce programme fait partie de ceux qui influencent le classement.

Pour participer, Booking.com demande en général au moins 3 avis et une note de 7,5. Ta situation exacte est affichée dans l'extranet.

> Source : Booking.com, aide aux partenaires, « Understanding the Genius marketing programme »

## Trois remises possibles

- **10 %**, la remise de base, ouverte à tous les voyageurs Genius.
- **15 %**, facultative, pour les niveaux 2 et 3.
- **20 %**, facultative, pour le niveau 3.

Le niveau 2 s'obtient après 5 réservations en deux ans, le niveau 3 après 15.

## Ce qu'il te reste

Voici une nuit à 100 €, avec 15 % de commission prise pour l'exemple.

| Situation | Payé par le voyageur | Pour toi |
|---|---|---|
| Sans remise | 100 € | 85 € |
| Genius 10 % | 90 € | 76,50 € |
| Genius 10 % + tarif mobile 10 % | 81 € | 68,85 € |
| Genius 20 % | 80 € | 68 € |

Le tarif mobile est une autre remise, réservée aux réservations faites sur téléphone. Certaines remises s'additionnent, d'autres non : regarde le prix final dans l'extranet avant de valider.

:::exemple
Tu fais 20 nuits par mois à 85 € nets, soit 1 700 €. Avec Genius sur toutes tes nuits, il t'en faut 23 à 76,50 € pour gagner plus. Si tu en gagnes trois, c'est intéressant. Si ton calendrier est déjà plein, tu perds de l'argent.
:::

## Quand dire oui, quand dire non

**Plutôt oui** si tu débutes, si tu as des nuits vides ou si beaucoup de logements autour de toi portent le badge.

**Plutôt non** si tu remplis déjà bien, ou si ta marge est faible.

Booking.com permet de mettre la remise en pause sur certaines dates, jusqu'à 30 jours. Garde ces jours pour tes meilleures semaines.

:::astuce
Reste à 10 % au départ. Compare un mois avant et un mois après : nuits vendues, et surtout argent reçu. Les remises de 15 et 20 % ne se discutent qu'ensuite.
:::

:::quiz
? Qui paie la remise Genius ?
- Booking.com
* Toi
- Le voyageur
= Elle est retirée de ton prix, puis la commission s'applique sur le reste.
:::

:::quiz
? Une nuit à 100 €, Genius à 10 % et 15 % de commission : combien te reste-t-il ?
- 90 €
* 76,50 €
- 75 €
= 100 € moins 10 % font 90 €, puis moins 15 % : 76,50 €.
:::

:::quiz
? Dans quel cas Genius risque-t-il de te faire perdre de l'argent ?
- Quand tu as beaucoup de nuits vides
* Quand ton calendrier est déjà plein
- Quand tu viens de t'inscrire
= Tu ferais une remise à des voyageurs qui seraient venus quand même.
:::` },
        { id: 6, title: 'Comment Booking.com classe les logements', duration: '6 min', content: `:::bref
- Le classement change à chaque recherche : il n'existe pas de place fixe.
- Booking.com cite le prix, les notes, les clics et les réservations.
- Aucun poids n'est publié : méfie-toi des pourcentages miracles.
:::

## Ce que Booking.com explique

Par défaut, les résultats sont triés par « Nos préférés ». Plusieurs algorithmes estiment quels logements ont le plus de chances d'être réservés par ce voyageur, pour ces dates. Deux personnes n'ont donc pas forcément la même liste.

Voici ce que la page officielle cite :

- **L'emplacement** du logement
- **Le prix** affiché sur Booking.com
- **La note des clients**
- **La qualité des informations**, dont les photos
- **Les clics** sur ta fiche, et **les réservations** par rapport aux visites
- **Les dates** : le délai avant l'arrivée et la durée du séjour

S'y ajoutent la recherche du voyageur, son historique, son pays et sa langue.

> Source : Booking.com, « Notre fonctionnement »

## Ce qu'il ne dit pas

Booking.com précise que le poids de chaque critère change selon la recherche. Une phrase comme « cette option te donne 30 % de visibilité en plus » ne peut donc pas être vérifiée.

La page ne cite pas non plus le délai de réponse, le taux d'acceptation ni la politique d'annulation. Ils comptent pour tes voyageurs, et on en parle dans le module 4. Mais personne ne peut te promettre qu'ils te feront monter.

## Ce qu'on peut payer

Trois programmes influencent aussi le classement, contre une commission plus élevée : Partenaires Préférés, Préférés Plus et le Visibility Booster. Les deux premiers ont des conditions d'entrée. Le troisième se règle pour des dates choisies.

:::erreur
Payer pour être plus vu alors que la fiche n'est pas prête. Si les photos ou le prix ne convainquent pas, tu paies plus cher des visites qui ne réservent pas.
:::

## Par quoi commencer

1. **On ne voit pas ta fiche ?** Vérifie tes dates ouvertes, ton séjour minimum et tes équipements.
2. **On la voit sans cliquer ?** Change la première photo, puis compare ton prix.
3. **On clique sans réserver ?** Regarde les frais, les avis et la politique d'annulation.

:::retenir
Ne change qu'une chose à la fois, et attends au moins deux semaines. Sinon, tu ne sauras pas ce qui a marché.
:::

:::quiz
? Que publie Booking.com sur le poids de chaque critère ?
- Une liste précise de pourcentages
* Qu'il change selon la recherche
- Que seul Genius compte
= Aucun pourcentage fixe n'est publié.
:::

:::quiz
? On voit ta fiche, mais personne ne clique. Que changes-tu d'abord ?
* La première photo
- Le règlement intérieur
- L'heure de départ
= Dans la liste, on voit surtout la photo, le prix et la note.
:::

:::action
titre: Calcule ce qu'il te reste vraiment
texte: Saisis ton prix Booking.com dans Mes prix pour voir ton revenu après commission et remise.
lien: /dashboard/calculateurs#mes-prix
bouton: Ouvrir Mes prix
:::` },
      ],
    },
    {
      id: 4,
      title: 'Messages, annulations et imprévus',
      duration: '17 min',
      lessons: [
        { id: 7, title: 'Répondre vite, pour les bonnes raisons', duration: '5 min', content: `:::bref
- Booking.com suit la part de messages auxquels tu réponds en 24 heures.
- Aucune page ne dit que cela te fait monter dans le classement.
- Un voyageur qui a sa réponse réserve plus facilement et stresse moins.
:::

## Ton score de réponse

Dans l'extranet, tu trouves un score de réponse. Il indique la part des messages de voyageurs auxquels tu as répondu en moins de 24 heures, sur les 30 derniers jours.

> Source : Booking.com, aide aux partenaires, « Understanding your reply score »

Tu liras souvent qu'il faut répondre en une heure ou en quatre heures sous peine d'être « pénalisé ». Je n'ai trouvé cette règle sur aucune page de Booking.com. Vise 24 heures sans exception, et plus vite quand tu peux.

## Pourquoi ça vaut le coup quand même

- Avant de réserver, le voyageur hésite entre plusieurs logements. Une réponse claire peut faire la différence.
- Avant l'arrivée, une question sans réponse devient un appel à 23 h.
- Après un problème, une réponse rapide évite souvent une mauvaise note. Et la note, elle, compte dans le classement.

## Prépare cinq réponses

Les mêmes questions reviennent toujours. Écris une fois :

1. L'arrivée : adresse, horaires, clés
2. Le stationnement
3. L'arrivée en avance ou le départ tardif
4. Le lit bébé, les animaux, les personnes en plus
5. Le problème sur place : qui appeler, et quand

:::exemple
« Bonjour Anna, oui, vous pouvez vous garer dans la rue gratuitement après 19 h. En journée, le parking Saint-Pierre est à 4 minutes à pied, environ 12 € la journée. Je vous envoie le plan la veille de votre arrivée. »
La réponse tient en trois phrases et évite la question suivante.
:::

:::astuce
Installe Pulse, l'application de Booking.com pour les hôtes, et active les notifications. Tu peux répondre depuis ton téléphone.
:::

## Et si tu reçois des demandes à accepter

Si tu as choisi la demande de réservation, tu as 24 heures pour accepter ou refuser. Règle plutôt tes conditions à l'avance : âge minimum, nombre de personnes, séjour minimum. Tu auras moins de refus à faire.

:::quiz
? Que mesure le score de réponse ?
* La part des messages traités en moins de 24 heures
- Le nombre de mots de tes réponses
- Ta note moyenne
= Il porte sur les 30 derniers jours.
:::

:::quiz
? Pourquoi répondre vite ?
- Parce que Booking.com garantit une meilleure place
* Parce que ça rassure le voyageur et évite des problèmes
- Pour payer moins de commission
= L'effet sur le classement n'est écrit nulle part, l'effet sur le voyageur est réel.
:::` },
        { id: 8, title: 'Choisir ta politique d\'annulation', duration: '6 min', content: `:::bref
- Plus tu es souple, plus on réserve facilement, et plus on peut annuler.
- Ce qui compte, c'est le temps qu'il te reste pour relouer.
- Tu peux proposer deux tarifs : un flexible, un non remboursable.
:::

## Il n'y a pas de bon choix universel

Une annulation gratuite rassure, et des voyageurs filtrent leurs résultats dessus. Mais chaque annulation tardive peut te laisser une nuit vide. Booking.com ne cite pas la politique d'annulation parmi ses critères de classement. Choisis donc pour ton logement, pas pour l'algorithme.

## La bonne question : en combien de temps reloues-tu ?

Regarde tes dix dernières réservations. Combien de jours avant l'arrivée ont-elles été faites ?

- **Souvent moins d'une semaine avant**, comme en ville : tu peux être souple, tu retrouveras quelqu'un.
- **Souvent un ou deux mois avant**, comme une grande maison l'été : protège-toi plus tôt.

:::exemple
Une maison à 1 200 € la semaine, réservée en général deux mois avant. Avec une annulation gratuite jusqu'à la veille, tu peux perdre toute la semaine. Avec une limite à 14 jours, il te reste deux semaines pour chercher, et une partie du prix si personne ne vient.
:::

## Deux tarifs plutôt qu'un

Booking.com te laisse créer plusieurs tarifs pour les mêmes dates, et conseille d'associer :

- **un tarif flexible**, au prix normal ;
- **un tarif non remboursable**, un peu moins cher.

Le voyageur choisit : payer moins, ou garder sa liberté.

> Source : Booking.com, aide aux partenaires, plans tarifaires

:::erreur
Oublier que la remise du tarif non remboursable peut s'ajouter à Genius. Avec 10 % chacune, une nuit à 100 € passe à 81 €, et il te reste 68,85 € après 15 % de commission.
:::

## Quand un voyageur te demande une exception

Il est malade, son train est annulé : il va t'écrire. Tu n'es pas obligé d'accepter si ta politique dit non. Une solution simple est de proposer d'autres dates, ou de rembourser si tu arrives à relouer. Réponds toujours dans la messagerie de Booking.com, pour garder une trace.

## Change selon la saison

Tu peux être souple en hiver et plus strict pendant un festival. Le changement vaut pour les nouvelles réservations. Celles déjà prises gardent les conditions acceptées ce jour-là.

:::quiz
? Que regarder en premier pour choisir ta politique ?
- La couleur de ta fiche
* Combien de jours à l'avance on réserve chez toi
- Le nombre de photos
= Plus on réserve tard, plus il est facile de relouer après une annulation.
:::

:::quiz
? Pourquoi proposer deux tarifs ?
* Pour laisser le choix entre un prix bas et la liberté d'annuler
- Pour payer deux fois la commission
- Parce que c'est obligatoire
= Chaque voyageur prend ce qui compte le plus pour lui.
:::` },
        { id: 9, title: 'Double réservation : l\'éviter, et réagir', duration: '6 min', content: `:::bref
- Si tu ne peux pas accueillir un voyageur, c'est à toi de trouver une solution.
- La différence de prix et le transport peuvent être à ta charge.
- La meilleure protection, c'est un calendrier à jour partout.
:::

## Ce qui se passe si deux voyageurs ont la même nuit

Une réservation confirmée t'engage. Si tu ne peux pas l'honorer, Booking.com te demande de reloger le voyageur dans un logement proche, de qualité égale ou meilleure. Peuvent te revenir :

- la différence de prix ;
- le transport vers l'autre logement ;
- la commission de la réservation, selon les cas.

> Source : Booking.com, aide aux partenaires, pages sur la surréservation

:::exemple
Ta nuit est à 90 €. Le seul logement équivalent est à 140 €, et le taxi coûte 15 €. L'erreur te revient à 65 €, sans compter ta soirée au téléphone.
:::

## Les bons gestes, dans l'ordre

1. **Préviens tout de suite.** Plus tu attends, moins il reste de logements libres.
2. **Cherche avant d'écrire**, si tu peux : arrive avec une ou deux solutions concrètes.
3. **Écris dans la messagerie**, puis appelle le voyageur.
4. **Contacte Booking.com** si tu ne trouves pas, ou si le voyageur refuse.
5. **Bloque la date partout**, pour ne pas recommencer.

:::erreur
Pousser le voyageur à annuler lui-même sans rien lui proposer. Il a payé, il a une réservation, et il te laissera sans doute un avis.
:::

## D'où viennent les doubles réservations

- Un calendrier relié dans un seul sens : Airbnb bloque Booking.com, mais pas l'inverse.
- Le délai entre deux mises à jour.
- Une réservation en direct, prise au téléphone et jamais notée.
- Une date rouverte par erreur après une annulation.

:::astuce
Tu as une réservation en direct ? Bloque la date sur Booking.com et Airbnb avant de raccrocher. Ça prend une minute.
:::

## Ce qui n'existe pas

Tu liras parfois qu'une annulation coûte « 10 points pendant 90 jours », avec un score de fiabilité à surveiller. Je n'ai trouvé cette règle nulle part chez Booking.com. Le vrai coût, c'est un voyageur sans logement et une facture pour toi. C'est déjà bien assez.

:::quiz
? Tu as une double réservation. Que fais-tu en premier ?
- Attendre que l'un des deux annule
* Prévenir vite et chercher un logement équivalent
- Fermer ton compte
= Chaque heure perdue réduit les solutions possibles.
:::

:::quiz
? Tu prends une réservation en direct par téléphone. Quel réflexe ?
* Bloquer la date partout tout de suite
- La noter le week-end
- Rien, les calendriers se débrouillent
= Une réservation que les plateformes ne connaissent pas reste ouverte à la vente.
:::

:::action
titre: Relie tes calendriers
texte: Ajoute les liens d'Airbnb et de Booking.com pour voir toutes tes réservations au même endroit.
lien: /dashboard/calendrier
bouton: Ouvrir mon calendrier
:::` },
      ],
    },
    {
      id: 5,
      title: 'Des informations claires, pour les voyageurs et pour l\'IA',
      duration: '10 min',
      lessons: [
        { id: 10, title: 'ChatGPT et Booking.com : où on en est', duration: '5 min', content: `:::bref
- Une application Booking.com existe dans ChatGPT depuis octobre 2025.
- Elle a été lancée hors d'Europe, et je n'ai pas trouvé de date pour la France.
- Il n'y a rien à acheter ni à activer : une fiche exacte suffit.
:::

## Ce qui existe

En octobre 2025, OpenAI a ouvert ChatGPT à des applications, dont celle de Booking.com. Le voyageur décrit ce qu'il cherche, et l'application lui montre des logements avec photos et prix. Il termine ensuite sur Booking.com.

Au lancement, ces applications n'étaient pas proposées dans l'Union européenne, en Suisse ni au Royaume-Uni. OpenAI a dit vouloir les y ouvrir. À la fin de 2026, je n'ai pas trouvé d'annonce officielle pour la France.

> Source : OpenAI, « Introducing apps in ChatGPT », octobre 2025 ; Booking.com, annonces presse

## Ce qu'on ne sait pas

Ni OpenAI ni Booking.com ne publient la façon dont les logements proposés sont choisis. Si quelqu'un te vend « les quatre critères de ChatGPT », demande-lui d'où il les tient.

:::erreur
Payer un service qui promet de te « référencer dans ChatGPT » sur Booking.com. Aucun réglage de ce genre n'existe dans l'extranet.
:::

## Ce que tu peux faire quand même

Un voyageur peut déjà demander conseil à une IA, puis comparer des logements. Dans tous les cas, elle ne peut parler que de ce qui est écrit. Trois choses t'aident, et elles servent d'abord aux humains :

- **Des équipements cochés et exacts.** C'est la base de ta fiche.
- **Des faits, plutôt que des adjectifs.** « À 6 minutes à pied de la gare » vaut mieux que « bien situé ».
- **Des avis précis.** Un voyageur qui écrit « très calme la nuit » le dit mieux que toi.

:::exemple
Demande à une IA : « Voici la fiche de mon logement. Convient-il à une famille avec un bébé ? » Colle ton texte. Si elle répond qu'elle ne sait pas s'il y a un lit bébé, tes voyageurs ne le savent pas non plus.
:::

:::retenir
Ne travaille pas pour ChatGPT. Travaille pour qu'aucune question simple ne reste sans réponse sur ta fiche.
:::

:::quiz
? Que dois-tu acheter pour apparaître dans l'application Booking.com de ChatGPT ?
- Un abonnement Genius
- Un service de référencement
* Rien, ce réglage n'existe pas
= Garde ton budget pour de meilleures photos.
:::

:::quiz
? Quelle phrase aide le plus un voyageur, ou une IA ?
- « Très bien situé »
* « À 6 minutes à pied de la gare »
- « Emplacement de rêve »
= Un fait se vérifie et se compare.
:::` },
        { id: 11, title: 'Remplacer les adjectifs par des faits', duration: '5 min', content: `:::bref
- Remplace chaque adjectif par un fait : une distance, une taille, un nombre.
- Dis aussi ce qui pourrait gêner : c'est moins de mauvaises notes.
- Garde ces faits au même endroit, pour toutes tes annonces.
:::

## Où ça sert

Sur Booking.com, la description est générée. Tes propres mots vont dans ton profil d'hôte, dans les informations complémentaires et dans tes messages. Sur Airbnb ou sur ta page de réservation en direct, tu écris tout. Le même travail te sert donc partout.

## Du flou au précis

| Avant | Après |
|---|---|
| Bon Wi-Fi | Fibre, 300 Mb/s mesurés dans le salon |
| Proche de tout | Supérette à 200 m, gare à 6 min à pied |
| Grand lit confortable | Lit de 160 x 200 cm, deux oreillers par personne |
| Idéal télétravail | Bureau de 120 cm, chaise réglable, prise à côté |
| Quartier calme | Rue sans issue, chambre côté cour |

Mesure vraiment. Un débit se teste en une minute sur ton téléphone, et une distance se vérifie sur une carte.

## Dis aussi ce qui gêne

Un quatrième étage sans ascenseur n'est pas un défaut si on le sait avant. Découvert avec trois valises, il devient un avis à 6.

:::exemple
« L'appartement est au 4e étage sans ascenseur, avec un escalier étroit. Il ne convient pas aux poussettes. En échange, il est très lumineux et on n'entend pas la rue. »
:::

## Écoute tes avis

Relis tes derniers avis. Si trois voyageurs parlent du petit marché du samedi, parle-en toi aussi. S'ils demandent tous où se garer, ta réponse est mal placée.

:::astuce
Fais relire ta fiche par quelqu'un qui n'est jamais venu, et demande-lui de te poser cinq questions. Chaque question est une information qui manque.
:::

## Dix faits à préparer

Surface, étage et ascenseur, taille de chaque lit, débit du Wi-Fi, distance de la gare ou de l'arrêt le plus proche, stationnement, chauffage ou climatisation, équipement bébé, niveau de bruit, façon de récupérer les clés.

:::quiz
? Quelle phrase est la plus utile ?
- « Une literie de qualité »
* « Un lit de 160 x 200 cm »
- « Des nuits de rêve »
= Le voyageur sait à quoi s'attendre.
:::

:::quiz
? Ton logement est au 4e étage sans ascenseur. Que fais-tu ?
- Tu n'en parles pas
* Tu le dis clairement avant la réservation
- Tu attends la question
= Une surprise à l'arrivée finit souvent dans un avis.
:::

:::action
titre: Note tes dix faits
texte: Mets-les dans ta fiche logement, tu les réutiliseras pour chaque annonce.
lien: /dashboard/logements
bouton: Ouvrir mes logements
:::` },
      ],
    },
    {
      id: 6,
      title: 'Booking.com et Airbnb ensemble',
      duration: '12 min',
      lessons: [
        { id: 12, title: 'Relier tes calendriers et fixer tes prix', duration: '7 min', content: `:::bref
- Relie les calendriers dans les deux sens, puis teste.
- Le lien iCal est gratuit, mais il a du retard.
- Compare ce qu'il te reste, pas le prix affiché.
:::

## Relier les calendriers, dans les deux sens

Un lien iCal est une adresse qui dit à une plateforme quelles dates sont prises sur l'autre. Il en faut deux :

1. Copie le lien d'export d'Airbnb et colle-le dans Booking.com.
2. Copie le lien d'export de Booking.com et colle-le dans Airbnb.
3. Bloque une date test d'un côté, puis vérifie plus tard de l'autre.

## Le retard

La mise à jour n'est pas immédiate. Je n'ai pas trouvé de délai garanti chez Booking.com, et des hôtes parlent de plusieurs heures. Pendant ce temps, la même nuit peut partir deux fois.

:::astuce
Pour limiter le risque, évite les réservations pour le soir même, ou demande un délai avant l'arrivée. Et regarde tes deux calendriers chaque fois qu'une réservation tombe pour bientôt.
:::

## Comparer ce qu'il te reste

En France, Airbnb prend 15,5 % à l'hôte, ou 18,6 % TVA comprise. Prenons 15 % pour Booking.com et une nuit à 100 €.

| Plateforme | Commission | Pour toi |
|---|---|---|
| Booking.com, sans remise | 15 € | 85 € |
| Airbnb, 15,5 % | 15,50 € | 84,50 € |
| Booking.com, Genius 10 % | 13,50 € | 76,50 € |

Sans remise, les deux se valent presque. C'est Genius qui creuse l'écart. Vérifie tes propres taux, et regarde sur ta facture si de la TVA s'ajoute à la commission.

## Faut-il un prix plus haut sur Booking.com ?

Si tu veux garder 85 € avec Genius à 10 % et 15 % de commission, il te faut afficher environ 111 €. Le calcul : 85 divisé par 0,85, puis par 0,90.

Attention, celui qui n'a pas la remise verra 111 €. Compare avec les logements voisins avant de monter ton prix.

:::exemple
Tu affiches 111 €. Le voyageur Genius paie 99,90 €, et il te reste 84,90 €. Celui qui n'est pas Genius paie 111 €, et il te reste 94,35 €.
:::

## Ce qui doit être identique partout

Le nombre de voyageurs, les horaires, les animaux, les fêtes et les équipements. Les prix, les remises et l'annulation peuvent être différents. Deux règlements qui se contredisent, c'est une dispute assurée.

:::retenir
Calendrier d'abord, règles ensuite, prix en dernier. Dans cet ordre, tu évites les ennuis les plus chers.
:::

:::quiz
? Pourquoi faut-il deux liens iCal ?
* Pour que chaque plateforme connaisse les dates de l'autre
- Pour doubler ta visibilité
- Parce que le premier est payant
= Avec un seul lien, une des deux plateformes continue de vendre des dates prises.
:::

:::quiz
? Tu veux garder 85 € avec Genius à 10 % et 15 % de commission. Quel prix afficher ?
- 100 €
* Environ 111 €
- 95 €
= 85 divisé par 0,85, puis par 0,90, donne environ 111 €.
:::` },
        { id: 13, title: 'Gestionnaire de canaux : quand en prendre un', duration: '5 min', content: `:::bref
- Un gestionnaire de canaux relie tes plateformes entre elles, prix compris.
- Avec un logement et deux plateformes, le lien iCal peut suffire.
- Fais la bascule dans une période calme, jamais en plein été.
:::

## À quoi ça sert

C'est un logiciel relié à tes plateformes. Une réservation sur l'une bloque la date sur les autres, bien plus vite qu'un lien iCal. Il sert aussi à changer tes prix à un seul endroit, et souvent à regrouper tes messages.

## En as-tu besoin ?

**Le lien iCal peut suffire** si tu as un seul logement, une ou deux plateformes, et peu de réservations de dernière minute.

**Un gestionnaire devient utile** si :

- tu as plusieurs logements ;
- tu es sur trois plateformes ou plus ;
- tu reçois souvent des réservations pour le lendemain ;
- tu changes tes prix chaque semaine.

:::exemple
Un outil à 30 € par mois coûte 360 € par an. Si une nuit te laisse 80 €, il se paie avec 5 nuits de plus, ou avec quelques doubles réservations évitées. Avec 40 nuits par an, réfléchis bien. Avec 200, la question ne se pose presque plus.
:::

## Ce qu'il faut vérifier avant de payer

- Est-il relié à Booking.com et à Airbnb par une vraie connexion, ou seulement par iCal ?
- Gère-t-il les remises de Booking.com, ou faut-il encore aller dans l'extranet ?
- Le prix est-il par logement ? Y a-t-il une commission sur les réservations ?
- Le support répond-il en français ?
- Peux-tu arrêter quand tu veux ?

Les tarifs changent souvent : regarde ceux du site officiel le jour où tu choisis, et profite d'une période d'essai.

## Changer sans casse

1. Choisis une semaine calme.
2. Note toutes tes réservations à venir avant de commencer.
3. Relie une plateforme, vérifie les dates et les prix, puis passe à la suivante.
4. Supprime les anciens liens iCal, pour ne pas bloquer deux fois.
5. Contrôle tes calendriers tous les jours pendant une semaine.

:::erreur
Laisser l'outil recopier ton prix Airbnb sur Booking.com sans regarder. Les remises ne sont pas les mêmes : refais ton calcul de la leçon précédente.
:::

:::quiz
? Dans quel cas un gestionnaire de canaux est-il le plus utile ?
- Un logement sur une seule plateforme
* Trois logements sur trois plateformes
- Un logement loué deux semaines par an
= Plus il y a de calendriers, plus le risque d'erreur augmente.
:::

:::quiz
? Quand faire la bascule ?
- La veille du 15 août
* Pendant une période calme
- N'importe quand
= Tu auras le temps de vérifier chaque date.
:::

:::action
titre: Compare ce que chaque plateforme te laisse
texte: Entre tes prix et tes commissions, puis regarde l'écart entre Airbnb et Booking.com.
lien: /dashboard/calculateurs#mes-prix
bouton: Ouvrir Mes prix
:::` },
      ],
    },
    {
      id: 7,
      title: 'Paiements, absences et dégâts',
      duration: '7 min',
      lessons: [
        { id: 14, title: 'Être payé et te protéger', duration: '7 min', content: `:::bref
- Signale une absence au plus tard 48 heures après le départ prévu.
- Regarde dans l'extranet quand et comment tu es payé.
- Annonce ta caution avant la réservation, jamais à l'arrivée.
:::

## Quand es-tu payé ?

Deux cas existent selon ton compte :

- **Le voyageur te paie directement**, et Booking.com t'envoie ensuite la facture de sa commission.
- **Booking.com encaisse** et te fait un virement après le départ. Selon ton pays et tes réglages, c'est chaque mois, chaque semaine ou chaque jour. En mensuel, le virement est traité au plus tard le 15 du mois suivant le départ.

Tout est dans la rubrique Finance. Si ton adresse ou tes informations fiscales ne sont pas validées, les virements peuvent être bloqués : fais-le dès l'inscription.

> Source : Booking.com, aide aux partenaires, questions sur les paiements

## Le voyageur ne vient pas

Appelle-le d'abord, il est peut-être simplement en retard. S'il ne vient vraiment pas, signale l'absence dans l'extranet, sur la réservation. Le bouton est disponible à partir de minuit le jour de l'arrivée, et jusqu'à 48 heures après la date de départ prévue.

Tu choisis alors d'appliquer tes frais ou d'y renoncer :

- **Tu appliques les frais** : la commission porte sur ces frais.
- **Tu renonces** : tu ne devrais pas payer de commission.
- **Tu oublies de signaler** : la commission est due sur toute la réservation.

> Source : Booking.com, aide aux partenaires, « Marking guest no-shows at your property »

:::exemple
Trois nuits à 100 €, le voyageur ne vient pas et tu ne signales rien. Avec 15 % de commission, tu peux payer 45 € pour un séjour qui n'a pas eu lieu.
:::

## Les dégâts et la caution

Booking.com prévoit deux solutions, selon ton logement :

- **Une caution que tu demandes toi-même.** Son montant et la façon de la payer doivent être écrits dans tes conditions.
- **Son programme pour les dégâts.** Rien n'est bloqué à la réservation. S'il y a un problème, tu fais une demande et Booking.com la transmet au voyageur, dans la limite d'un plafond.

Regarde dans les conditions de l'extranet ce qui t'est proposé, avec le délai pour faire ta demande.

> Source : Booking.com, aide aux partenaires, options pour les dégâts

:::erreur
Réclamer 500 € de caution le jour de l'arrivée alors que rien ne l'annonçait. Le voyageur peut refuser, et tu te mets en tort.
:::

## Garde des preuves

- Des photos datées après chaque ménage
- Tous les échanges dans la messagerie de Booking.com
- Les factures des réparations

En cas de désaccord, elles pèsent bien plus que ta parole contre la sienne.

## Ta prochaine étape

Booking.com t'apporte des voyageurs, et chacun d'eux coûte une commission. Une fois ta fiche en place, pense à la réservation en direct pour ceux qui veulent revenir. C'est ce que fait Driing, une plateforme sans commission dont je suis co-fondateur.

:::quiz
? Jusqu'à quand peux-tu signaler une absence ?
- Une heure après l'arrivée prévue
* 48 heures après la date de départ prévue
- Un an après
= Passé ce délai, la commission porte sur toute la réservation.
:::

:::quiz
? Quand annoncer ta caution ?
* Avant la réservation, dans tes conditions
- À la remise des clés
- Après le départ
= Le voyageur doit la connaître avant de payer.
:::

:::action
titre: Prépare ta caution
texte: Crée un modèle de contrat avec ta caution, puis annonce-la dans tes conditions sur Booking.com.
lien: /dashboard/contrats
bouton: Ouvrir mes contrats
:::` },
      ],
    },
  ],
}
