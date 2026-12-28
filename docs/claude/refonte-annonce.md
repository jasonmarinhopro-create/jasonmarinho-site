# Refonte d'annonce (offre payante, une seule fois)

Partie de la documentation interne (index : CLAUDE.md à la racine). Ouvert le 28/12/2026. **État : étude et maquettes, rien en ligne, rien de validé par Jason.** Le calcul de marge et de temps est resté dans la conversation (dépôt public).

## Demande de Jason (28/12/2026)
Vendre la refonte complète d'une annonce, un seul paiement, sans gestion derrière. Base : 39,98 € pour les 10 premiers, puis 59,98 € ; 49,98 € au plus au lancement. Compteur de places vrai (commandes payées). L'IA prépare, Jason relit et ajoute son avis. Exemple visible sur la page. Premier endroit de vente : juste après la note de `/services/analyse-annonce-airbnb`. Aucune promesse de réservations.

## Deuxième tour (28/12/2026) : prix, suivi, page de vente
**Demande de Jason** : garder « Ton annonce Airbnb refaite de A à Z » ; titre d'exemple plus fort ; de vrais conseils visibles sur la page ; prix ouverts (19, 29,98 ou 49,98 €) ; dire s'il faut un abonnement de suivi, sachant que les abonnements « saoulent » les gens. Cela remplace les prix du premier tour.

**Recommandé, à valider** : 29,98 € pour les 10 premiers, puis 49,98 €. **Pas d'abonnement.** Un point à 30 jours est compris : Jason relit l'annonce en ligne et écrit ce qu'il ajusterait. Plus tard, si d'anciens clients le demandent, une mise à jour payée à l'unité.

**Marché** (résumés de recherche du 28/12/2026, sauf Noctelys lu à la source ; prix à revérifier avant de les citer en public) :
- Rapport automatique, un paiement : ScanStay 4,99 €, Sejorya 12 €, LouePlus 19 €, BnBoost 24,99 €, AuditHôte 29 € (nouvel audit gratuit à 30 jours).
- Travail humain : rédacteur ComeUp dès 20 € (5,0 sur 248 avis, options en plus), Noctelys 59 € (bilan à 30 jours, suivi 29 € par mois), Tourisme Digital 97 € l'audit et 249 € avec réécriture, Olympe 190 €, StayScore 200 €, Smartstay dès 480 €, Agence BnB 500 € HT.
- Airbnb propose ses propres outils IA de création d'annonce : l'IA seule se vend peu cher, la valeur est la relecture de Jason.
- Volumes de recherche Google non mesurés (plus d'unités Semrush).

**Page de vente** : la section avant / après donne quatre conseils avec leur raison (titre, première phrase, couverture, légendes), la note passe au second plan. Titre d'exemple : « T2 calme à 8 min à pied du Capitole, pour deux » (46 caractères ; la phrase dictée par Jason en fait 68, au-dessus des 50 permis, elle ouvre donc la description).

## Proposé, en attente de son accord
- **Airbnb seulement au lancement.** Booking plus tard (voir plus bas).
- **Le client garde la main** : il reçoit tout prêt à copier. Pas d'accès co-hôte au lancement (l'accès qui permet de modifier l'annonce ouvre aussi le reste : calendrier, messages).
- **Pas de prix par nuit** dans l'offre : aucune donnée fiable et gratuite pour le faire bien.
- **Remboursement total pendant 14 jours**, même après livraison, plus remboursement si le délai de 5 jours ouvrés est dépassé. Plus simple que le calcul au prorata prévu par la loi.
- **Bonne note = pas de vente** : à partir de 85 sur 100, le bloc dit que la refonte apporterait peu.
- **Circuit sans API** : la commande arrive dans l'admin ; Jason demande à Claude « prépare la commande n° 7 » ; Claude lit la commande par le connecteur Supabase et y range un brouillon ; Jason relit dans l'admin, coche, écrit son mot, envoie. Le gabarit du rapport est fixe : l'IA remplit des cases, elle ne dessine rien.
- Table des commandes à part, sans nom ni e-mail dans ce que Claude lit. Photos supprimées 90 jours après la livraison. Jamais de donnée de client dans le dépôt, qui est public.
- Le mot de Jason est obligatoire et n'est jamais rempli par l'IA. L'envoi reste bloqué tant que tout n'est pas coché.

## Faits vérifiés le 28/12/2026
**Lus à la source**
- Airbnb interdit de donner ses identifiants à un tiers, et interdit robots et lecture automatique (Conditions de service, airbnb.fr/help/article/2908). Pour une commande **payée**, les photos et les textes viennent donc du client, pas de notre lecture automatique.
- Un co-hôte peut écrire titres et descriptions et publier des photos (airbnb.fr/help/article/1534).
- Le service entièrement exécuté avant 14 jours, commencé avec l'accord du client, n'ouvre plus droit à rétractation ; un vendeur qui n'informe pas voit le délai allongé de 12 mois (service-public.gouv.fr, F10485).
- Médiateur de la consommation : 3 000 € d'amende pour un entrepreneur individuel sans dispositif (entreprendre.service-public.gouv.fr, F33338).
- Détecteur de fumée obligatoire dans chaque logement (service-public.gouv.fr, F19950).
- Noctelys, 59 € : contenu très complet, mise en ligne possible par accès co-hôte (noctelys.com/offres).

**Vus dans des résultats de recherche seulement (sites bloqués depuis la session), à relire avant de coder**
- AuditHôte, 29 € : rapport automatique en 10 minutes, remboursé sous 7 jours, **montre déjà un exemple de rapport fictif**. Ne jamais écrire que les concurrents ne montrent rien.
- Bouton de rétractation en ligne obligatoire depuis le 19/06/2026 (« renoncer au contrat ici ») : economie.gouv.fr, CCI Paris. Texte exact à lire sur Légifrance (L221-21, D221-5).
- Service commencé avant 14 jours : demande expresse à recueillir, sinon rien n'est dû en cas de rétractation (L221-25).
- Booking : un compte par personne recommandé, créé par l'administrateur (partner.booking.com). La description serait générée par Booking à partir des informations saisies (documentation de Rentals United et de Hospitable).
- Stripe : 1,5 % + 0,25 € par carte européenne standard. API Claude : 4 $ et 20 $ par million de jetons (Opus 5.6), 2 $ et 10 $ (Sonnet 5.6).
- Règlement européen sur l'IA, article 50 : en vigueur depuis le 02/08/2026. Portée sur nos textes non tranchée ; la mention « préparé par l'IA, relu par moi » est affichée dans tous les cas.

## À régler avant la première vente
- `cgvu.html` ne cite aucun médiateur de la consommation et ne prévoit la rétractation que par e-mail. Le sujet concerne **aussi les abonnements hôtes actuels** (rien modifié, à trancher avec Jason).
- Article « Refonte d'annonce » à ajouter aux conditions, case de demande expresse au paiement, bouton de rétractation sur la page de commande.
- Compte Claude : réglage d'entraînement sur les conversations à couper avant de traiter des photos de clients.

## Maquettes
Sources : `docs/maquettes/refonte-annonce/` (`node construire.cjs <dossier>`, puis pages 1 à 6 du PDF en `p-N.png` avec `pdftoppm -r 96`). Annonce fictive : celle du bouton « Voir un exemple » de la page d'analyse. **Les notes sont calculées par `analyse-annonce-regles.js`**, jamais écrites à la main : 40 avant, 77 une fois les textes en ligne, 90 après nouvelles photos et détecteur de fumée. Les avis ne bougent pas.
Piège revu : ne pas nommer une classe `.ph` (police d'icônes).

## Où proposer l'offre
1. Page d'analyse, après la note. 2. Encadré `ANALYSE` déjà posé dans 16 articles et 5 pages de formation. 3. Grille de `/services` et menu Services. 4. App : fiche du logement et « Trouver des voyageurs ». 5. Lettre Le Check-in, une fois, avec un vrai avant / après. 6. Plus tard : pages photographe, sans toucher aux pages de ville en cours.
