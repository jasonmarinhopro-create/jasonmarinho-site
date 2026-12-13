# Guidhôte et départ de Vercel : rapport de l'étape A (analyse)

13/12/2026. Analyse seule : rien n'a été modifié, ni dans le code, ni sur GitHub, ni chez Vercel, Supabase, Stripe, Resend ou Brevo. Toutes les lectures ont été faites en lecture seule.

---

## 0. Les 9 points à lire en premier

1. **Le fichier `methode-migration-vps.md` n'est pas arrivé.** Seuls les 5 SVG ont été joints. Je ne peux donc pas « appliquer exactement » ta méthode. Je connais la méthode classique (image Docker construite par GitHub Actions, Caddy, deux workflows, retour arrière), mais il faut me renvoyer le fichier avant l'étape B.

2. **Les DNS de jasonmarinho.com sont hébergés chez Vercel** (serveurs `ns1/ns2.vercel-dns.com`). Ils portent aussi : la boîte mail `contact@` (Hostinger), les signatures d'envoi Resend et Brevo, la vérification Google Search Console. **Résilier Vercel sans déplacer ces DNS avant couperait tes e-mails et les redirections.** Vercel indique que le domaine n'a pas été acheté chez eux : il faut savoir où il est enregistré (question 1). Je propose de déplacer la zone DNS dès l'étape B, à l'identique, sans rien changer d'autre.

3. **Affilae : tu es éditeur (affilié), pas annonceur.** Le code le montre clairement : tes pages contiennent des liens *sortants* vers Qonto, Shine, Tiime, LegalPlace, JD2M, Indy, Keobiz, Sport Découverte, Orange Travel… avec ton numéro d'affilié (`ae=244`, `af=3386`, `lb.affilae.com/r/?p=…`). Conséquences :
   - il n'y a **aucun script de suivi Affilae ni tag de conversion** sur tes pages, et **aucun affilié n'envoie de trafic vers jasonmarinho.com** : ces points de ta liste ne s'appliquent pas (sauf si tu as aussi un compte annonceur Affilae que je ne vois pas : question 2) ;
   - la commission est portée par le lien lui-même (ton numéro d'affilié), pas par ton domaine. Changer de domaine ne casse donc pas les liens ;
   - ce qu'il faut faire : **déclarer guidhote.fr dans ton profil éditeur Affilae** (tes « supports »), car les annonceurs ont validé ton partenariat sur la base de jasonmarinho.com, et le dire aux annonceurs ;
   - **je n'ai pas pu lire la documentation officielle d'Affilae** : leurs sites sont bloqués par le réseau de ma session. Je ne veux rien affirmer sans source. Je peux la lire si tu autorises le domaine `affilae.com` (question 3), sinon il faudra le demander au support Affilae.
   - Ton **propre système de parrainage** (pros qui parrainent des pros, `app.jasonmarinho.com/parrainage/<code>`) dépend lui du domaine : les liens déjà envoyés devront rediriger page par page avec leurs paramètres. C'est prévu (point 5 plus bas).

4. **Les e-mails de l'app ne passent pas par Brevo mais par Resend** (inscription, mot de passe oublié, demandes, contrats, notifications : expéditeurs `noreply@` et `notifications@jasonmarinho.com`). Brevo ne sert qu'à la newsletter « Le Check-in ». Les deux doivent passer sur guidhote.fr. La prospection, elle, part de ta boîte Hostinger en SMTP.

5. **Chaque membre devra se reconnecter une fois.** La session est un cookie lié à `app.jasonmarinho.com` ; un navigateur ne le donne jamais à un autre domaine. Même chose pour les notifications sur téléphone (à réactiver) et l'app ajoutée à l'écran d'accueil (à réinstaller). C'est inévitable avec un changement de domaine ; on le dit dans l'e-mail aux membres. Les comptes, mots de passe, connexions Google et abonnements ne changent pas.

6. **Pendant les essais, le serveur de test utilisera la vraie base Supabase et le vrai Stripe** (il n'y a pas de base de test). Donc sur le serveur de test : tâches automatiques coupées (sinon e-mails, relances, publications Facebook et prospection en double), et aucun webhook branché dessus. Tester la connexion ou la navigation est sans risque ; tester un paiement se fera en mode test Stripe.

7. **Les webhooks ne suivent pas les redirections.** Stripe (2 points d'arrivée), Resend et Meta envoient tous vers `app.jasonmarinho.com/...`. Une 301 les ferait échouer. Pendant la bascule, `app.jasonmarinho.com/api/...` continuera donc d'être **servi** (pas redirigé) par le serveur, le temps de changer les adresses dans chaque tableau de bord, puis seulement ensuite redirigé.

8. **Le site « statique » a 5 fonctions serveur** (`api/` : analyse d'annonce, recherche d'adresses, newsletter, inscription des pros, suivi des clics). Sur le VPS, elles tourneront dans un petit serveur Node à côté des pages.

9. **Le site est reconstruit automatiquement par l'app** (fiche pro publiée, signalement validé) via un « Deploy Hook » Vercel. Il sera remplacé par le lancement du workflow « Mise en ligne » (le jeton `GITHUB_DISPATCH_TOKEN` existe déjà dans l'app).

---

## 1. Ce qui doit changer

### 1.1 Chiffres de départ

| Élément | Quantité |
|---|---|
| Pages HTML du site | 1 015 |
| Fichiers qui contiennent `jasonmarinho.com` | 1 409 (13 943 mentions, dont 1 301 `app.jasonmarinho.com`) |
| Mentions « Jason Marinho » | 4 397 dans 1 254 fichiers |
| Fichiers de l'app avec le domaine | 256 (677 mentions, dont des adresses écrites en dur dans 12 fichiers de `lib/`) |
| Workflows GitHub qui citent le domaine | 18 sur 41 |
| Adresses e-mail `@jasonmarinho.com` utilisées | `contact@` (104), `notifications@` (12), `contrats@`, `jason@`, `noreply@` |
| Comptes membres | 74 (70 par e-mail, 7 avec Google), 18 actifs sur 30 jours |
| Abonnements Stripe actifs | 12 (9 pros fondateurs annuels, 2 membres fondateurs annuels, 1 mensuel) |

### 1.2 Code et textes

- **Domaine** : remplacé partout (canonical, liens, données structurées, sitemaps, `robots.txt`, `llms.txt`, `rss.xml`, e-mails, scripts, workflows). Je regroupe les adresses en dur de l'app derrière `NEXT_PUBLIC_APP_URL` et une constante pour le site, pour ne plus jamais avoir à le refaire.
- **« Jason Marinho »** : deux cas à séparer.
  - Le *nom du service* devient « Guidhôte » (titres de pages, `og:site_name`, manifest, e-mails, Stripe, données `Organization`).
  - Toi en *personne* reste « Jason Marinho » (auteur des articles, page « Qui suis-je », données `Person`, signature, mentions légales « éditeur Jason Marinho EI »). Le logo JM sert là.
  Je ferai la liste exacte avant de remplacer : un remplacement aveugle effacerait ton nom d'auteur.
- **Noms dans des paramètres de liens affiliés** (`utm_campaign=jason-marinho`, `Jason%20Marinho`) : **à ne pas toucher**, ce sont des identifiants côté annonceurs.
- Contrats et PDF générés : en-têtes et mentions à passer sur Guidhôte ; les contrats déjà signés ne changent pas (ce sont des documents figés).

### 1.3 Visuels

À produire depuis tes SVG : favicon (`favicon.ico`, PNG 48/96/192/512, `apple-touch-icon`), icônes de l'app (`jason-app/public`), manifest des deux côtés (nom actuel « Jason Marinho — Expert LCD »), logo complet en tracés (Jost 600, texte à la moitié de la hauteur de l'icône, centré), version sombre / claire / blanche, images de partage (gabarit `img/partage`, régénérées par `build-images-partage.mjs`), logo de l'en-tête (`logo-nav.webp`, `logo.webp`), image de marque Stripe (icône, logo, couleurs déjà `#004c3f`), avatar des réseaux sociaux. Couleur secondaire actuelle `#ffd56b` dans Stripe : à passer à `#F2BE3D`.

### 1.4 Supabase Auth

- Site URL : `https://app.guidhote.fr`. Redirect URLs : ajouter `https://app.guidhote.fr/**` et garder l'ancien pendant la bascule.
- Modèles d'e-mails : l'app envoie elle-même confirmation, mot de passe oublié et lien magique (via Resend, avec `generateLink`). Les modèles Supabase ne servent qu'en secours : à renommer quand même.
- Connexion Google : l'adresse de retour reste celle de Supabase (inchangée). Il faut ajouter `app.guidhote.fr` dans l'écran de consentement Google (domaines autorisés, liens CGU et confidentialité).
- Cookies : liés à `app.jasonmarinho.com` seulement (pas partagés avec le site). Voir point 0.5.
- Je n'ai pas pu lire les réglages Auth par l'API (refus d'accès) : je les vérifierai à l'étape B, ou tu me les montres.

### 1.5 Stripe (compte « Jasonmarinho », lu en lecture seule)

| Réglage | Aujourd'hui | Après |
|---|---|---|
| Nom public | Jason Marinho | Guidhôte |
| Libellé sur les relevés | `JASONMARINHO` | `GUIDHOTE` (5 à 22 caractères, accepté) |
| Site du compte | `https://www.jasonmarinho.com/` | `https://guidhote.fr` |
| Description de l'activité | « jasonmarinho.com est une plateforme… formations vidéo, webinaires… » | à réécrire (elle ne décrit plus l'activité réelle) |
| E-mail d'assistance | `contact@jasonmarinho.com` | nouvelle adresse |
| Webhooks (2) | `app.jasonmarinho.com/api/stripe/webhooks` | `app.guidhote.fr/...` (ajout du nouveau, puis retrait de l'ancien) |
| Portail client | pas d'URL de retour par défaut, pas de liens CGU / confidentialité | à remplir |
| Image de marque | logo et couleurs | nouveaux logo et icône |

Les abonnements ne dépendent ni du domaine ni du nom : ils continuent sans interruption. Les webhooks sont le seul point sensible (point 0.7). Les comptes Stripe Connect des hôtes ne changent pas ; seules les adresses de retour de l'inscription Connect passent par `NEXT_PUBLIC_APP_URL`.

### 1.6 E-mails

- **Resend** (e-mails de l'app) : ajouter le domaine `guidhote.fr`, ses enregistrements (DKIM `resend._domainkey`, SPF et MX sur `send.`), puis changer les expéditeurs. Webhook Resend à déplacer.
- **Brevo** (newsletter) : authentifier `guidhote.fr` (code Brevo, DKIM `brevo1/brevo2`, DMARC), nouvel expéditeur, modèles et pied de page.
- **Boîte mail** : `contact@jasonmarinho.com` est chez Hostinger (MX `mx1/mx2.hostinger.com`). Il faut décider si `contact@guidhote.fr` arrive dans la même boîte (alias Hostinger) ou ailleurs (question 5).
- **DMARC** actuel : `p=none`. Pour guidhote.fr : même chose au départ, puis on durcit.
- **Prospection** (SMTP Hostinger) : un domaine neuf a zéro réputation. Je conseille de **continuer la prospection depuis jasonmarinho.com** quelques semaines, en mentionnant Guidhôte, et de chauffer guidhote.fr doucement.
- `jasonmarinho.com` doit garder ses MX et DKIM indéfiniment (anciens contacts qui répondent).

### 1.7 SEO

- 301 page par page `jasonmarinho.com/<chemin>?<paramètres>` vers `guidhote.fr/<chemin>?<paramètres>`, en un seul saut (y compris `www.`, qui fait aujourd'hui une 308 vers l'apex). Mêmes chemins exactement : les URL de ville et de département ne bougent pas.
- `app.jasonmarinho.com/<chemin>?<paramètres>` vers `app.guidhote.fr/...`, sauf `/api/...` le temps de changer les webhooks.
- Les 45 redirections et 2 réécritures de `vercel.json` sont reprises dans Caddy, plus les redirections de l'app (déjà dans Next, elles suivent).
- Canonical, `og:url`, sitemaps (4), `robots.txt`, données structurées, flux RSS, `llms.txt`, fichier IndexNow (la clé reste valable, il suffit qu'il soit servi sur le nouveau domaine).
- Search Console : vérifier `guidhote.fr` (enregistrement DNS), envoyer les sitemaps, puis outil « Changement d'adresse » depuis la propriété jasonmarinho.com. Les deux propriétés doivent être vérifiées par le même compte Google.
- Le script de surveillance de l'indexation (`check-indexation`) et la connexion Search Console de l'admin devront pointer vers la nouvelle propriété.

### 1.8 Pages légales

- Mentions légales : nom commercial Guidhôte, éditeur Jason Marinho EI, SIRET 832 891 931 00012 (déjà présent), **hébergeur : aujourd'hui « Vercel Inc. »**, à remplacer par OVH SAS (2 rue Kellermann, 59100 Roubaix ; je vérifierai l'adresse officielle).
- CGU / CGV (`cgvu`), politique de confidentialité : nom du service, domaines, adresse de contact, liste des sous-traitants (Vercel sort, OVH entre ; Vercel Analytics sort ou est remplacé).

### 1.9 Toutes les connexions extérieures

| Service | À quoi il sert | Où c'est branché | Dépend du domaine ou de Vercel | À faire, par qui | Vérification après bascule |
|---|---|---|---|---|---|
| **Supabase** | base, comptes, fichiers | `NEXT_PUBLIC_SUPABASE_*`, service role, 17 workflows | Site URL et Redirect URLs | moi (tableau Supabase) | connexion, inscription, mot de passe oublié |
| **Stripe** | abonnements, loyers, cautions, Connect | `lib/stripe`, `api/stripe/webhooks`, 10 identifiants de prix | webhooks, nom, relevé, site | moi par l'API (tu as donné l'accès), sauf ce qui exige le tableau de bord | paiement en mode test, webhook « 200 » dans Stripe |
| **Resend** | e-mails de l'app | `RESEND_API_KEY`, webhook `/api/webhooks/resend` | domaine d'envoi jasonmarinho.com, webhook | moi (API Resend) + enregistrements DNS | e-mail de test reçu, pas en indésirable |
| **Brevo** | newsletter | `BREVO_API_KEY`, `api/newsletter/subscribe.js`, workflow `newsletter` | domaine d'envoi | toi (tableau Brevo) guidé, DNS par moi ou toi | inscription test, envoi test |
| **Hostinger (mail)** | boîte `contact@`, SMTP prospection | MX, `OUTREACH_SMTP_*` | MX et DKIM de jasonmarinho.com | toi (Hostinger) si nouvelle adresse | envoi et réception |
| **INSEE (Sirene)** | vérification du SIRET des pros | `INSEE_API_KEY` (utilisée) ; `INSEE_API_KEY_V4` (présente chez Vercel, pas encore lue par le code : gardée) | rien | toi : recopier les 2 clés dans GitHub | inscription d'un pro test |
| **Google connexion (OAuth via Supabase)** | « Continuer avec Google » | `GoogleButton.tsx`, fournisseur Supabase | écran de consentement (domaines, liens) | toi (Google Cloud) guidé | connexion Google sur app.guidhote.fr |
| **Google Search Console (API)** | statistiques dans l'admin | `lib/google/oauth.ts`, `GOOGLE_SEARCH_CONSOLE_*` | adresse de retour OAuth sur app.jasonmarinho.com | toi (Google Cloud) : ajouter l'adresse app.guidhote.fr | reconnexion dans l'admin |
| **Google Places** | adresses, photos des pros | `GOOGLE_PLACES_API_KEY` | possible restriction de la clé par site ou IP | toi : vérifier les restrictions de la clé | recherche d'adresse |
| **Meta (Facebook / Instagram)** | publication, réponses aux commentaires | `lib/social/meta.ts`, webhook `/api/social/webhook/meta`, `META_*` | domaines de l'app Meta, adresse de retour, webhook, liens légaux | toi (Meta for Developers) guidé | publication test, webhook vérifié |
| **Affilae** | tes commissions d'éditeur | liens sortants (`scripts/inject-affiliate-boxes.mjs`, `nav.js`, pages partenaires), `AFFILAE_API_KEY` | ton support déclaré (jasonmarinho.com) | toi : déclarer guidhote.fr ; prévenir les annonceurs | un clic de chaque lien reste compté (rapport Affilae) |
| **PartnerStack** | autre plateforme d'affiliation (Lodgify) | `PARTNERSTACK_API_KEY` | même logique qu'Affilae | toi : déclarer le nouveau site | rapport PartnerStack |
| **Upstash Redis** | limite de requêtes | `lib/security/rate-limit.ts` | **créé par l'intégration Vercel** | rien : sur un seul serveur, le repli en mémoire suffit ; on le supprime | test d'une limite |
| **Vercel Analytics / Speed Insights** | statistiques de visite | `<Analytics/>` dans l'app, script dans 536 pages | disparaît avec Vercel | à décider (question 6) | |
| **Géolocalisation par IP** | pays / région / ville des visites | `api/track/[type].js` (en-têtes `x-vercel-ip-*`) | propre à Vercel | à décider (question 7) | |
| **Optimisation d'images** | `next/image` (6 fichiers) | app | fait par Vercel aujourd'hui | moi : la librairie `sharp` dans l'image Docker | images visibles |
| **Crons Vercel** | 7 tâches (notifications 7 h, suivi des demandes, réseaux sociaux ×3, prospection, « warm ») | `jason-app/vercel.json` | propre à Vercel | moi : planificateur sur le serveur (« warm » supprimé : inutile hors Vercel) | journal de chaque tâche |
| **GitHub Actions** | 41 workflows, dont 16 planifiés | `.github/workflows` | 18 citent le domaine | moi | prochain passage de chaque routine |
| **Web Push** | notifications | `VAPID_*`, `public/sw.js` | abonnements liés à l'ancienne adresse | les membres réactivent | notification test |
| **Pexels, Wikimedia** | photos | scripts | rien | rien | |
| **Polices** | Fraunces, Outfit, Jost | hébergées sur le site / `next/font` ; Google Fonts seulement dans la CSP | rien | moi : ajouter Jost en local | |
| **YouTube, Trustpilot** | vidéos intégrées, liens d'avis (Lodgify, Indy…) | pages | rien | rien | |
| **Driing, Lodgify, liens affiliés directs** | liens sortants | pages | rien | rien | |
| **IndexNow** | signale les pages modifiées à Bing | `scripts/indexnow.mjs`, fichier clé à la racine | hôte annoncé | moi | réponse 200 d'IndexNow |

### 1.10 Le reste

- **CSP de l'app** : autorise `va.vercel-scripts.com` et `vitals.vercel-insights.com` : à retirer (ou remplacer).
- **CORS** : rien de configuré (l'app et le site ne s'appellent pas entre eux par le navigateur) ; `/l/:code` et `/mon-compte` du site renvoient vers l'app : à mettre à jour.
- **Adresse IP du visiteur** : la signature des contrats enregistre l'IP comme preuve. Caddy devra transmettre l'IP réelle (`X-Real-IP`, `X-Forwarded-For`) et ne pas accepter celle qu'un visiteur inventerait.
- **Durées longues** : 21 routes de l'app ont `maxDuration` 60 s ; sur le VPS il n'y a pas cette limite, mais il faut régler les délais de Caddy en conséquence.
- **Profils de réseaux sociaux** : liens vers le site, nom et avatar (toi).
- **Trustpilot / annuaires externes / Google Business Profile** s'ils existent pour ton service : site à mettre à jour (toi).
- **Liens dans les e-mails déjà envoyés** (confirmations, contrats à signer `/sign/<jeton>`, parrainages, désinscriptions) : couverts par la redirection page par page.

---

## 2. Organisation : mon avis

**Même dépôt GitHub : oui. Une branche à part jusqu'à la bascule : je conseille de ne pas le faire.**

Pourquoi : sur les 7 derniers jours, `main` a reçu 57 commits, dont 44 des robots (actualités, réseaux sociaux, articles). Une branche qui renomme 1 400 fichiers serait en conflit avec presque chacun d'eux, et rester à jour demanderait des fusions quotidiennes.

À la place :

1. **L'infrastructure** (Dockerfile, Caddy, workflows « Préparer le serveur » et « Mise en ligne ») va directement sur `main`, dans un dossier `deploy/`. Vercel l'ignore : j'ajoute `deploy/` à la liste des dossiers qui ne lancent pas de construction (le push qui fait cet ajout lance une seule construction du site, une fois).
2. **Le changement de nom** est fait par un script (`scripts/rebrand.mjs`) que **la construction du serveur applique au moment du build**. Vercel continue de servir jasonmarinho.com tel quel ; le serveur sert guidhote.fr déjà renommé, construit depuis le même `main`, avec tous les articles du jour. Aucun conflit, rien à fusionner.
3. **Le jour de la bascule**, on lance le script une fois sur le dépôt et on fait un seul commit : `main` porte alors Guidhôte pour de bon et l'étape de build devient inutile.

## 2 bis. L'ordre : une seule modification

Ton ordre A, B, C, D est le bon. Une seule chose change : **déplacer la zone DNS de jasonmarinho.com hors de Vercel au début de l'étape B**, à l'identique (même site Vercel, mêmes e-mails). C'est une opération sans effet visible mais qu'on peut vérifier au calme, au lieu de la faire le jour de la bascule. Et ne **résilier Vercel qu'environ 30 jours après D** : pendant ce temps, revenir en arrière ne demande que de remettre deux enregistrements DNS.

---

## 3. Risques et parades

| Risque | Parade |
|---|---|
| Membres déconnectés | inévitable une fois ; annoncé dans l'e-mail ; page de connexion de l'ancien domaine renvoyée vers la nouvelle avec le bon chemin |
| Inscription / mot de passe oublié cassés | Redirect URLs Supabase ajoutées **avant** la bascule ; liens des e-mails construits avec `NEXT_PUBLIC_APP_URL` (passée au build) ; test complet sur app.guidhote.fr pendant C |
| Webhooks Stripe perdus (paiement encaissé mais abonnement non activé) | ancien chemin servi sans redirection ; nouvel endpoint créé à côté ; Stripe renvoie de toute façon les événements échoués pendant 3 jours ; contrôle des événements après bascule |
| Doublons pendant les essais | crons et webhooks coupés sur le serveur de test |
| E-mails en indésirables | domaine guidhote.fr authentifié (SPF, DKIM, DMARC) dès l'étape B, pour qu'il ait quelques semaines d'âge à la bascule ; prospection gardée sur jasonmarinho.com |
| Perte de position Google | mêmes chemins, 301 en un seul saut avec paramètres, canonical et sitemaps à jour le même jour, outil « Changement d'adresse », ancien domaine gardé sans limite ; une baisse temporaire de quelques semaines reste normale après un changement de domaine |
| guidhote.fr indexé pendant les essais (contenu en double) | blocage posé **par Caddy uniquement** (en-tête `X-Robots-Tag: noindex, nofollow` et `robots.txt` « Disallow » servi par Caddy), rien dans le HTML : il suffit de retirer ces lignes à la bascule, puis je vérifie toutes les URL du sitemap |
| Serveur trop petit | construction faite par GitHub, pas sur le serveur ; mémoire attendue autour de 1 Go sur 4 ; journaux limités ; images anciennes supprimées ; alerte (e-mail ou issue GitHub) au-delà de 80 % de mémoire ou de disque |
| Panne du serveur | retour automatique à l'image précédente si la vérification échoue ; sauvegarde OVH ; Vercel gardé 30 jours |
| Perte d'e-mails en résiliant Vercel | zone DNS déplacée avant (point 0.2) |

---

## 4. Ce que tu dois faire toi-même (pas à pas)

Je détaillerai chaque étape au moment voulu, avec des captures de ce que tu dois voir. En résumé :

1. **Clé SSH sous Windows** : ouvrir « Terminal », taper une commande que je te donnerai (`ssh-keygen -t ed25519`), appuyer sur Entrée trois fois, puis ouvrir le fichier `.pub` créé et copier son contenu. Ce contenu est **public**, il peut passer partout. Le fichier sans `.pub` est privé : il ira seulement dans GitHub (secret).
2. **Réinstaller le VPS avec la clé** : espace client OVH > Bare Metal Cloud > VPS > ton serveur > « Réinstaller », choisir Ubuntu 26.04, coller la clé publique. Aucun mot de passe.
3. **Secrets GitHub** : dépôt > Settings > Environments > créer `guidhote-production`, puis coller chaque secret (je te donnerai la liste exacte, avec pour chacun l'endroit où le retrouver, car Vercel ne les montre plus). Environ 45 secrets, dont les deux clés INSEE.
4. **DNS chez OVH** pour guidhote.fr et guidehote.fr : ajouter les enregistrements que je te donnerai (A et AAAA vers le serveur, plus Resend, Brevo, Google). Si tu préfères, je peux le faire moi-même par l'API OVH avec une clé que tu crées et colles dans GitHub.
5. **Zone DNS de jasonmarinho.com** : chez ton registraire (question 1), remplacer les serveurs `vercel-dns.com` par ceux de la nouvelle zone, que j'aurai préparée à l'identique.
6. **Tableaux de bord** : Google Cloud (OAuth), Search Console, Meta for Developers, Brevo, Affilae, PartnerStack, Hostinger : je te guide écran par écran.
7. **Résilier Vercel** : seulement quand je te le dis, environ 30 jours après la bascule.

---

## 5. Mes questions

1. **Où est enregistré jasonmarinho.com** (Hostinger, OVH, Gandi, autre) ? Les DNS sont chez Vercel, mais pas le domaine.
2. **As-tu aussi un compte annonceur Affilae** (des affiliés qui t'apportent des membres contre commission) ? Le code ne montre qu'un compte éditeur. Si oui, donne-moi le nom du programme.
3. **Puis-je lire la documentation Affilae ?** Elle est bloquée par le réseau de ma session. Il suffit d'autoriser `affilae.com` dans les réglages réseau de l'environnement (je peux te montrer où), sinon je te prépare la question à poser au support Affilae.
4. **Peux-tu renvoyer `methode-migration-vps.md` ?** Il n'est pas arrivé.
5. **Quelle adresse e-mail publique** : `contact@guidhote.fr` qui arrive dans ta boîte Hostinger actuelle (alias), ou autre chose ?
6. **Statistiques de visite** après Vercel : (a) aucune (ton suivi maison des clics et visites dans Supabase continue), (b) Umami installé sur le serveur (sans cookie, gratuit, environ 150 Mo de mémoire), (c) autre. Je conseille (a) au départ, puis (b) si besoin.
7. **Pays / région / ville des visites** (aujourd'hui donnés par Vercel) : (a) on garde avec une base d'adresses IP gratuite (DB-IP, mise à jour chaque mois, environ 130 Mo de disque), (b) on garde seulement le pays (7 Mo), (c) on arrête. Je conseille (b).
8. **Clé API OVH** pour que je gère les DNS moi-même (je te guide pour la créer, elle va dans GitHub), ou tu préfères saisir les enregistrements à la main ?
9. **Prospection** : d'accord pour la garder sur jasonmarinho.com quelques semaines après la bascule ?
10. **Date de bascule** : un jour et une heure creuse qui te conviennent (je propose un mardi ou mercredi matin tôt, jamais avant un week-end ni pendant une campagne).

J'attends ton accord avant de commencer l'étape B.
