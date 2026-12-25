# Préparer la nouveauté du mois (formations)

Lu par la tâche mensuelle « Nouveauté Formations du mois » (le 4 de chaque mois).
Décision de Jason du 25/12/2026 : **un rendez-vous par mois**, court, et **rien ne sort
sans sa relecture**. Elle prépare UNE nouveauté, la montre à Jason, puis attend.

## Règle absolue
Avant l'accord clair de Jason dans la conversation : rien sur `main`, rien en base, aucun
workflow lancé, aucune annonce. Seulement une branche `claude/formation-<slug>`.
Jamais d'e-mail.

## 1. Choisir
1. Lire `data/formations/programme.json` : la ligne `a_ecrire` du mois en cours, sinon la
   plus ancienne encore `a_ecrire`.
2. Une branche `claude/formation-*` ou une ligne `a_relire` attend déjà : ne rien écrire de
   nouveau, le rappeler à Jason en deux phrases et s'arrêter.
3. Moins de 3 sujets restants : en proposer 3 dans le compte rendu (table `suggestions`,
   questions posées sous les leçons, saison), en vérifiant qu'aucune formation ne les
   traite déjà. Les ajouter au programme avec l'accord de Jason.

## 2. Mesurer (une seule lecture en base, en nombres, hors comptes admin)
Pour les nouveautés déjà en ligne : membres qui ont commencé, membres qui ont fini, leçon où
ils s'arrêtent. Trois lignes au plus dans le compte rendu. Repère du 25/12/2026 : 73 membres,
19 ont commencé une formation, 2 actifs sur 30 jours. Après trois nouveautés, dire
franchement s'il faut garder ce rythme, l'augmenter ou plutôt faire revenir les membres.

## 3. Écrire
Lire d'abord `docs/claude/formations.md` (« La bibliothèque » et « Écrire une leçon ») et la
check-list « Nouvelle formation » de `docs/claude/conventions.md`. Prendre
`mettre-le-bon-prix-lcd` pour modèle de contenu. En plus :
- **Atelier** : 4 à 6 leçons de 3 à 8 minutes, 45 minutes au plus. À chaque leçon, l'hôte
  règle une chose pour de vrai, dans l'app quand la fonction existe (vérifier dans le code).
- **Formation** : 5 ou 6 leçons, une heure au plus.
- **Mise à jour** : pas de nouvelle formation. Relire chaque leçon, vérifier chaque règle à
  la date du jour, corriger. Ne jamais changer l'identifiant d'une leçon.
- Mots simples, phrases courtes, une idée par écran. Pas de jargon (« friction »,
  « levier », « conversion »). Jason : « il faut vraiment que ce soit simple, clair ».
- Chaque chiffre et chaque règle : recherche web du jour, source citée dans la leçon. Un
  doute : ne pas l'écrire. Un exemple est annoncé comme un exemple, et recalculé par script.
- Airbnb interdit de demander un avis sur un autre site, de proposer de réserver en direct et
  de démarcher des hôtes par sa messagerie : ne jamais le conseiller.
- Le livre en papier découpé (`couvertures.ts`) et les six marque-pages (`marque-pages.ts`) :
  scènes en formes simples, regardées en image avant de les montrer. Pas d'icône décorative.
- Préparer aussi la page du site, la migration et l'annonce (`CHANGELOG`), datées du jour
  prévu de sortie : le lundi qui suit d'au moins une semaine.

## 4. Vérifier
Dans `jason-app/` : `npx tsc --noEmit -p .`, `npx vitest run`, `npx next lint --quiet`.
Regarder la fiche et chaque leçon sur une page d'aperçu locale (jamais commitée) en 1280 et
390 px, clair et sombre ; sur téléphone, faire défiler avec un vrai glissé du doigt.

## 5. Faire relire
1. Commit et push sur la branche `claude/formation-<slug>` (pas de pull request), ligne du
   programme passée à `a_relire`.
2. Une page de relecture privée (artefact ; sinon un fichier HTML envoyé dans la
   conversation) : le livre, les marque-pages, puis TOUT le texte des leçons avec questions et
   sources, comme un membre le lira.
3. Message à Jason, court, en français simple, au tutoiement, sans tiret cadratin ni emoji :
   le sujet, ce que l'hôte saura faire, le lien de relecture, les chiffres à vérifier de près,
   la date de sortie prévue. Finir par une seule question : « Je la mets en ligne ? »

## 6. Après son accord seulement
Corriger ce qu'il demande, puis : mettre la branche à jour sur `main`, relancer les
vérifications, passer la ligne à `en_ligne` (avec `date`), pousser sur `main`, attendre la
migration, lancer « Publier le contenu des formations » pour ce slug seul (`apply=false`,
puis `apply=true`), vérifier la page du site et l'app, confirmer à Jason. L'annonce passe par
la cloche de l'app ; la lettre du mois reprend d'elle-même les nouveautés, sans envoi de plus.
