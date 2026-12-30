# CLAUDE.md — Jason Marinho LCD Platform

Index court, chargé automatiquement dans **chaque** session (dont les routines). **Garder ce fichier sous 25 Ko** (test `jason-app/lib/docs/claude-md-size.test.ts`) : le 20/10/2026, à 350 Ko (~95 000 jetons), il remplissait à lui seul la moitié de la mémoire de la routine Actualités (Sonnet), qui échouait chaque matin (« Autocompact is thrashing », « fenêtre de contexte pleine »).

**Commencer par `docs/claude/pilotage.md`** (court) : ce que Jason aime, l'état de chaque chantier, les conversations gardées, les questions ouvertes. Le mettre à jour en finissant un chantier.

**Où écrire une nouvelle note** : dans le fichier du sujet sous `docs/claude/` (liste plus bas), jamais ici, sauf une règle valable pour tout le projet (une ligne). **Avant de travailler sur un sujet, lire son fichier** : il contient les décisions de Jason, les pièges déjà rencontrés et les faits vérifiés.

---

## Architecture

```
/                          ← site public (guidhote.fr)
  nav.js / footer.js       ← menu et pied de page injectés sur toutes les pages
  vercel.json              ← redirections, en-têtes, cache, buildCommand (scripts/build-site.sh)
  sitemap.xml, llms.txt    ← à tenir à jour (URL sans « / » final sauf l'accueil)
  services/ blog/ pour-qui/ annuaires/ photographe-lcd-* menage-lcd-* devenir-hote-airbnb-*
  api/                     ← fonctions serverless du site (12 au plus, règle du projet)
  scripts/                 ← générateurs et injections (pages, articles, villes, partenaires)
  data/                    ← consignes et files des routines (actualités)
  docs/claude/             ← documentation interne détaillée (ce dossier)

jason-app/                 ← dashboard Next.js 14 App Router (app.guidhote.fr)
  app/dashboard/  app/dashboard/admin/  app/api/  app/auth/  app/sign/[token]/
  components/  lib/  content/help/
  supabase/migrations/     ← YYYYMMDD_NNN_nom.sql obligatoire
```

## Stack

Next.js 14 · Supabase (PostgreSQL + RLS) · Stripe Connect (loyer + caution) · Resend (e-mails de l'app) · Brevo (newsletter) · Phosphor `@phosphor-icons/react/dist/ssr` · next/font Fraunces + Outfit · mesure d'audience maison (pas de gtag) · **serveur OVH** (Docker + Caddy, depuis le 13/12/2026 ; Vercel en pause) · **Supabase Pro**, taille Micro, à Paris (eu-west-3, projet `fitgkkbnsveneofcungz`, depuis le 07/12/2026).

---

## Règles qui valent partout

**Écriture**
- Jamais de tiret cadratin (—) ni d'emoji dans un texte destiné aux utilisateurs (site, app, e-mails, formations, articles). Tutoiement côté hôtes et pros, sauf les e-mails de prospection : vouvoiement (Jason, 06/12/2026).
- Jason travaille seul : « je / mon / mes », jamais « nous / notre » pour parler de lui ou du service (Jason, 06/12/2026). Sauf les modèles de messages d'hôtes cités et le nom « Chez nous ».
- Sujet fiscal ou juridique : vérifier par recherche web, citer la source (`> Source : …`). Aucun chiffre inventé, aucune promesse que le code ne tient pas.
- Ne jamais décrire une fonction de l'app sans l'avoir vérifiée dans le code.
- Réservation ou annonce en direct (formations, articles, pages) : toujours présenter Driing en premier, avec « je suis co-fondateur », avant tout site personnel ou SEO, jugés trop lourds pour débuter (Jason, 24/11/2026).

**Code**
- Auth : `getUser()` dans les actions et pages sensibles ; routes admin : `profile.role === 'admin'` vérifié côté serveur.
- Service role : seulement via `getServiceClient()` (`@/lib/supabase/service`), toujours avec un filtre explicite ; préférer le client utilisateur (RLS). Garde-fou CI.
- Icônes : `@phosphor-icons/react/dist/ssr`, jamais le package racine.
- **Toute page du dashboard nouvelle ou refaite** : conteneur `padding: '20px var(--dash-page-px) 48px'`, `gap: 10`, blocs blancs `.jm-block` (et `.jm-cols2`), titre de page en Fraunces dans le 1er bloc, titres de bloc `cardTitle` (15 px) ; plus de `HubHero` ni de cartes bordées dans un bloc. Mesurer avant push : 10 px sous l'en-tête et entre les blocs, bords alignés sur l'en-tête (`docs/claude/conventions.md`, « Trois blocs », Jason 06/12/2026).
- Styles en ligne `style={{…}}` (pas de Tailwind). Couleurs de la marque (vert `var(--accent-text)`, touche de jaune), **jamais de bleu ni de violet** côté hôte. Pages du dashboard en pleine largeur, vérifiées à 1920 / 1280 / 390 px. `border` complet, jamais `borderColor` seul sur un style qui s'ajoute et se retire.
- Pas de `window.confirm/prompt/alert` : `useConfirm()`. Pas de `<input type="date">` : `CalendarInput` (app) / `/calendrier.js` (site). Pas de `<datalist>` nu : `SuggestInput` / `/suggestions.js`.
- Dates relatives : `RelativeTime` ; tout texte dépendant de l'heure rendu côté client : fuseau `Europe/Paris` explicite. `<style>` en ligne : pas d'apostrophe ni de `>` (sinon `InlineStyle`).
- ILIKE : échapper `[%_\\,]`. Pas de `dangerouslySetInnerHTML` sans échappement. `.select()` avec colonnes listées.
- Supabase renvoie 1 000 lignes au plus : `allRows` (`lib/supabase/all-rows.ts`) pour toute table qui peut dépasser.
- Tout `fetch` qui obtient un jeton ou lit une donnée qui change : `cache: 'no-store'`.
- Après une server action qui revalide la page : pas de `router.refresh()` en plus. Optimiste d'abord, retour en arrière si erreur.
- Calcul pur ajouté dans `lib/` = un test Vitest à côté. Vérifs avant push (dans `jason-app/`) : `npx tsc --noEmit -p .`, `npx vitest run`, `npx next lint --quiet`.

**Base et migrations**
- Migration `YYYYMMDD_NNN_description.sql`, rejouable (`if not exists`, `create or replace`, pas de `create index concurrently`) : appliquée par le workflow « Migrations Supabase » au push sur main. Code tolérant tant qu'elle manque ; ajouter une sonde dans `MIGRATION_PROBES` (page État de santé).

**Tâches automatiques (workflows, routines)**
- Toute tâche qui lit Supabase ou l'app : délai par requête, nouveaux essais sur 5xx / réseau, et jamais de publication d'un état vide sur erreur (échouer et garder l'existant). Voir `docs/claude/technique.md`, « Panne Supabase du 28/10/2026 ».
- Script nouveau : exécuté en local (ou à blanc) avant le premier passage en ligne. Workflows de test ou de diagnostic : lancement à la main (`workflow_dispatch`, `gh api …/dispatches`), jamais sur push : chaque échec envoie un e-mail à Jason.

**Déploiement**
- Seul `main` déploie, par le workflow « Guidhôte : mise en ligne » (15 à 25 min ; un push plus récent remplace celui qui attend) : regrouper les pushes, puis vérifier sur guidhote.fr et app.guidhote.fr.
- Site statique : 12 fonctions au plus sous `api/` (compter avant d'en ajouter ; code partagé hors de `api/`).
- Ne jamais lancer `build-pages-pros-villes.mjs` sans relancer toutes les injections ensuite (voir `docs/claude/villes.md`).
- Journaux Supabase (`query_logs`, `get_logs`) : toujours une fenêtre de temps courte, une source et un `limit` ; une lecture sans borne parcourt tout l'historique et vide le quota « Log Query » (`docs/claude/technique.md`).
- Coût le plus bas : serveur OVH et Supabase Pro sans option payante sans l'accord de Jason ; Google Places sous 900 appels par mois via `takePlacesCall` ; Resend 100 e-mails par jour.

**Données et confidentialité**
- Dépôt public : journaux des workflows en nombres seulement, jamais d'e-mail, de nom ni de secret.
- Aucune page admin ne lit le contenu des demandes ou du carnet clients d'un pro. Fiches d'exemple (comptes admin) toujours fictives et hors chiffres.
- Aucun e-mail envoyé à des tiers (pros, membres) sans l'accord de Jason.

**SEO et affiliation**
- **Mise en page commune (toutes les pages sauf l'accueil, 15-22/12/2026)** : un seul cadre, celui de l'accueil (1 240 px, marges 40 px), menu aligné dessus, espacements et titres des pages ménage, texte 16 px, paragraphes 760 px au plus, via `/mise-en-page.css` + `scripts/inject-mise-en-page.mjs` (lancé au build) ; jamais de largeur propre ni de règle recopiée dans une page. **Lire « Avant de créer ou modifier une page du site » dans `docs/claude/design-site.md` avant toute nouvelle page.**
- Nouvelle page du site : design selon `docs/claude/design-site.md` (modèle de l'accueil, jamais une colonne étroite de texte seul).
- Nouvelle page : suivre `docs/claude/checklist-seo-page.md` ; son image de partage avec `node scripts/build-images-partage.mjs --seul=<page>` (`docs/claude/visibilite-acquisition.md`).
- `<title>` ≤ 60 caractères. Lien affilié : `rel="sponsored noopener"` + mention visible « Lien affilié ». Vérifier qu'une URL interne existe avant de la citer.

---

## Documentation détaillée (`docs/claude/`)

| Fichier | Sujet |
|---|---|
| `pilotage.md` | **Écrit le 30/12/2026, à lire en premier** : goûts et décisions de Jason, état de tous les chantiers, ordre conseillé, conversations et tâches programmées, projet jasonmarinho.com, à faire par Jason |
| `conventions.md` | Conventions détaillées : contenu des formations, auth, service role, styles (suggestions, calendrier, couleurs), contrats (conciergerie, multilingue, contrat complet, aperçu), facturation, tables principales, e-mails Resend, hydratation |
| `seo-partenaires.md` | Site statique : SEO, pages ville enrichies, comparatifs, pages service, menus `nav.js`, `/partenaires`, tous les partenaires affiliés (Lodgify, Hospitable, Shine, Qonto, Indy, LegalPlace, Tiime, JD2M, AirDNA, Brevo) et codes promo JASON15 |
| `pros-annuaire.md` | Photographes, vidéastes, équipes de ménage : fiches vitrine, carte du secteur, annuaires, Trouver un pro (demande inversée, QG, e-mails, cas sans pro), bouton Contacter, inscription et paiement des pros, pages devenir / pour qui, blog et Google, ventes |
| `villes.md` | Pages de ville, créer une ville (3 pages), Québec, taxe de séjour officielle, villes voisines, compteurs automatiques |
| `visibilite-acquisition.md` | Visibilité (Search Console, statistiques des pros), provenance et liens suivis, onglets Groupes / Messages privés, `/chiffres` public, trafic, indexation Google |
| `newsletter-actualites.md` | Lettre « Le Check-in » (Brevo, éditions par public) et veille Actualités (routine, anti-doublon, publics) |
| `espace-hote.md` | Espace hôte : accueil, réservations iCal, voyageurs, contrats et cautions, finances et fiscalité 2026, calculateurs, logements, sécurité voyageur, Mon compte, abonnement, aide, Idées, investisseur |
| `technique.md` | Performances et lenteurs, ouverture de l'app, notifications et Web Push, synchro iCal, CI et erreurs, quotas, déploiements, sidebar et mode admin, variables d'environnement, rate limiting |
| `prospection.md` | Prospection par e-mail : séquences, pipeline, envois, montée en charge, imports, règles CNIL |
| `paiements-stripe.md` | Stripe : loyer, acompte, caution (calendrier, retenue), comptes connectés, frais, webhooks |
| `reseaux-sociaux.md` | Publication Facebook / Instagram programmée, réponses automatiques, routine « Community manager » (Reels, carrousels, réponses aux commentaires, rapport du dimanche) |
| `geographie.md` | **Ouvert le 09/11/2026** : registre géographique unique (pays, région, département, ville), pied de page, fil d'Ariane, statistiques par région, pages région ; feuille de route en 8 étapes validée par Jason et état de chaque étape |
| `projet-maintenance.md` | **Ouvert le 31/10/2026** : 3e métier de l'annuaire « Dépannage et maintenance » (registre `lib/pros/metiers.ts` + `scripts/lib/metiers.mjs`, tronc commun `lib/pros/fiche-core.ts`, une ville = 4 pages), ce qui reste (étape 4) (décisions de Jason, fondations, liste de tous les endroits à modifier, Stripe, pages de ville, blog, prospection) |
| `responsive.md` | **Ouvert le 20/11/2026** : règles responsive (grilles `minmax(0,1fr)`, tableaux, textes longs, `.dash-main` qui coupe), outil d'audit `scripts/audit-responsive.mjs` (site en local, dashboard par le workflow « Audit responsive » en lecture seule), état des lieux et liste à suivre pour toute nouveauté |
| `formations.md` | **Refonte du 23/11/2026** : format des leçons (blocs `:::bref`, `:::quiz`, `:::action`…), questions, actions avec rappel, révision à 7 jours, attestation, gabarit testé, faits vérifiés (frais Airbnb 15,5 %), état de la conversion des formations |
| `passage-2027.md` | **Préparé le 19/11/2026** : passage des pages datées 2026 à 2027 (206 pages par famille, `scripts/rapport-annee.mjs`), réglage `ANNEE_TARIFS` de la taxe de séjour, calendrier de la bascule de janvier |
| `design-app.md` | **Écrit le 22/12/2026** : style « accueil en cartes » de l'app (accueil hôte, pros, admin), mesures, classes `hh-`, ce que Jason a refusé, état des pages ; à lire avant de créer ou refaire une page du dashboard |
| `design-site.md` | **Écrit le 14/12/2026** : design de toute nouvelle page du site vitrine, modèle de l'accueil (conteneur 1 240 px, sections alternées, cartes, chiffres en grand, en-tête en deux colonnes, apparition au défilement), à lire avant d'en créer une |
| `formations-obligatoires.md` | **Ouvert le 14/12/2026** : guide public des formations obligatoires pour hôtes (`/formations-obligatoires-hote`, groupe « Apprendre », pas dans Annuaires), faits vérifiés et sources, référencement gratuit des centres de formation, pages région et département à venir |
| `fiches-non-revendiquees.md` | **Ouvert le 14/12/2026** : pros pas encore inscrits listés en lignes sur les pages de ville (Paris, Lyon, Nice), cadre CNIL / SIRENE / Google vérifié, page « C'est vous ? » (revendiquer ou retirer), e-mails de revendication actifs depuis le 16/12/2026 (plan du 24/12 accepté par Jason : reprise le 28/12, point le 04/01 ; aucun e-mail aux nouvelles villes sans son accord) |
| `checklist-seo-page.md` | **Écrit le 15/12/2026** (audit SEO du 14/12) : checklist SEO à suivre pour toute nouvelle page du site (titre, description, canonical, h1, données structurées, images, sitemap, liens entrants dans le texte, contenu propre, contrôles après mise en ligne) |
| `contenu-local-pages-ville.md` | **Écrit le 22/12/2026, à suivre toujours** : méthode pour le contenu propre à chaque page de ville (ménage, photographe, dépannage) : idées d'abord, sources officielles lues et datées, intégration sans rien casser ; banque d'idées et sources nationales testées (Hub'Eau, Géorisques, Météo-France) |
| `netlinking.md` | **Ouvert le 19/12/2026** : liens vers guidhote.fr (note Ahrefs 0 contre 40 à 90 chez les concurrents), plan en 7 étapes (Driing, data.gouv.fr, partenaires, presse locale, centres de formation, badge des pros, conciergeries), Semrush et Ahrefs en gratuit (seule la note d'autorité est lisible), suivi mensuel |
| `refonte-annonce.md` | **Ouvert le 28/12/2026** : refonte d'une annonce Airbnb vendue 29,98 € (10 premiers) puis 49,98 €, un seul paiement, mise en ligne en co-hôte ; décisions, circuit, **« Préparer une commande »** à suivre quand Jason écrit « Prépare la refonte n° X » |

Autres documents : `scripts/articles/CONSIGNES.md` (routine Rédaction article), `data/CONSIGNES-ACTUALITES.md` (routine Actualités), `data/formations/CONSIGNES.md` et `programme.json` (nouveauté Formations du mois, relue par Jason avant mise en ligne), `docs/AUDIT-PAGES-A-FUSIONNER.md`, `docs/REFACTOR-DASHBOARD.md`.

## Domaines (depuis la bascule du 13/12/2026 : le site s'appelle Guidhôte)

- `guidhote.fr` → site statique, `app.guidhote.fr` → dashboard, tous deux sur le serveur OVH (Docker + Caddy, workflow « Guidhôte : mise en ligne » à chaque push sur main). Vercel est en pause.
- `jasonmarinho.com`, `www`, `app.jasonmarinho.com` → 301 page par page vers guidhote.fr (paramètres gardés, sans limite de durée) ; leurs `/api/` restent servies (webhooks). `guidehote.fr` → 301 vers guidhote.fr.
- Lignes qui citent l'ancien domaine exprès : marquées `ancien-domaine` (respectées par `deploy/guidhote/rebrand.mjs`). Bascule : `docs/bascule-guidhote.md`.
