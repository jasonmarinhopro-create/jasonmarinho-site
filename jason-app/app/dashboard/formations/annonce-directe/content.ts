export const ANNONCE_DIRECTE_FORMATION = {
  slug: 'annonce-directe',
  title: 'Annonce Directe',
  description: 'Génère des réservations directes sans commission. Construis ton canal direct de A à Z, site, trafic qualifié, conversion et fidélisation, pour ne plus jamais dépendre d\'Airbnb.',
  duration: '4h30',
  level: 'Débutant',
  objectifs: [
    'Comprendre pourquoi réduire ta dépendance à Airbnb est urgent',
    'Créer une offre différenciante qui justifie de réserver en direct',
    'Construire un site de réservation directe qui donne envie de réserver',
    'Attirer du trafic qualifié avec le référencement local, Google et les réseaux sociaux',
    'Convertir les visiteurs avec des pages d\'annonce optimisées',
    'Fidéliser tes voyageurs pour des réservations récurrentes sans commission',
  ],
  modules: [
    {
      id: 1,
      title: 'Pourquoi la réservation directe change tout',
      duration: '30 min',
      lessons: [
        {
          id: 1,
          title: 'La dépendance à Airbnb : un risque que tu ne peux plus ignorer',
          duration: '15 min',
          content: `:::bref
- Dépendre d'une seule plateforme expose à une suspension, une hausse de commission ou un changement d'algorithme.
- La réservation directe est un canal parallèle, pas un remplacement d'Airbnb.
- Même 20 à 30 % de réservations en direct réduisent fortement le risque.
:::

## La réalité que personne ne veut voir

Beaucoup d'hôtes LCD tirent la totalité de leurs revenus d'Airbnb ou de Booking. C'est pratique. C'est dangereux.

Une modification d'algorithme, une suspension de compte, une augmentation des commissions, et ton chiffre d'affaires s'effondre du jour au lendemain. Ça arrive. Ça arrive souvent.

### Les risques réels de la dépendance

**Suspension de compte**

Airbnb peut suspendre un compte pour des motifs flous, un avis litigieux, une politique mal interprétée, une signalisation abusive. Des hôtes avec des années d'historique et des centaines d'avis 5 étoiles ont tout perdu du jour au lendemain.

**Commissions en hausse**

Airbnb a augmenté ses commissions plusieurs fois depuis 2020. Chaque augmentation réduit directement ta marge. Tu n'as aucun levier de négociation.

**Dépendance algorithmique**

Ton classement dans les résultats Airbnb dépend d'un algorithme opaque. Un changement d'algorithme peut diviser ton trafic par deux sans aucun avertissement.

:::exemple
Imagine 100 % de tes réservations sur Airbnb, et ton annonce suspendue 3 semaines en juillet le temps d'un litige. Ce sont 3 semaines de haute saison sans aucune autre source de réservations. Avec 20 % de réservations en direct, tu gardes un revenu pendant que tu règles le problème.
:::

### La solution : construire un canal parallèle

Les hôtes qui résistent aux crises ont tous un point commun : ils ont construit un canal de réservation directe. Pas pour remplacer Airbnb, pour ne plus en dépendre.

Dans cette formation, on construit ce canal ensemble. De zéro. Avec des outils accessibles, des coûts maîtrisés, et une méthode testée sur des dizaines d'hôtes.

Chaque module est actionnable dès la première heure. Tu n'as pas besoin d'un budget marketing, d'une agence ou d'un développeur. Tu as besoin d'une méthode.

:::retenir
La réservation directe ne remplace pas Airbnb : elle s'ajoute. L'objectif réaliste est d'abord une part, puis de la faire grandir année après année.
:::

:::quiz
? Quel est le principal risque de tirer tous tes revenus d'une seule plateforme ?
- Avoir trop de réservations
* Perdre tes revenus du jour au lendemain si ton compte ou l'algorithme change
- Payer trop d'impôts
= Suspension de compte, hausse des commissions ou baisse de visibilité : tout dépend d'une décision que tu ne contrôles pas.
:::

:::quiz
? Quelle est la bonne stratégie face à cette dépendance ?
- Baisser tes prix sur Airbnb
* Construire un canal direct en parallèle des plateformes
- Quitter Airbnb du jour au lendemain
= Les plateformes restent utiles pour te faire connaître ; le direct sécurise et améliore ta marge.
:::`,
        },
        {
          id: 2,
          title: 'Le modèle direct : combien ça rapporte vraiment (calcul commission)',
          duration: '15 min',
          content: `:::bref
- Depuis le 13 octobre 2026, Airbnb prélève 15,5 % à l'hôte en Europe, soit 18,6 % avec la TVA sans numéro de TVA.
- En direct, tu ne paies que les frais de paiement, autour de 1,5 % par carte européenne.
- Passer une partie de tes nuits en direct augmente ton revenu net sans changer ton prix.
:::

## Les vrais chiffres de la réservation directe

Calculons concrètement ce que représente la commission Airbnb sur ton activité annuelle, et ce que tu gagnerais en passant 30% de tes réservations en direct.

### La commission réelle : plus que tu ne crois

Depuis le 13 octobre 2026, en Europe, Airbnb prélève une **commission unique de 15,5 % côté hôte**, soit **18,6 % avec la TVA** sur cette commission. Le voyageur ne paie plus de frais de service en plus.

**Pour 100 nuits à 120€/nuit :**
- Revenus bruts : 12 000€
- Commission hôte (18,6 % TVA comprise) : -2 232€
- Frais de paiement : compris
- **Net hôte Airbnb : 9 768€**

**Pour les mêmes 100 nuits en direct :**
- Revenus bruts : 12 000€
- Frais de paiement Stripe (~2%) : -240€
- Frais channel manager (si applicable) : ~-120€
- **Net hôte direct : 11 640€**

Soit près de **1 900€ de plus** pour les mêmes nuits. En direct, tu peux aussi afficher un peu moins cher qu'Airbnb et rester gagnant, ce qui aide à convertir.

:::chiffres
15,5 % | frais hôte Airbnb en Europe depuis octobre 2026
18,6 % | avec la TVA, sans numéro de TVA
1,5 % + 0,25 € | frais Stripe pour une carte européenne standard
:::

:::exemple
Séjour de 700 € (7 nuits à 100 €).
Sur Airbnb, sans numéro de TVA : 700 × 18,6 % = 130,20 € de frais, tu reçois 569,80 €.
En direct, encaissé avec Stripe : 700 × 1,5 % + 0,25 € = 10,75 €, tu reçois 689,25 €.
Sur Driing (je suis co-fondateur), pas de commission sur la réservation : l'hôte paie un abonnement, le même quel que soit le nombre de séjours.
Écart : 119,45 € sur un seul séjour.
:::

:::astuce
Fais ce calcul avec ton vrai prix moyen et ton nombre de séjours de l'an dernier : le chiffre annuel est souvent la meilleure motivation pour s'y mettre.
:::

:::quiz
? Sur 12 000 € de nuitées, combien te coûte environ la commission Airbnb TVA comprise (18,6 %) ?
* Environ 2 230 €
- Environ 360 €
- Environ 600 €
= 12 000 × 18,6 % = 2 232 €. C'est ce que la réservation directe te permet de garder en partie.
:::

:::quiz
? En direct, quel coût remplace la commission de la plateforme ?
- Aucun coût, jamais
- Une commission de 15 %
* Les frais de paiement en ligne, autour de 1,5 %
= Un prestataire comme Stripe facture environ 1,5 % + 0,25 € par carte européenne.
:::

:::action
titre: Calcule ce que te coûtent tes commissions
texte: Dans Mes prix, compare ce que tu reçois sur chaque plateforme et en direct pour ton logement.
lien: /dashboard/calculateurs#mes-prix
bouton: Comparer mes revenus nets
:::`,
        },
      ],
    },
    {
      id: 2,
      title: 'Créer une offre irrésistible',
      duration: '45 min',
      lessons: [
        {
          id: 3,
          title: 'Définir ton avantage direct : ce que tu peux offrir qu\'Airbnb ne peut pas',
          duration: '25 min',
          content: `:::bref
- Sans avantage clair, personne ne réserve en direct.
- Quatre leviers : le prix, les extras, la flexibilité et la relation.
- Une remise de 5 à 10 % suffit souvent à déclencher la décision.
:::

## Pourquoi un voyageur réserverait en direct ?

La question centrale de cette leçon. Si tu n'as pas de réponse claire, personne ne réservera en direct.

### Les leviers de différenciation directe

**1. Le prix**, La réduction de commission que tu ne verses pas à Airbnb te permet d'offrir un tarif légèrement inférieur tout en gardant la même marge. -5% à -10% suffit à déclencher la décision.

**2. Les extras**, Ce qu'Airbnb ne peut pas offrir : accueil personnalisé, cadeau de bienvenue, service de conciergerie, transfert aéroport, late check-out garanti.

**3. La flexibilité**, Politique d'annulation plus souple, acompte réduit, possibilité de modifier les dates. Airbnb impose ses règles. Toi, tu choisis.

**4. La relation directe**, Certains voyageurs préfèrent parler à un humain. Une adresse email et un numéro de téléphone rassurent plus qu'un chat Airbnb.

:::exemple
Ce qu'un voyageur peut gagner en réservant chez toi en direct : un prix un peu plus bas que sur Airbnb, une arrivée anticipée offerte si le planning le permet, un contact direct avec toi avant le séjour. Choisis-en un ou deux et dis-le clairement.
:::

:::erreur
Proposer en direct exactement le même prix et les mêmes conditions que sur Airbnb. Le voyageur n'a alors aucune raison de quitter une plateforme qu'il connaît.
:::

:::quiz
? Quelle remise suffit généralement pour qu'un voyageur préfère réserver en direct ?
- 30 à 40 %
- Aucune, le voyageur réserve de toute façon
* 5 à 10 %
= La commission économisée te permet une petite remise visible tout en gagnant plus qu'avec la plateforme.
:::

:::quiz
? Lequel de ces avantages une plateforme ne peut-elle pas offrir à ta place ?
* Un accueil personnalisé ou un départ tardif garanti
- Une photo de couverture
- Un calendrier de disponibilités
= Les extras et la relation directe sont tes vrais différenciateurs face aux plateformes.
:::`,
        },
        {
          id: 4,
          title: 'Construire une offre de bienvenue qui déclenche la réservation directe',
          duration: '20 min',
          content: `:::bref
- Une offre de bienvenue simple et claire marche mieux qu'une longue liste d'avantages.
- Présente-la au bon moment : après un séjour, lors d'une demande, ou par QR code dans le logement.
- Une date limite douce pousse à décider sans mettre la pression.
:::

## L'offre de bienvenue : ton premier outil de conversion directe

Une offre de bienvenue bien construite peut multiplier par 3 ton taux de conversion direct.

### Structure d'une offre efficace

**Le timing** : l'offre doit être présentée au bon moment, après un premier séjour, lors d'une demande de disponibilité, ou via un QR code dans le logement.

**Le contenu** : simple, clair, immédiatement compréhensible. "Réservez directement et profitez de -10% + late check-out offert."

**L'urgence** : une date d'expiration douce, "offre valable pour les réservations avant le [date]", augmente le taux de conversion sans créer de friction.

:::exemple
« Réservez en direct sur Driing : 5 % de moins qu'ailleurs, et le panier petit-déjeuner du premier matin est offert. »
Une offre courte, chiffrée, que le voyageur comprend en une seconde.
:::

:::astuce
Calcule ce que l'offre te coûte face à la commission économisée. Sur un séjour de 700 €, offrir 5 % (35 €) reste bien moins cher que les frais d'une plateforme.
:::

:::quiz
? Quel est le meilleur moment pour présenter ton offre de réservation directe ?
* Après un premier séjour réussi ou via un QR code dans le logement
- Dans la description Airbnb, en lien externe
- Uniquement sur ta page Facebook
= Un voyageur satisfait est le plus enclin à revenir en direct. Les liens externes dans l'annonce Airbnb sont interdits.
:::

:::quiz
? Quelle offre est la plus efficace ?
* « Réserve en direct : moins 10 % et départ tardif offert »
- Une liste de quinze avantages
- « Contacte-moi pour connaître nos conditions »
= Simple, chiffrée et immédiatement compréhensible : c'est ce qui déclenche la réservation.
:::

:::action
titre: Prépare ton affiche avec QR code
texte: Crée une affiche à poser dans le logement pour inviter tes voyageurs à revenir en direct.
lien: /dashboard/outils-impression
bouton: Créer mon affiche
:::`,
        },
      ],
    },
    {
      id: 3,
      title: 'Construire ta présence en ligne',
      duration: '1h',
      lessons: [
        {
          id: 5,
          title: 'Choisir sa solution de réservation directe',
          duration: '20 min',
          content: `:::bref
- Pour démarrer sans créer de site ni faire de référencement : Driing, la plateforme de réservation directe sans commission (je suis co-fondateur).
- Ton propre site vient plus tard : il est long à construire, technique, et personne ne le trouve sans référencement.
- Quelle que soit la solution, synchronise tes calendriers pour éviter les doubles réservations.
:::

## Les options pour réserver en direct

Il n'existe pas une seule solution, mais il y a un ordre logique : commencer simple, puis construire ton propre site si ton activité le justifie.

### Pour commencer : Driing

Je vais être transparent : je suis co-fondateur de Driing, et je te le recommande parce que je le pense vraiment. Créer un site internet est fastidieux, et un site neuf n'apparaît pas sur Google sans des mois de référencement : ce n'est pas un bon point de départ pour un débutant.

Sur Driing, ton annonce est prête sans site à construire, les voyageurs qui cherchent à éviter les commissions te trouvent sur la plateforme, et il n'y a pas de commission sur les réservations : l'hôte paie un abonnement. Le voyageur paie le prix affiché, avec la comparaison face aux autres plateformes.

:::retenir
Driing ne remplace pas Airbnb ou Booking : tu y mets ton logement en plus, pour gagner des réservations sans commission sans devoir devenir webmaster.
:::

### Plus tard : ton propre site, 4 familles de solutions

Quand tu as plusieurs logements, des voyageurs fidèles et du temps à y consacrer, un site à toi peut compléter Driing. Les options :

**1. Channel managers avec site intégré** (Lodgify, Hostaway, Smoobu)
- Prix : 15-50€/mois
- Avantages : synchronisation automatique avec Airbnb/Booking, moteur de réservation intégré
- Idéal pour : hôtes avec 2+ logements

**2. WordPress + plugin de réservation** (MotoPress, WP Rentals)
- Prix : 50-200€ (achat unique) + hébergement
- Avantages : contrôle total, pas d'abonnement
- Idéal pour : profils techniques, long terme

**3. Constructeurs de sites** (Squarespace, Wix + Checkfront)
- Prix : 20-40€/mois
- Avantages : facile à créer et maintenir
- Idéal pour : débutants, un seul logement

**4. Page de réservation simple** (Superhote, Guesties)
- Prix : inclus dans certains channel managers
- Avantages : démarrage rapide, 0 compétences techniques
- Limite : comme pour tout site à toi, c'est à toi d'y amener des visiteurs

:::astuce
Avant d'investir dans un site, pose-toi une question : d'où viendront les visiteurs ? Sans référencement ni communauté, un site reste vide. C'est pour ça qu'une plateforme où les voyageurs cherchent déjà est le meilleur départ.
:::

:::erreur
Ouvrir un canal direct sans synchroniser tes calendriers. Une même nuit vendue deux fois, c'est un voyageur à reloger en urgence.
:::

:::quiz
? Tu débutes en réservation directe, sans compétence technique. Par quoi commencer ?
* Une plateforme de réservation directe comme Driing
- Construire ton propre site WordPress
- Acheter des publicités Google
= Ton annonce est prête sans site ni référencement, et les voyageurs te trouvent sur la plateforme.
:::

:::quiz
? Quel est le principal risque d'un site sans synchronisation de calendrier ?
- Trop d'avis clients
* Les doubles réservations
- Un site trop rapide
= Sans synchronisation, une nuit réservée sur Airbnb peut rester libre sur ton site.
:::`,
        },
        {
          id: 6,
          title: 'Créer des pages qui convertissent : structure, textes, photos',
          duration: '25 min',
          content: `:::bref
- Une page qui donne envie de réserver suit un ordre précis : photo, galerie, promesse, équipements, disponibilités, avis, questions.
- Les disponibilités et le prix doivent être visibles sans faire défiler.
- Les avis importés rassurent un visiteur qui ne te connaît pas.
:::

## La page de réservation directe parfaite

Une page de réservation directe efficace suit une structure précise. Voici les éléments indispensables.

:::astuce
Sur Driing (je suis co-fondateur), la structure de ta page d'annonce est déjà en place : photos, description, disponibilités, avis. Ces 7 blocs te servent à bien la remplir, et te serviront si un jour tu crées ton propre site.
:::

### Les 7 blocs d'une page qui donne envie de réserver

1. **Hero** : photo principale + titre de l'hébergement + localisation
2. **Galerie** : 8-12 photos dans l'ordre stratégique (salon, cuisine, chambre, extérieur, détails)
3. **Présentation** : 3-4 phrases qui vendent l'expérience, pas les équipements
4. **Équipements** : liste claire et exhaustive avec icônes
5. **Disponibilités et tarifs** : moteur de réservation visible tout de suite
6. **Preuves sociales** : avis importés depuis Airbnb ou Google
7. **FAQ** : 5-7 questions fréquentes qui lèvent les objections

:::exemple
**Titre faible :** « Bienvenue dans notre appartement »
**Titre fort :** « T2 lumineux avec terrasse, à 5 minutes à pied de la plage du Prado »
Le 2e dit où, quoi et pourquoi en une ligne.
:::

:::astuce
Affiche tes avis Airbnb sur ta page (en citant la source). Un voyageur qui ne te connaît pas cherche d'abord la preuve que d'autres ont été contents.
:::

:::quiz
? Où placer le moteur de réservation sur ta page ?
* Visible sans faire défiler
- Tout en bas, après la FAQ
- Sur une page séparée sans lien
= Un visiteur qui doit chercher comment réserver abandonne.
:::

:::quiz
? À quoi sert la section avis sur ta page directe ?
- Améliorer ton référencement Airbnb
- Remplacer les photos
* Rassurer un visiteur qui ne te connaît pas
= La confiance est le premier frein à la réservation directe ; les avis la lèvent.
:::`,
        },
        {
          id: 7,
          title: 'Configurer ton système de réservation et de paiement direct',
          duration: '15 min',
          content: `:::bref
- Le paiement est un point de friction majeur : un mauvais réglage fait abandonner.
- Stripe facture environ 1,5 % + 0,25 € pour une carte européenne.
- Un acompte à la réservation et le solde quelques jours avant l'arrivée protègent les deux parties.
:::

## Paiements directs : Stripe, PayPal et les alternatives

Le système de paiement est un point de friction majeur de la réservation directe. Un paiement mal réglé fait fuir les voyageurs.

### Stripe : la référence pour les hôtes

Stripe est la solution la plus utilisée par les hôtes qui encaissent eux-mêmes. Commission : 1,5 % + 0,25 € pour une carte européenne standard, plus pour les cartes hors d'Europe.

:::retenir
Sur Driing (je suis co-fondateur), le paiement passe par les outils intégrés à la plateforme. Ce qui suit te sert quand tu encaisses toi-même : réservation reçue par message, ancien voyageur, site à toi. Dans l'app, « Contrats & paiements » s'en charge avec ton compte Stripe.
:::

**Ce qu'il faut configurer :**
- Compte Stripe Verified (KYC complet)
- Politique de remboursement claire
- Acompte à la réservation (30-50% recommandé)
- Solde automatique 2-7 jours avant l'arrivée
- Caution par empreinte bancaire (Stripe Cards)

:::chiffres
1,5 % + 0,25 € | carte européenne standard (Stripe)
2,5 % + 0,25 € | carte du Royaume-Uni
:::

:::astuce
Demande un acompte à la réservation et le solde quelques jours avant l'arrivée : le voyageur s'engage tôt, et tu gardes une trace écrite des montants.
:::

:::quiz
? Quel schéma de paiement est recommandé en direct ?
* Un acompte à la réservation, le solde quelques jours avant l'arrivée
- Tout en espèces à l'arrivée
- Rien avant le départ du voyageur
= Tu sécurises la réservation sans demander tout le montant des mois à l'avance.
:::

:::quiz
? Combien coûte environ un paiement par carte européenne avec Stripe ?
* 1,5 % + 0,25 €
- 15 %
- 5 € fixes
= C'est le tarif standard des cartes européennes, bien loin d'une commission de plateforme.
:::

:::action
titre: Active l'encaissement en ligne
texte: Relie ton compte de paiement pour encaisser loyers et cautions directement depuis tes contrats.
lien: /dashboard/contrats
bouton: Ouvrir mes contrats
:::`,
        },
      ],
    },
    {
      id: 4,
      title: 'Attirer du trafic qualifié',
      duration: '45 min',
      lessons: [
        {
          id: 8,
          title: 'Référencement local : apparaître sur Google quand les voyageurs cherchent',
          duration: '15 min',
          content: `:::bref
- Le référencement local demande du temps et de la technique : ce n'est pas la priorité d'un débutant.
- Trois types de pages : la principale, les quartiers, les saisons ou événements.
- Titre, description, données structurées et vitesse font la différence.
:::

## Le référencement local pour les hébergements LCD

Le référencement local peut apporter des visiteurs gratuits et motivés, mais un site neuf met des mois à apparaître sur Google, et le travail est technique.

:::erreur
Commencer la réservation directe par un site et du référencement. Pendant des mois, personne ne le trouve. Pour démarrer, mets ton logement sur Driing (je suis co-fondateur), où les voyageurs cherchent déjà, et soigne ta fiche Google. Le référencement devient utile quand tu as ton propre site et du temps à y consacrer.
:::

### Les 3 pages indispensables

**Page principale** : "Location [type] [ville]", ex. "Location appartement Bordeaux centre"
**Pages de quartier** : "Location [ville] [quartier]", ex. "Location appartement Bordeaux Saint-Pierre"
**Pages saisonnières** : "Location [ville] [événement]", ex. "Location Bordeaux Vinexpo 2025"

:::astuce
Écris une page sur ton quartier (restaurants, plages, transports) : elle répond aux questions que les voyageurs tapent dans Google avant de réserver.
:::

### Les éléments à optimiser

- Balise H1 avec mot-clé principal
- Meta description avec avantage direct + invitation à réserver
- Données structurées Schema.org (LodgingBusiness)
- Vitesse de chargement < 2 secondes
- Version mobile impeccable

:::exemple
Une page « Location de vacances à Annecy, vue sur le lac » répond à une vraie recherche. Une page « Notre bel appartement » ne répond à aucune.
:::

:::quiz
? Quel titre de page vise le mieux un voyageur qui cherche sur Google ?
- « Accueil »
* « Location appartement Bordeaux centre »
- « Bienvenue chez nous »
= Le titre doit contenir ce que le voyageur tape : type de logement et lieu.
:::

:::quiz
? Pourquoi créer une page pour un événement local ?
* Pour capter les voyageurs qui cherchent un logement pour cet événement
- Pour remplacer ta page principale
- Pour éviter les avis
= Ces recherches sont précises et peu concurrencées, donc faciles à gagner.
:::`,
        },
        {
          id: 9,
          title: 'Google : ce qui marche encore pour tes réservations directes',
          duration: '15 min',
          content: `:::bref
- Le bloc « locations de vacances » de Google a disparu de la recherche en Europe.
- Une fiche Google est gratuite et peut t'amener du monde, mais Google peut retirer celle d'un logement loué entier.
- Dans tous les cas, soigne ta page de réservation et les liens qui y mènent.
:::

## Ce que Google peut t'apporter aujourd'hui

### Google Vacation Rentals : ne compte plus dessus

Ce bloc affichait les locations de vacances directement dans Google, sans commission. **Il a été retiré de la recherche en Europe le 8 septembre 2026.** Un voyageur qui cherche depuis la France ne le voit plus, et Google n'a pas donné de date de retour.

Si ton logiciel de gestion envoie déjà tes logements à Google, laisse la connexion active : elle peut encore servir pour des voyageurs hors d'Europe. Mais ne paie rien de plus pour ça.

> Sources : PhocusWire, Smoobu et Hostaway, septembre 2026.

### La fiche Google : utile, avec prudence

Elle est gratuite et affiche ton lien, ton téléphone, tes photos et tes avis. Google propose des catégories comme gîte, chambre d'hôtes ou appartement de vacances, et des hôtes en tirent des voyageurs.

Attention quand même : ses règles écrites excluent les maisons de vacances. La fiche d'un logement loué entier peut donc être refusée ou retirée. Mets ton vrai nom, la bonne catégorie, et garde une copie de tes avis.

La formation « Google My Business pour la LCD » te guide pas à pas.

### Dans tous les cas : ta page et ses liens

- **Ta page de réservation**, par exemple sur Driing (je suis co-fondateur) ;
- **des liens vers elle** : office de tourisme, commerces du coin, réseaux sociaux ;
- **des textes précis** : la ville, le quartier, le nombre de personnes.

:::retenir
Crée ta fiche Google proprement, sans tout miser dessus. Ta page de réservation et les liens qui y mènent restent à toi.
:::

:::quiz
? Un voyageur cherche une location depuis la France. Que voit-il de Google Vacation Rentals ?
* Rien : le bloc a été retiré de la recherche en Europe
- Un bloc gratuit tout en haut
- Seulement les logements 5 étoiles
= Le retrait date du 8 septembre 2026, sans date de retour annoncée.
:::

:::quiz
? Tu loues un appartement entier. Que penser de la fiche Google ?
- Elle est garantie à vie
- Elle ne sert à rien
* Elle peut t'amener du monde, mais Google peut la retirer
= La catégorie existe, les règles écrites disent le contraire : garde aussi ta page de réservation.
:::`,
        },
        {
          id: 10,
          title: 'Réseaux sociaux et communautés locales : générer du trafic organique',
          duration: '15 min',
          content: `:::bref
- Les réseaux sociaux construisent une audience, ils ne remplacent pas un site de réservation.
- Instagram, groupes Facebook locaux et partenariats locaux sont les trois canaux qui fonctionnent.
- Dans les groupes, sois utile avant d'être commercial.
:::

## Les canaux organiques sous-exploités

Les réseaux sociaux ne sont pas le canal principal de réservation directe, mais ils sont excellents pour construire une audience et générer du trafic de manière régulière.

### Les 3 canaux qui fonctionnent pour la LCD

**Instagram** : avant/après, coulisses, expériences voyageurs. Format Reels = portée organique maximale. Lien en bio vers ton site de réservation.

**Groupes Facebook locaux** : "Voyageurs à [ville]", "Expats [ville]", groupes d'entreprises locales. Présence utile, pas commerciale.

**Partenariats locaux** : office de tourisme, restaurants, activités locales. Un lien depuis leur site = trafic qualifié + référencement.

:::exemple
Publication dans un groupe local : « Disponible du 10 au 14 mai, T2 au centre de Bayonne, 4 personnes. Réservation directe, lien en commentaire. » Une date précise et un lien : la personne sait quoi faire.
:::

:::erreur
Copier le même message dans vingt groupes le même jour. Les administrateurs suppriment, et tu risques d'être exclu.
:::

:::astuce
Le lien que tu partages doit mener à une page où l'on peut réserver tout de suite. Sans site à toi, ta page Driing (je suis co-fondateur) fait ce travail.
:::

:::quiz
? Comment se comporter dans un groupe Facebook local ?
- Contacter chaque membre en privé
* Apporter de l'aide et des conseils, avec un lien quand c'est pertinent
- Publier ton annonce tous les jours
= Une présence utile crée la confiance ; la publicité répétée fait exclure.
:::

:::quiz
? Quel est l'intérêt d'un partenariat avec l'office de tourisme ou un restaurant ?
* Un lien depuis leur site apporte du trafic qualifié et aide ton référencement
- Il remplace les avis
- Il baisse tes impôts
= Un lien local de confiance envoie des visiteurs intéressés et renforce ta visibilité.
:::

:::action
titre: Publie dans un groupe Facebook de voyageurs
texte: Choisis un groupe adapté à ta ville et utilise un message prêt à publier.
lien: /dashboard/visibilite/facebook
bouton: Voir les groupes
:::`,
        },
      ],
    },
    {
      id: 5,
      title: 'Convertir les visiteurs en réservations',
      duration: '45 min',
      lessons: [
        {
          id: 11,
          title: 'Les freins à la réservation directe et comment les lever',
          duration: '20 min',
          content: `:::bref
- Cinq freins reviennent : confiance, sécurité du paiement, garantie, prix, simplicité.
- Chaque frein se lève par un élément visible sur ta page.
- Avis, identité claire et politique d'annulation explicite rassurent le plus.
:::

## Pourquoi les visiteurs ne réservent pas en direct

Même avec un beau site et un bon prix, certains visiteurs n'osent pas réserver en direct. Comprendre leurs freins permet de les lever avant qu'ils quittent la page.

### Les 5 freins les plus courants

**1. La confiance**, "Je ne connais pas ce site." → Afficher les avis Airbnb/Google sur ta page, ton identité complète, tes coordonnées.

**2. La sécurité du paiement**, "Est-ce que mon paiement est protégé ?" → Logo Stripe/PayPal visible, mentions légales claires, politique d'annulation explicite.

**3. La garantie**, "Qu'est-ce qui se passe si le logement ne correspond pas ?" → Politique de remboursement claire, photos honnêtes.

**4. La comparaison de prix**, "Est-ce vraiment moins cher ?" → Afficher explicitement la différence avec Airbnb (+frais de service).

**5. L'habitude**, "Je réserve toujours sur Airbnb." → Offre exclusive direct + avantages concrets pour briser l'habitude.

:::exemple
Le frein le plus fréquent : « Est-ce que je peux faire confiance ? » Sur une plateforme comme Driing, le cadre (paiement sécurisé, avis, conditions) rassure déjà. Sur un site à toi, il faut tout prouver : mentions légales, avis vérifiables, paiement sécurisé, numéro joignable.
:::

:::astuce
Mets une photo de toi et un prénom sur ta page. Réserver chez une personne identifiée rassure plus qu'un site sans visage.
:::

:::quiz
? Un visiteur hésite car il « ne connaît pas ce site ». Que faire ?
- Baisser ton prix de moitié
- Retirer les photos
* Afficher tes avis, ton identité et tes coordonnées
= C'est un frein de confiance : il se lève par des preuves, pas par une remise.
:::

:::quiz
? Qu'est-ce qui rassure sur la sécurité du paiement ?
- Aucune information sur le paiement
* Un prestataire connu et une politique de remboursement claire
- Un paiement par virement à un inconnu
= Le visiteur veut savoir que son argent est protégé et récupérable si besoin.
:::`,
        },
        {
          id: 12,
          title: 'Relances, offres et séquences email pour convertir les indécis',
          duration: '25 min',
          content: `:::bref
- Un visiteur qui n'a pas réservé n'est pas perdu.
- Une séquence de trois e-mails sur dix jours peut convertir une partie des indécis.
- Rappel, réponse aux questions, puis dernière chance avec date limite.
:::

## La séquence email de conversion directe

Un visiteur qui n'a pas réservé n'est pas perdu. Une séquence d'e-mails bien conçue peut convertir une partie des voyageurs indécis.

### La séquence en 3 emails

**Email 1, J+1** : "Vous avez visité notre hébergement"
- Rappel du logement + photos
- Offre directe exclusive (-10% code promo)
- Lien de réservation direct

**Email 2, J+4** : "Quelques questions ?"
- Invitation à poser des questions
- Mise en avant de la disponibilité limitée
- Témoignages de voyageurs précédents

**Email 3, J+10** : "Dernière chance"
- Expiration de l'offre dans 48h
- Social proof (X réservations cette semaine)
- Une invitation claire à réserver

:::erreur
Envoyer des offres à des personnes qui ne te l'ont pas permis. En France, la prospection par e-mail d'un particulier demande son accord préalable ; seuls tes anciens clients peuvent recevoir des offres proches de ce qu'ils ont acheté, avec un lien de désinscription dans chaque message.
Source : CNIL, « Communications par voie électronique aux prospects et clients ».
:::

:::astuce
Un seul objectif par e-mail : un lien, un bouton. Un e-mail qui propose trois choses n'en fait faire aucune.
:::

:::quiz
? Quel est le rôle du deuxième e-mail de la séquence ?
- Annoncer une hausse de prix
- Demander un avis
* Inviter à poser des questions et lever les doutes
= Après le rappel, on traite les hésitations avant la dernière relance.
:::

:::quiz
? Quelle règle respecter pour envoyer ces e-mails ?
- Écrire à toutes les adresses trouvées
- Envoyer un e-mail par jour
* Avoir l'accord du visiteur pour le contacter
= Le RGPD impose un consentement pour la prospection par e-mail.
:::

:::action
titre: Prépare tes messages de relance
texte: Pars des modèles de messages pour écrire tes trois relances.
lien: /dashboard/gabarits
bouton: Ouvrir les modèles
:::`,
        },
      ],
    },
    {
      id: 6,
      title: 'Fidéliser et automatiser',
      duration: '45 min',
      lessons: [
        {
          id: 13,
          title: 'Construire une base de voyageurs fidèles avec l\'email marketing',
          duration: '20 min',
          content: `:::bref
- Une liste d'anciens voyageurs vaut plus qu'une grande audience sur les réseaux.
- Collecte les adresses avec consentement : QR code, e-mail après le séjour, outil de gestion.
- Une lettre mensuelle simple suffit : disponibilités, offre réservée, nouveautés locales.
:::

## Ta liste email : ton actif le plus précieux

Une liste email de 500 voyageurs satisfaits vaut plus que 5 000 abonnés Instagram. Ces personnes te connaissent, ont séjourné chez toi, et sont prêtes à revenir.

### Construire ta liste dès le premier séjour

**Pendant le séjour** : QR code dans le logement vers une page d'inscription ("Recevez nos offres exclusives et disponibilités en avant-première").

**Après le check-out** : email de suivi avec invitation à s'inscrire.

**Via le channel manager** : certains outils (Lodgify, Hostaway) collectent automatiquement les emails avec consentement.

:::exemple
À la fin du séjour : « Voulez-vous recevoir nos disponibilités en avant-première, une fois par mois au plus ? Oui / Non. » La personne choisit, et tu gardes la preuve de son accord.
:::

### La newsletter mensuelle idéale

- Disponibilités du mois suivant en avant-première
- Offre exclusive abonnés (-5% code unique)
- Un conseil ou recommandation locale
- Rappel de ton programme de parrainage

:::astuce
Une lettre par mois suffit : une photo de saison, les dates libres, une adresse du coin. Plus souvent, on se désinscrit ; moins souvent, on t'oublie.
:::

:::quiz
? Pourquoi une liste d'anciens voyageurs est-elle si précieuse ?
* Ils te connaissent déjà et sont prêts à revenir
- Elle est gratuite à vendre
- Elle remplace ton assurance
= Un voyageur satisfait réserve plus facilement en direct qu'un inconnu.
:::

:::quiz
? Quand proposer l'inscription à ta liste ?
* Pendant ou juste après le séjour, avec son accord
- Avant la première réservation, sans le dire
- Jamais, il faut acheter des listes
= Le moment où le voyageur est satisfait est le meilleur, et le consentement est obligatoire.
:::`,
        },
        {
          id: 14,
          title: 'Automatiser les rappels, offres de retour et programmes de parrainage',
          duration: '25 min',
          content: `:::bref
- Quatre automatisations : bienvenue, retour à 30 jours, rappel anniversaire, parrainage.
- Une fois en place, elles travaillent sans intervention.
- Le parrainage coûte moins cher qu'une commission et récompense tes meilleurs voyageurs.
:::

## L'automatisation : travailler moins pour vendre plus

Une fois en place, un système d'automatisation travaille pour toi 24h/24 sans intervention manuelle.

### Les 4 automatisations indispensables

**1. Email de bienvenue post-réservation**
Déclenché à la réservation : confirmation + infos pratiques + anticipation du séjour.

**2. Email de retour (J+30 post-séjour)**
"Vous nous avez manqué, voici une offre exclusive pour votre prochain séjour."

**3. Rappel anniversaire**
"Il y a un an, vous séjourniez chez nous, célébrons ça !"

**4. Programme de parrainage**
Email automatique J+7 post-séjour : "Recommandez-nous à un ami et recevez 50€ de réduction sur votre prochain séjour."

:::exemple
Un an après le séjour, envoi automatique : « Il y a un an, vous étiez chez nous pour les vacances de printemps. Les mêmes dates sont libres cette année, avec le même accueil. » Le voyageur se souvient d'un bon moment.
:::

### Les outils recommandés

- **Mailchimp** (gratuit jusqu'à 500 contacts) : simple, efficace, intégrations faciles
- **Brevo (ex-Sendinblue)** : meilleure délivrabilité, prix compétitif
- **ActiveCampaign** : automatisations avancées pour les hôtes multi-logements

:::retenir
Automatiser, c'est écrire une fois de bons messages et les laisser partir au bon moment. Relis-les deux fois par an pour qu'ils restent justes.
:::

:::quiz
? Quand envoyer l'e-mail « offre de retour » ?
- Le jour de l'arrivée
- Un an avant le séjour
* Environ 30 jours après le séjour
= Assez tôt pour que le souvenir soit vif, assez tard pour ne pas paraître insistant.
:::

:::quiz
? Pourquoi un programme de parrainage est-il rentable ?
- Il est obligatoire
- Il supprime les frais de ménage
* La récompense coûte moins qu'une commission de plateforme
= Une réduction offerte à un ancien voyageur reste inférieure à 15 à 18 % de commission.
:::

:::action
titre: Programme tes messages automatiques
texte: Choisis les modèles de bienvenue et de retour à envoyer à tes voyageurs.
lien: /dashboard/gabarits
bouton: Ouvrir les modèles
:::`,
        },
      ],
    },
  ],
}
