# Écrire le guide YouTube de la semaine

Lu par la tâche hebdomadaire « Guide YouTube de la semaine ». Elle écrit **un seul**
guide, puis s'arrête : la voix, le montage et l'envoi se font tout seuls ensuite
(`.github/workflows/youtube-guides.yml`, chaque matin).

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
- `ton` : `pose` pour l'argent et les règles, `enjoue` sinon.
- `publication` : la date du programme à 18 h, heure de Paris, en ISO avec `Z`
  (17:00Z en hiver, 16:00Z en été).
- `miniature` : `geant` (5 caractères au plus, une phrase, un mot en `*jaune*`) ou
  `mains` (trois mots). Changer de `fond` à chaque vidéo : une chambre ou un salon
  sombre de `/img/blog/`. Jamais de billet déchiré, d'aplat, de 3D ni de logo Airbnb.
- `<slug>.description.txt` : résumé en 2 phrases, lien suivi
  `https://guidhote.fr/<page>?utm_source=youtube&utm_medium=video&utm_campaign=<slug>`
  (vérifier que la page existe dans le dépôt), `Chapitres` puis `{{CHAPITRES}}`,
  hypothèses, `Sources`, « La voix est la mienne, reproduite par synthèse vocale. »,
  la question, 3 mots-dièse.

## 4. Contrôler
```
node --input-type=module -e "import{controleVideo}from'./scripts/youtube/spec.mjs';import fs from'fs';const s=process.argv[1];console.log(controleVideo(JSON.parse(fs.readFileSync('data/youtube/videos/'+s+'.json')),fs.readFileSync('data/youtube/videos/'+s+'.description.txt','utf8')))" <slug>
```
La liste doit être vide. Puis rendre la miniature
(`node scripts/youtube/miniature/rendu.cjs data/youtube/videos/<slug>.json /tmp/m.jpg`)
et la regarder : lisible en tout petit, tête qui ne cache pas une lettre utile.

## 5. Livrer
Mettre le `titre` à jour dans `programme.json` (garder l'état `a_ecrire`, le workflow le
change). Ne toucher **que** `data/youtube/`, sinon la fusion automatique ne se fait pas.
Commit, push sur une branche `claude/youtube-<slug>`, pas de pull request. Résumé à
Jason en 3 lignes : sujet, date, les chiffres cités et leurs sources.
