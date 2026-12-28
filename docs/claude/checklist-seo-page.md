# Checklist SEO d'une nouvelle page du site (audit du 14/12/2026)

Partie de la documentation interne (index : CLAUDE.md à la racine). À suivre pour toute page nouvelle ou générée en série (formations, régions, départements, centres, villes, partenaires). Design : `design-site.md`.

## Avant le push

1. **Adresse** : sans « / » final (sauf l'accueil), sans `.html`, en minuscules et tirets. Vérifier qu'elle n'est pas déjà la source d'une redirection de `vercel.json`.
2. **`<title>`** : 60 caractères au plus, la recherche visée en tête (« Ménage Airbnb à Lyon : … »), sans « | Guidhôte » s'il ne tient pas. Unique sur tout le site. Seule exception : l'accueil, la marque en premier (« Guidhôte | Pros et outils pour ta location courte durée », Jason, 28/12/2026).
3. **Description** : une phrase complète de 155 caractères au plus, avec seulement des chiffres affichés sur la page. Unique.
4. **Canonical** : `https://guidhote.fr/<adresse>`, identique à `og:url`. Jamais l'ancien domaine (hors lignes `ancien-domaine`).
5. **Un seul `<h1>`**, puis h2, h3 sans sauter de niveau.
6. **Données structurées** valides (JSON.parse) : `BreadcrumbList` toujours ; `FAQPage` seulement si la FAQ est visible sur la page (Google ne montre plus ces FAQ en résultat enrichi que pour des sites officiels ou de santé, blog Google Search Central d'août 2023 : utile pour les moteurs IA, pas pour les étoiles) ; `Service`, `LocalBusiness`, `Article` ou `Course` selon le cas. Aucune clé en double.
7. **Images** : `alt` toujours, `width` et `height` toujours, WebP, `loading="lazy"` sauf l'image du haut (`fetchpriority="high"`).
8. **Image de partage** : `node scripts/build-images-partage.mjs --seul=<page>`.
9. **Sitemap** : l'adresse dans le bon sitemap (`sitemap.xml` ou celui du métier), jamais une page en noindex, redirigée ou en 404 ; `lastmod` à jour (`node scripts/sitemap-lastmod.mjs`, clone complet).
10. **`llms.txt`** : ajouter la page principale d'une nouvelle famille (pas chaque fiche).
11. **Liens entrants dans le texte** (le pied de page ne compte pas) : au moins 2 pages proches qui parlent du sujet (page mère, `/pour-qui/...`, articles du blog) ; une page reliée seulement par le pied de page ou le sitemap est presque orpheline.
12. **Liens sortants** : vers la page mère, les pages sœurs utiles et un service. Vérifier que chaque adresse citée existe.
13. **Contenu propre** : pour une famille générée (une page par ville, région, centre), au moins un bloc de faits propres à la page (chiffres, règles locales, pros réels) ; mesurer la part de texte commune avec les pages sœurs et éviter les pages presque vides.
14. **Écriture** : pas de tiret cadratin, pas d'emoji, « je », tutoiement des hôtes, faits fiscaux ou juridiques avec source.

## Après la mise en ligne

- La page répond 200 sur `https://guidhote.fr/<adresse>` et l'ancienne adresse `https://jasonmarinho.com/<adresse>` répond une seule 301 vers elle.
- Search Console (`sc-domain:guidhote.fr`) : Inspection d'URL puis « Demander l'indexation » pour les pages importantes ; le suivi d'indexation de l'app (`seo_indexation_status`) les prend ensuite.
- Relire la Search Console 4 semaines après : recherches réelles de la page ; si une recherche affichée n'a pas ses mots dans la page, les ajouter dans un sous-titre (exemple : « nettoyage location saisonnière » sur ménage Lyon, `scripts/data/seo-villes-cibles.mjs`).

## Contrôle de tout le site en une fois

Analyse du 14/12/2026 refaisable depuis une session (les sites répondent depuis l'environnement de Claude) : télécharger les adresses des 4 sitemaps, vérifier code, titre, description, canonical, h1, JSON-LD, images, liens entrants hors pied de page, et la 301 de chaque adresse de l'ancien domaine. Résultat du 14/12 : 1 035 pages en 200, 0 erreur de balise, 1 035 redirections en un saut.
