# Écrire le guide YouTube de la semaine

Lu par la tâche hebdomadaire « Guide YouTube de la semaine ». Elle écrit **un seul**
guide, puis s'arrête : la voix, le montage et l'envoi se font tout seuls ensuite
(`.github/workflows/youtube-guides.yml`, chaque matin).

## 0. Apprendre des vidéos déjà sorties
Lire le tableau « YouTube » de `data/social/mesures.md` (vues, j'aime, commentaires,
visites du site) et compléter « Ce qu'on a appris » en 2 lignes au plus par vidéo de
plus de 7 jours : sujet, titre, vues, visites, et ce qu'on change cette fois. Une vidéo
qui dépasse nettement les autres : proposer un sujet voisin dans le programme. Une
vidéo peu vue : essayer un autre genre de titre ou de miniature, pas les deux à la fois.
Moins de 5 vidéos sorties : noter, ne pas conclure. La durée regardée n'est visible que
dans YouTube Studio : la demander à Jason une fois par mois, elle dit où les gens partent.

### Ce qu'on a appris
- Voix : Jason préfère nettement le ton enjoué (22/12/2026).

## 1. Choisir
Dans `data/youtube/programme.json` : la première vidéo `a_ecrire` qui a une `date`,
et dont le fichier `data/youtube/videos/<slug>.json` n'existe pas encore. Rien à
écrire : s'arrêter et le dire. S'il reste moins de 3 sujets `a_ecrire`, en ajouter
3 (question que les hôtes tapent vraiment, jeudi suivant libre, ton).

## 2. Vérifier les faits
- Lire l'article du blog sur le sujet et les notes de `docs/claude/` (surtout
  `espace-hote.md` et `formations.md`), puis vérifier par recherche web, à la date
  du jour. Le blog peut être périmé (cas du numéro d'enregistrement).
- Chaque chiffre a une source officielle, montrée à l'écran (`source`). Recalculer
  chaque exemple avec un petit script. Un exemple est annoncé comme un exemple.
- Un doute sur une règle : ne pas la citer. Sujet entier incertain : passer au suivant
  et mettre celui-ci en `attente` avec une `note`.

## 3. Écrire
Modèle à suivre : `data/youtube/videos/100-euros-airbnb.json` et son
`.description.txt`. Types de scène : `scripts/youtube/templates.mjs`.
- 450 à 900 mots dits, 8 à 12 scènes. **La réponse dans les 10 premières secondes.**
- Phrases courtes (150 caractères au plus), dites à voix haute, ton vivant : questions,
  exclamations, « tu ». Jamais « nous ». Pas de tiret cadratin ni d'emoji.
- Nombres en lettres dans `dit`, sauf les pourcentages à virgule (« 18,6 pour cent »).
  « dit || écrit » sert à afficher autre chose dans les sous-titres.
- Pas de formule vide (« dans cette vidéo, nous allons voir ») ni de superlatif sans
  source. Ne pas tout construire sur la barre d'argent (`barre`) : seulement si on
  suit une somme.
- Réservation directe : Driing en premier, avec « je suis co-fondateur ».
- La dernière scène (`fin`) pose une question précise à laquelle on a envie de répondre.
- `titre` : 70 caractères au plus, la question du spectateur. Il complète la miniature,
  il ne la répète pas.
- `ton` : `enjoue` pour toutes les vidéos longues, argent et règles compris (Jason, 22/12/2026).
- `musique` : `comptoir`, `terrasse`, `horizon` ou `minuit` (posées, sous la voix), jamais celle de la
  vidéo précédente.
- `publication` : la date du programme à 18 h, heure de Paris, en ISO avec `Z`
  (17:00Z en hiver, 16:00Z en été).
- `miniature` : une scène qui raconte, jamais un mot abstrait seul (« TAXE », refusé par Jason
  le 29/12/2026). `duel` (un montant de 3 caractères au plus et deux mains qui se le
  disputent), `mains` (trois mots) ou `geant` (un chiffre, une phrase, un mot en `*jaune*`).
  Ne pas reprendre le même modèle deux semaines de suite. La main ne touche pas le visage. Changer de `fond` à chaque vidéo : une chambre ou un salon
  sombre de `/img/blog/`. Jamais de billet déchiré, d'aplat, de 3D ni de logo Airbnb.
- `<slug>.description.txt` : résumé en 2 phrases, lien suivi
  `https://guidhote.fr/<page>?utm_source=youtube&utm_medium=video&utm_campaign=<slug>`
  (vérifier que la page existe dans le dépôt), `Chapitres` puis `{{CHAPITRES}}`,
  hypothèses, `Sources`, « La voix est la mienne, reproduite par synthèse vocale. »,
  la question, 3 mots-dièse.

### La fiche « Comprendre » (obligatoire)
`data/youtube/fiches/<slug>.json`, modèle `100-euros-airbnb.json` : elle apprend le
sujet à Jason, pas YouTube. Il n'est ni comptable ni juriste. **Un point par idée de la
vidéo**, sans en sauter : `simple` (l'explication en mots de tous les jours, le pourquoi
de la règle), `exemple` (le calcul ou un cas concret), `attention` (limite, piège, ce qui
n'est pas sûr), `sources` (nom et adresse, officielles de préférence ; liste vide
seulement pour un calcul). Plus `essentiel` (2 ou 3 phrases), `calcul` (facultatif,
étapes et montants), `mots` (chaque sigle ou mot technique) et `questions` (ce qu'un
spectateur peut demander en commentaire, avec la réponse). Les chiffres sont les mêmes
que dans la vidéo. Sans fiche valable, la vidéo n'est pas fabriquée.

### Le partage (obligatoire)
Champ `partage` de `videos/<slug>.json`, écrit en même temps que le guide. Le lendemain
de la sortie, `scripts/youtube/partage.mjs` pose la vidéo sur le site, programme un post
Facebook et un carrousel LinkedIn. Sans partage valable, la vidéo n'est pas fabriquée.
Modèle : `partage` de `videos/100-euros-airbnb.json`.
- `pages` : 1 ou 2 pages du site qui traitent **exactement** le sujet, la plus utile en
  premier (les réseaux y renvoient). Simulateur : `modele: "section"`, `avant` =
  `<section class="sec" id="explication">`. Article de blog : `modele: "article"`,
  `apres` = un début de paragraphe (`<p class="art-p">`) copié tel quel du HTML, présent
  une seule fois. Lire la page : si elle contredit la vidéo, le dire dans le compte rendu.
- `site` : `accroche` (courte, un passage en `*italique*`), `resume` (2 phrases, au « je »),
  2 à 4 `points`, `note` (les hypothèses de l'exemple).
- `facebook` : 300 à 900 caractères, comme on raconte à un ami : l'accroche, le résultat
  ou la réponse, le détail qui surprend, une question. Sans lien ni « en commentaire »
  (ajoutés tout seuls).
- `linkedin` : `theme`, 5 à 7 `slides`, `legende` (600 à 1 500 caractères, plus posée,
  dit qu'il y a une vidéo), 2 ou 3 `hashtags`, `sources` officielles. Mêmes règles que
  « LinkedIn » dans `data/social/CONSIGNES.md`. Ne pas reprendre le texte de Facebook.
- Mêmes chiffres que dans la vidéo. Réservation directe : ne jamais inviter à sortir d'Airbnb
  un voyageur trouvé sur Airbnb.

## 4. Contrôler
```
node --input-type=module -e "import{controleVideo,controleFiche}from'./scripts/youtube/spec.mjs';import{controlePartage}from'./scripts/youtube/partage.mjs';import fs from'fs';const s=process.argv[1],j=d=>JSON.parse(fs.readFileSync('data/youtube/'+d+'/'+s+'.json'));console.log(controleVideo(j('videos'),fs.readFileSync('data/youtube/videos/'+s+'.description.txt','utf8')),controleFiche(j('fiches'),s),controlePartage(j('videos')))" <slug>
```
Les trois listes doivent être vides. Puis rendre la miniature
(`node scripts/youtube/miniature/rendu.cjs data/youtube/videos/<slug>.json /tmp/m.jpg`)
et la regarder : lisible en tout petit, tête qui ne cache pas une lettre utile.

## 5. Livrer
Mettre le `titre` à jour dans `programme.json` (garder l'état `a_ecrire`, le workflow le
change). Ne toucher **que** `data/youtube/`, sinon la fusion automatique ne se fait pas.
Commit, puis push sur la branche de la session (n'importe quel nom en `claude/…`), pas de
pull request. **Vérifier que c'est arrivé** : attendre une minute, `git fetch origin main`,
et `git ls-tree origin/main data/youtube/videos/` doit montrer le fichier (le 28/12/2026,
le guide avait été écrit mais jamais poussé). Sinon, le dire en première ligne. Résumé à
Jason en 3 lignes : sujet, date, les chiffres cités et leurs sources.
